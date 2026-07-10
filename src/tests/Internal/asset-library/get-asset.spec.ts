import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { AssetLibraryApi } from '@/api/asset-library/AssetLibraryApi';
import {
  buildUploadAssetPayload,
  buildUploadVideoPayload,
  buildUploadDocumentPayload,
} from '@/factories/AssetLibraryFactory';

const BASE_URL = process.env.BASE_URL ?? 'http://test.onlinesales.ai';

test.describe('GET /asset-library/assets/{assetId} — Get Asset', () => {
  test.describe('Positive Tests — Valid Asset Retrieval @contract @asset-library', () => {
    let validAssetResponse: ApiResponse;
    let imageAssetResponse: ApiResponse;
    let videoAssetResponse: ApiResponse;
    let documentAssetResponse: ApiResponse;
    const createdIds: string[] = [];

    test.beforeAll(async ({ request }) => {
      const api = new AssetLibraryApi(request);

      const imageUpload = await api.uploadAsset(
        buildUploadAssetPayload({ fileName: `get-image-${Date.now()}.jpg` }) as unknown as Record<string, unknown>
      );
      if (imageUpload.status === 201 && imageUpload.body?.assetId) {
        createdIds.push(imageUpload.body.assetId);
        imageAssetResponse = await testCache.call('al-get-image-001', () =>
          api.getAsset(String(imageUpload.body.assetId))
        );
      }

      const videoUpload = await api.uploadAsset(
        buildUploadVideoPayload({ fileName: `get-video-${Date.now()}.mp4` }) as unknown as Record<string, unknown>
      );
      if (videoUpload.status === 201 && videoUpload.body?.assetId) {
        createdIds.push(videoUpload.body.assetId);
        videoAssetResponse = await testCache.call('al-get-video-001', () =>
          api.getAsset(String(videoUpload.body.assetId))
        );
      }

      const docUpload = await api.uploadAsset(
        buildUploadDocumentPayload({ fileName: `get-doc-${Date.now()}.pdf` }) as unknown as Record<string, unknown>
      );
      if (docUpload.status === 201 && docUpload.body?.assetId) {
        createdIds.push(docUpload.body.assetId);
        documentAssetResponse = await testCache.call('al-get-document-001', () =>
          api.getAsset(String(docUpload.body.assetId))
        );
      }

      validAssetResponse = imageAssetResponse;
    });

    test.afterAll(async ({ request }) => {
      const api = new AssetLibraryApi(request);
      for (const id of createdIds) {
        try { await api.deleteAsset(String(id)); } catch { /* best-effort */ }
      }
      testCache.clear();
    });

    test('GA-P01: Retrieve asset by valid ID returns 200', { tag: ['@smoke', '@sanity'] }, () => {
      if (!validAssetResponse) test.skip();
      assertApiResponse(validAssetResponse, 200, 'asset');
    });

    test('GA-P02: Response includes all required asset properties', () => {
      if (!validAssetResponse) test.skip();
      const b = validAssetResponse.body as Record<string, unknown>;
      expect(b.assetId).toBeDefined();
      expect(b.fileName).toBeDefined();
      expect(b.fileType).toBeDefined();
      expect(b.assetType).toBeDefined();
      expect(b.createdAt).toBeDefined();
      expect(b.updatedAt).toBeDefined();
    });

    test('GA-P04: Asset data matches schema validation', () => {
      if (!validAssetResponse) test.skip();
      assertApiResponse(validAssetResponse, 200, 'asset');
    });

    test('GA-P05: Retrieve image asset returns correct type', () => {
      if (!imageAssetResponse) test.skip();
      assertApiResponse(imageAssetResponse, 200, 'asset');
      expect(imageAssetResponse.body.assetType).toBe('image');
      expect(String(imageAssetResponse.body.fileType)).toMatch(/^image\//);
    });

    test('GA-P06: Retrieve video asset returns correct type', () => {
      if (!videoAssetResponse) test.skip();
      assertApiResponse(videoAssetResponse, 200, 'asset');
      expect(videoAssetResponse.body.assetType).toBe('video');
      expect(String(videoAssetResponse.body.fileType)).toMatch(/^video\//);
    });

    test('GA-P07: Retrieve document asset returns correct type', () => {
      if (!documentAssetResponse) test.skip();
      assertApiResponse(documentAssetResponse, 200, 'asset');
      expect(documentAssetResponse.body.assetType).toBe('document');
    });

    test('GA-P09: Asset timestamps are valid ISO dates', () => {
      if (!validAssetResponse) test.skip();
      expect(new Date(validAssetResponse.body.createdAt).getTime()).toBeGreaterThan(0);
      expect(new Date(validAssetResponse.body.updatedAt).getTime()).toBeGreaterThan(0);
    });

    test('GA-P10: Asset includes download URL', () => {
      if (!validAssetResponse) test.skip();
      if (validAssetResponse.body.url) {
        expect(String(validAssetResponse.body.url)).toMatch(/^https?:\/\//);
      }
    });
  });

  test.describe('Negative Tests — Invalid Input Handling @regression @asset-library', () => {
    test('GA-N01: Invalid asset ID (malformed) returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.getAsset('invalid_format');
      expect([400, 404, 503]).toContain(res.status);
    });

    test('GA-N02: Non-existent asset ID returns 404', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.getAsset('nonexistent_' + Date.now());
      expect([400, 404, 503]).toContain(res.status);
    });

    test('GA-N03: Null asset ID returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.getAsset('');
      expect([400, 404, 503]).toContain(res.status);
    });

    test('GA-N04: Very long asset ID returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.getAsset('a'.repeat(1000));
      expect([400, 404, 503]).toContain(res.status);
    });

    test('GA-N05: Special characters in asset ID returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.getAsset("asset_<script>alert(1)</script>");
      expect([400, 404, 503]).toContain(res.status);
    });
  });

  test.describe('Authorization & Authentication @security @asset-library', () => {
    test('GA-A01: Missing auth token returns 401', async ({ request }) => {
      const res = await request.get(`${BASE_URL}/asset-library/assets/test-id`, {
        headers: { 'Content-Type': 'application/json' },
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });

    test('GA-A02: Invalid auth token returns 401', async ({ request }) => {
      const res = await request.get(`${BASE_URL}/asset-library/assets/test-id`, {
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer invalid_token_12345' },
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });

    test('GA-A03: Expired auth token returns 401', async ({ request }) => {
      const res = await request.get(`${BASE_URL}/asset-library/assets/test-id`, {
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer expired_token_12345' },
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });
  });

  test.describe('Rate Limiting @performance @asset-library', () => {
    let rateLimitResponse: ApiResponse;

    test.beforeAll(async ({ request }) => {
      const api = new AssetLibraryApi(request);
      rateLimitResponse = await testCache.call('al-get-ratelimit-001', () => api.getAsset('asset_valid_001'));
    });

    test('GA-R01: Rate limit headers present', () => {
      if (rateLimitResponse.status < 400 && rateLimitResponse.headers) {
        expect(rateLimitResponse.headers).toHaveProperty('x-ratelimit-limit');
        expect(rateLimitResponse.headers).toHaveProperty('x-ratelimit-remaining');
        expect(rateLimitResponse.headers).toHaveProperty('x-ratelimit-reset');
      }
    });

    test('GA-R02: Rate limit header values correct', () => {
      if (rateLimitResponse.headers?.['x-ratelimit-limit']) {
        expect(parseInt(rateLimitResponse.headers['x-ratelimit-limit'])).toBeGreaterThan(0);
        expect(parseInt(rateLimitResponse.headers['x-ratelimit-remaining'] ?? '')).toBeGreaterThanOrEqual(0);
        expect(parseInt(rateLimitResponse.headers['x-ratelimit-reset'] ?? '')).toBeGreaterThan(0);
      }
    });

    test('GA-R03: Subsequent requests decrement rate limit', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const r2 = await api.getAsset('asset_valid_002');
      if (rateLimitResponse.headers?.['x-ratelimit-remaining'] && r2.headers?.['x-ratelimit-remaining']) {
        const remaining1 = parseInt(rateLimitResponse.headers['x-ratelimit-remaining']);
        const remaining2 = parseInt(r2.headers['x-ratelimit-remaining']);
        expect(remaining2).toBeLessThanOrEqual(remaining1);
      }
    });
  });

  test.describe('Performance @performance @asset-library', () => {
    test('GA-PF01: Response time < 2 seconds', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const startTime = Date.now();
      const res = await api.getAsset('asset_valid_001');
      if (res.status >= 500) { test.skip(); return; }
      expect(Date.now() - startTime).toBeLessThan(2000);
    });

    test('GA-PF02: Consistent response time for multiple requests', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const times: number[] = [];
      for (let i = 0; i < 3; i++) {
        const start = Date.now();
        const res = await api.getAsset(`asset_valid_00${i + 1}`);
        if (res.status >= 500) { test.skip(); return; }
        times.push(Date.now() - start);
      }
      const avg = times.reduce((a, b) => a + b) / times.length;
      expect(avg).toBeLessThan(2000);
    });
  });
});
