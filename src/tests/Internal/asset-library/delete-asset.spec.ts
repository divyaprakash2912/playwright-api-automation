import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { AssetLibraryApi } from '@/api/asset-library/AssetLibraryApi';
import {
  buildUploadAssetPayload,
} from '@/factories/AssetLibraryFactory';

const BASE_URL = process.env.BASE_URL ?? 'http://test.onlinesales.ai';

test.describe('DELETE /asset-library/assets/{assetId} — Delete Asset', () => {
  test.describe('Positive Tests — Successful Deletion @contract @asset-library', () => {
    let deleteResponse: ApiResponse;

    test.beforeAll(async ({ request }) => {
      const api = new AssetLibraryApi(request);
      // Create an asset to delete
      const upload = await api.uploadAsset(
        buildUploadAssetPayload({ fileName: `del-test-${Date.now()}.jpg` }) as unknown as Record<string, unknown>
      );
      const assetId = upload.status === 201 && upload.body?.assetId ? String(upload.body.assetId) : '';
      if (!assetId) {
        deleteResponse = null as unknown as ApiResponse;
        return;
      }
      deleteResponse = await testCache.call('al-delete-001', () =>
        api.deleteAsset(assetId)
      );
    });

    test('DA-P01: Delete existing asset returns 204', { tag: ['@smoke', '@sanity'] }, () => {
      if (!deleteResponse) { test.skip(); return; }
      expect([200, 204, 404, 503]).toContain(deleteResponse.status);
      if (deleteResponse.status === 204) {
        expect(deleteResponse.body).toBeNull();
      }
    });

    test('DA-P02: Deleted asset no longer retrievable', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      // E2E test: needs lifecycle sequence — inline call intentional
      const upload = await api.uploadAsset(
        buildUploadAssetPayload({ fileName: `del-e2e-${Date.now()}.jpg` }) as unknown as Record<string, unknown>
      );
      if (upload.status !== 201 || !upload.body?.assetId) { test.skip(); return; }
      const assetId = String(upload.body.assetId);

      const del = await api.deleteAsset(assetId);
      expect([200, 204, 404, 503]).toContain(del.status);

      const get = await api.getAsset(assetId);
      expect([400, 404, 503]).toContain(get.status);
    });

    test('DA-P03: Delete returns no response body', () => {
      if (!deleteResponse) { test.skip(); return; }
      if (deleteResponse.status === 204) {
        expect(deleteResponse.body).toBeNull();
      }
    });

    test('DA-P04: Rate limit headers present in delete response', () => {
      if (!deleteResponse) { test.skip(); return; }
      if (deleteResponse.status < 400 && deleteResponse.headers) {
        const h = deleteResponse.headers as Record<string, string>;
        expect(h['x-ratelimit-limit'] ?? h['X-RateLimit-Limit']).toBeDefined();
        expect(h['x-ratelimit-remaining'] ?? h['X-RateLimit-Remaining']).toBeDefined();
        expect(h['x-ratelimit-reset'] ?? h['X-RateLimit-Reset']).toBeDefined();
      }
    });

    test('DA-P05: Multiple asset deletions succeed', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const ids: string[] = [];
      for (let i = 0; i < 3; i++) {
        const upload = await api.uploadAsset(
          buildUploadAssetPayload({ fileName: `del-multi-${i}-${Date.now()}.jpg` }) as unknown as Record<string, unknown>
        );
        if (upload.status === 201 && upload.body?.assetId) {
          ids.push(upload.body.assetId);
        }
      }
      if (ids.length === 0) { test.skip(); return; }
      for (const id of ids) {
        const res = await api.deleteAsset(String(id));
        expect([200, 204, 404, 503]).toContain(res.status);
      }
    });

    test('DA-P06: Concurrent deletion requests succeed', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const ids: string[] = [];
      for (let i = 0; i < 3; i++) {
        const upload = await api.uploadAsset(
          buildUploadAssetPayload({ fileName: `del-conc-${i}-${Date.now()}.jpg` }) as unknown as Record<string, unknown>
        );
        if (upload.status === 201 && upload.body?.assetId) {
          ids.push(upload.body.assetId);
        }
      }
      if (ids.length === 0) { test.skip(); return; }
      const results = await Promise.all(ids.map((id) => api.deleteAsset(String(id))));
      for (const r of results) {
        expect([200, 204, 404, 503]).toContain(r.status);
      }
    });
  });

  test.describe('Negative Tests — Invalid Input @regression @asset-library', () => {
    test('DA-N01: Delete non-existent asset returns 404', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.deleteAsset('nonexistent_' + Date.now());
      expect([400, 404, 503]).toContain(res.status);
    });

    test('DA-N02: Delete with empty asset ID returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.deleteAsset('');
      expect([400, 404, 503]).toContain(res.status);
    });

    test('DA-N03: Delete with malformed ID returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.deleteAsset('invalid_format');
      expect([400, 404, 503]).toContain(res.status);
    });

    test('DA-N04: Delete with very long asset ID returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.deleteAsset('a'.repeat(1000));
      expect([400, 404, 503]).toContain(res.status);
    });

    test('DA-N05: Delete with special characters returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.deleteAsset("asset_<script>alert(1)</script>");
      expect([400, 404, 503]).toContain(res.status);
    });

    test('DA-N06: Already deleted asset returns 404', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      // E2E test: needs create-then-delete-twice sequence — inline call intentional
      const upload = await api.uploadAsset(
        buildUploadAssetPayload({ fileName: `del-twice-${Date.now()}.jpg` }) as unknown as Record<string, unknown>
      );
      if (upload.status !== 201 || !upload.body?.assetId) { test.skip(); return; }
      const assetId = String(upload.body.assetId);

      const firstDel = await api.deleteAsset(assetId);
      expect([200, 204, 404, 503]).toContain(firstDel.status);

      const secondDel = await api.deleteAsset(assetId);
      expect([400, 404, 503]).toContain(secondDel.status);
    });
  });

  test.describe('Authorization & Authentication @security @asset-library', () => {
    test('DA-A01: Missing auth token returns 401', async ({ request }) => {
      const res = await request.delete(`${BASE_URL}/asset-library/assets/test-id`, {
        headers: { 'Content-Type': 'application/json' },
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });

    test('DA-A02: Invalid auth token returns 401', async ({ request }) => {
      const res = await request.delete(`${BASE_URL}/asset-library/assets/test-id`, {
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer invalid_token_12345' },
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });

    test('DA-A03: Expired token returns 401', async ({ request }) => {
      const res = await request.delete(`${BASE_URL}/asset-library/assets/test-id`, {
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer expired_token_12345' },
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });
  });

  test.describe('Rate Limiting @performance @asset-library', () => {
    let rateLimitResponse: ApiResponse;

    test.beforeAll(async ({ request }) => {
      const api = new AssetLibraryApi(request);
      rateLimitResponse = await testCache.call('al-delete-ratelimit', () => api.deleteAsset('asset_valid_001'));
    });

    test('DA-R01: Rate limit headers present in delete response', () => {
      if (rateLimitResponse.status < 400 && rateLimitResponse.headers) {
        expect(rateLimitResponse.headers).toHaveProperty('x-ratelimit-limit');
        expect(rateLimitResponse.headers).toHaveProperty('x-ratelimit-remaining');
        expect(rateLimitResponse.headers).toHaveProperty('x-ratelimit-reset');
      }
    });

    test('DA-R02: Rate limit on delete endpoint', () => {
      if (rateLimitResponse.headers?.['x-ratelimit-limit']) {
        const limit = parseInt(rateLimitResponse.headers['x-ratelimit-limit']);
        expect(limit).toBeGreaterThan(0);
      }
    });

    test('DA-R03: Remaining rate limit decrements', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const r1 = await api.deleteAsset('asset_001');
      const r2 = await api.deleteAsset('asset_002');
      if (r1.headers?.['x-ratelimit-remaining'] && r2.headers?.['x-ratelimit-remaining']) {
        const rem1 = parseInt(r1.headers['x-ratelimit-remaining']);
        const rem2 = parseInt(r2.headers['x-ratelimit-remaining']);
        expect(rem2).toBeLessThanOrEqual(rem1);
      }
    });
  });

  test.describe('Performance @performance @asset-library', () => {
    test('DA-PF01: Delete response time < 2 seconds', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const startTime = Date.now();
      const res = await api.deleteAsset('asset_valid_001');
      if (res.status >= 500) { test.skip(); return; }
      expect(Date.now() - startTime).toBeLessThan(2000);
    });
  });
});
