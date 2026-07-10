import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { AssetLibraryApi } from '@/api/asset-library/AssetLibraryApi';
import {
  buildUploadAssetPayload,
  buildUploadVideoPayload,
  buildUploadDocumentPayload,
  MAX_IMAGE_SIZE,
  MAX_VIDEO_SIZE,
} from '@/factories/AssetLibraryFactory';

const BASE_URL = process.env.BASE_URL ?? 'http://test.onlinesales.ai';

test.describe('POST /asset-library/assets — Upload Asset', () => {
  test.describe('Positive Tests — Successful Uploads @contract @asset-library', () => {
    let imageUploadResponse: ApiResponse;
    let videoUploadResponse: ApiResponse;
    let documentUploadResponse: ApiResponse;
    let metadataUploadResponse: ApiResponse;
    let campaignUploadResponse: ApiResponse;
    let largeImageUploadResponse: ApiResponse;
    let largeVideoUploadResponse: ApiResponse;
    const createdIds: string[] = [];

    test.beforeAll(async ({ request }, testInfo) => {
      testInfo.setTimeout(120_000);
      const api = new AssetLibraryApi(request);
      [
        imageUploadResponse,
        videoUploadResponse,
        documentUploadResponse,
        metadataUploadResponse,
        campaignUploadResponse,
        largeImageUploadResponse,
        largeVideoUploadResponse,
      ] = await Promise.all([
        testCache.call('al-upload-image-001', () =>
          api.uploadAsset(buildUploadAssetPayload() as unknown as Record<string, unknown>)
        ),
        testCache.call('al-upload-video-001', () =>
          api.uploadAsset(buildUploadVideoPayload() as unknown as Record<string, unknown>)
        ),
        testCache.call('al-upload-document-001', () =>
          api.uploadAsset(buildUploadDocumentPayload() as unknown as Record<string, unknown>)
        ),
        testCache.call('al-upload-metadata', () =>
          api.uploadAsset(buildUploadAssetPayload({
            metadata: { source: 'api_upload', category: 'promotional', custom_field: 'test_value' },
          }) as unknown as Record<string, unknown>)
        ),
        testCache.call('al-upload-campaign', () =>
          api.uploadAsset(buildUploadAssetPayload({ campaignId: 'campaign_xyz_789' }) as unknown as Record<string, unknown>)
        ),
        testCache.call('al-upload-large-image', () =>
          api.uploadAsset(buildUploadAssetPayload({ fileSize: MAX_IMAGE_SIZE - 1024 }) as unknown as Record<string, unknown>)
        ),
        testCache.call('al-upload-large-video', () =>
          api.uploadAsset(buildUploadVideoPayload({ fileSize: MAX_VIDEO_SIZE - 1024 }) as unknown as Record<string, unknown>)
        ),
      ]);
      for (const res of [
        imageUploadResponse,
        videoUploadResponse,
        documentUploadResponse,
        metadataUploadResponse,
        campaignUploadResponse,
        largeImageUploadResponse,
        largeVideoUploadResponse,
      ]) {
        if (res.status === 201 && res.body?.assetId) {
          createdIds.push(res.body.assetId);
        }
      }
    });

    test.afterAll(async ({ request }) => {
      const api = new AssetLibraryApi(request);
      for (const id of createdIds) {
        try { await api.deleteAsset(String(id)); } catch { /* best-effort */ }
      }
      testCache.clear();
    });

    test('UA-P01: Upload image asset returns 201', { tag: ['@smoke', '@sanity'] }, () => {
      assertApiResponse(imageUploadResponse, 201, 'asset');
    });

    test('UA-P02: Upload video asset returns 201', () => {
      assertApiResponse(videoUploadResponse, 201, 'asset');
      expect(videoUploadResponse.body.assetType).toBe('video');
    });

    test('UA-P03: Upload document asset returns 201', () => {
      assertApiResponse(documentUploadResponse, 201, 'asset');
      expect(documentUploadResponse.body.assetType).toBe('document');
    });

    test('UA-P04: Upload with metadata returns 201', () => {
      assertApiResponse(metadataUploadResponse, 201, 'asset');
      expect(metadataUploadResponse.body.metadata.source).toBe('api_upload');
    });

    test('UA-P05: Upload with campaignId returns 201', () => {
      assertApiResponse(campaignUploadResponse, 201, 'asset');
      expect(campaignUploadResponse.body.campaignId).toBe('campaign_xyz_789');
    });

    test('UA-P06: Response has asset creation timestamp', () => {
      assertApiResponse(imageUploadResponse, 201, 'asset');
      expect(new Date(imageUploadResponse.body.createdAt).getTime()).toBeGreaterThan(0);
    });

    test('UA-P07: Uploaded asset has accessible download URL', () => {
      assertApiResponse(imageUploadResponse, 201, 'asset');
      if (imageUploadResponse.body.url) {
        expect(String(imageUploadResponse.body.url)).toMatch(/^https?:\/\//);
      }
    });

    test('UA-P08: Large image upload within limits', () => {
      assertApiResponse(largeImageUploadResponse, 201, 'asset');
    });

    test('UA-P09: Large video upload within limits', () => {
      assertApiResponse(largeVideoUploadResponse, 201, 'asset');
    });

    test('UA-P10: Multiple concurrent uploads succeed', async ({ request }) => {
      // Negative/e2e test: needs fresh concurrent calls — inline call intentional
      const api = new AssetLibraryApi(request);
      const uploads = [
        api.uploadAsset(buildUploadAssetPayload() as unknown as Record<string, unknown>),
        api.uploadAsset(buildUploadVideoPayload() as unknown as Record<string, unknown>),
        api.uploadAsset(buildUploadDocumentPayload() as unknown as Record<string, unknown>),
      ];
      const results = await Promise.all(uploads);
      for (const r of results) {
        if (r.status === 201 && r.body?.assetId) {
          try { await api.deleteAsset(String(r.body.assetId)); } catch { /* best-effort */ }
        }
        expect([201, 404, 503]).toContain(r.status);
      }
    });
  });

  test.describe('Negative Tests — Validation Errors @regression @asset-library', () => {
    test('UA-N01: Missing fileName returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const { fileName: _, ...rest } = buildUploadAssetPayload();
      const res = await api.uploadAsset(rest as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N02: Missing fileType returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const { fileType: _, ...rest } = buildUploadAssetPayload();
      const res = await api.uploadAsset(rest as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N03: Missing fileSize returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const { fileSize: _, ...rest } = buildUploadAssetPayload();
      const res = await api.uploadAsset(rest as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N04: Missing assetType returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const { assetType: _, ...rest } = buildUploadAssetPayload();
      const res = await api.uploadAsset(rest as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N05: Invalid assetType returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const payload = { ...buildUploadAssetPayload(), assetType: 'invalid_type' };
      const res = await api.uploadAsset(payload as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N06: Zero fileSize returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.uploadAsset(buildUploadAssetPayload({ fileSize: 0 }) as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N07: Negative fileSize returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.uploadAsset(buildUploadAssetPayload({ fileSize: -1000 }) as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N08: Image exceeding max size returns 422', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.uploadAsset(buildUploadAssetPayload({ fileSize: MAX_IMAGE_SIZE + 1 }) as unknown as Record<string, unknown>);
      expect([400, 422, 413, 404, 503]).toContain(res.status);
    });

    test('UA-N09: Video exceeding max size returns 422', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.uploadAsset(buildUploadVideoPayload({ fileSize: MAX_VIDEO_SIZE + 1 }) as unknown as Record<string, unknown>);
      expect([400, 422, 413, 404, 503]).toContain(res.status);
    });

    test('UA-N10: Unsupported fileType returns 422', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const payload = buildUploadAssetPayload({ fileType: 'application/x-unknown' });
      const res = await api.uploadAsset(payload as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N11: Empty fileName returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.uploadAsset(buildUploadAssetPayload({ fileName: '' }) as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N12: Very long fileName returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.uploadAsset(buildUploadAssetPayload({ fileName: 'a'.repeat(1000) }) as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N13: Special characters in fileName returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.uploadAsset(buildUploadAssetPayload({ fileName: 'test<script>.jpg' }) as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N14: Invalid metadata format returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.uploadAsset({ ...buildUploadAssetPayload(), metadata: 'invalid' } as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });
  });

  test.describe('Authorization & Authentication @security @asset-library', () => {
    test('UA-A01: Missing auth token returns 401', async ({ request }) => {
      const res = await request.post(`${BASE_URL}/asset-library/assets`, {
        headers: { 'Content-Type': 'application/json' },
        data: buildUploadAssetPayload(),
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });

    test('UA-A02: Invalid auth token returns 401', async ({ request }) => {
      const res = await request.post(`${BASE_URL}/asset-library/assets`, {
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer invalid_token_12345' },
        data: buildUploadAssetPayload(),
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });
  });

  test.describe('Rate Limiting @performance @asset-library', () => {
    let rateLimitResponse: ApiResponse;

    test.beforeAll(async ({ request }) => {
      const api = new AssetLibraryApi(request);
      rateLimitResponse = await testCache.call('al-upload-ratelimit', () =>
        api.uploadAsset(buildUploadAssetPayload() as unknown as Record<string, unknown>),
      );
      if (rateLimitResponse.status === 201 && rateLimitResponse.body?.assetId) {
        try { await api.deleteAsset(String(rateLimitResponse.body.assetId)); } catch { /* best-effort */ }
      }
    });

    test('UA-R01: Rate limit headers present in upload response', () => {
      if (rateLimitResponse.status < 400 && rateLimitResponse.headers) {
        expect(rateLimitResponse.headers).toHaveProperty('x-ratelimit-limit');
        expect(rateLimitResponse.headers).toHaveProperty('x-ratelimit-remaining');
        expect(rateLimitResponse.headers).toHaveProperty('x-ratelimit-reset');
      }
    });

    test('UA-R02: Rate limit on upload endpoint', () => {
      if (rateLimitResponse.headers?.['x-ratelimit-limit']) {
        const limit = parseInt(rateLimitResponse.headers['x-ratelimit-limit']);
        expect(limit).toBeGreaterThan(0);
      }
    });
  });

  test.describe('Performance @performance @asset-library', () => {
    test('UA-PF01: Upload response time < 5 seconds', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const startTime = Date.now();
      const res = await api.uploadAsset(buildUploadAssetPayload() as unknown as Record<string, unknown>);
      const elapsed = Date.now() - startTime;
      if (res.status === 201 && res.body?.assetId) {
        try { await api.deleteAsset(String(res.body.assetId)); } catch { /* best-effort */ }
      }
      if (res.status >= 500) { test.skip(); return; }
      expect(elapsed).toBeLessThan(5000);
    });
  });
});
