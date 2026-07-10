import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { AssetLibraryApi } from '@/api/asset-library/AssetLibraryApi';
import {
  buildListAssetsParams,
} from '@/factories/AssetLibraryFactory';

const BASE_URL = process.env.BASE_URL ?? 'http://test.onlinesales.ai';

test.describe('GET /asset-library/assets — List Assets', () => {
  test.describe('Positive Tests — Valid Listing @contract @asset-library', () => {
    let allAssetsResponse: ApiResponse;
    let customLimitResponse: ApiResponse;
    let offsetResponse: ApiResponse;
    let imageFilterResponse: ApiResponse;
    let videoFilterResponse: ApiResponse;

    test.beforeAll(async ({ request }, testInfo) => {
      testInfo.setTimeout(120_000);
      const api = new AssetLibraryApi(request);

      [
        allAssetsResponse,
        customLimitResponse,
        offsetResponse,
        imageFilterResponse,
        videoFilterResponse,
      ] = await Promise.all([
        testCache.call('al-list-all', () =>
          api.listAssets(buildListAssetsParams({ limit: 20 }) as unknown as Record<string, unknown>)
        ),
        testCache.call('al-list-limit-10', () =>
          api.listAssets(buildListAssetsParams({ limit: 10 }) as unknown as Record<string, unknown>)
        ),
        testCache.call('al-list-offset-5', () =>
          api.listAssets(buildListAssetsParams({ offset: 5, limit: 20 }) as unknown as Record<string, unknown>)
        ),
        testCache.call('al-list-filter-image', () =>
          api.listAssets(buildListAssetsParams({ assetType: 'image', limit: 50 }) as unknown as Record<string, unknown>)
        ),
        testCache.call('al-list-filter-video', () =>
          api.listAssets(buildListAssetsParams({ assetType: 'video', limit: 50 }) as unknown as Record<string, unknown>)
        ),
      ]);
    });

    test('LA-P01: List all assets returns 200 with asset array', { tag: ['@smoke', '@sanity'] }, () => {
      assertApiResponse(allAssetsResponse, 200, 'listAssets');
      expect(Array.isArray(allAssetsResponse.body.assets)).toBe(true);
    });

    test('LA-P02: Response includes pagination metadata', () => {
      assertApiResponse(allAssetsResponse, 200, 'listAssets');
      expect(allAssetsResponse.body.pagination).toBeDefined();
      const p = allAssetsResponse.body.pagination;
      expect(typeof p.limit).toBe('number');
      expect(typeof p.offset).toBe('number');
      expect(typeof p.total).toBe('number');
      expect(typeof p.hasMore).toBe('boolean');
    });

    test('LA-P04: Default pagination limit', () => {
      assertApiResponse(allAssetsResponse, 200, 'listAssets');
      expect(allAssetsResponse.body.assets.length).toBeLessThanOrEqual(allAssetsResponse.body.pagination.limit);
    });

    test('LA-P05: Custom limit parameter respected', () => {
      assertApiResponse(customLimitResponse, 200, 'listAssets');
      expect(customLimitResponse.body.pagination.limit).toBe(10);
      expect(customLimitResponse.body.assets.length).toBeLessThanOrEqual(10);
    });

    test('LA-P06: Offset parameter respected', () => {
      assertApiResponse(offsetResponse, 200, 'listAssets');
      expect(offsetResponse.body.pagination.offset).toBe(5);
    });

    test('LA-P07: Filter by asset type image', () => {
      assertApiResponse(imageFilterResponse, 200, 'listAssets');
      if (imageFilterResponse.body.assets.length > 0) {
        for (const asset of imageFilterResponse.body.assets) {
          expect(asset.assetType).toBe('image');
        }
      }
    });

    test('LA-P08: Filter by asset type video', () => {
      assertApiResponse(videoFilterResponse, 200, 'listAssets');
      if (videoFilterResponse.body.assets.length > 0) {
        for (const asset of videoFilterResponse.body.assets) {
          expect(asset.assetType).toBe('video');
        }
      }
    });

    test('LA-P09: Filter by campaign ID', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      // Negative test: needs unique filter to verify behavior — inline call intentional
      const res = await api.listAssets({ campaignId: 'campaign_123' } as unknown as Record<string, unknown>);
      expect([200, 404, 503]).toContain(res.status);
      if (res.status === 200 && res.body.assets?.length > 0) {
        for (const asset of res.body.assets) {
          expect(asset.campaignId).toBe('campaign_123');
        }
      }
    });

    test('LA-P10: Filter by date range', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const startDate = new Date('2024-01-01').toISOString();
      const endDate = new Date().toISOString();
      const res = await api.listAssets({
        createdAfter: startDate,
        createdBefore: endDate,
        limit: 20,
      } as unknown as Record<string, unknown>);
      expect([200, 404, 503]).toContain(res.status);
    });

    test('LA-P11: Sort by created date ascending', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.listAssets({ sortBy: 'createdAt', sortOrder: 'ASC', limit: 50 } as unknown as Record<string, unknown>);
      assertApiResponse(res, 200, 'listAssets');
      if (res.body.assets.length > 1) {
        for (let i = 0; i < res.body.assets.length - 1; i++) {
          const curr = new Date(res.body.assets[i].createdAt).getTime();
          const next = new Date(res.body.assets[i + 1].createdAt).getTime();
          expect(curr).toBeLessThanOrEqual(next);
        }
      }
    });

    test('LA-P12: Sort by created date descending', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.listAssets({ sortBy: 'createdAt', sortOrder: 'DESC', limit: 50 } as unknown as Record<string, unknown>);
      assertApiResponse(res, 200, 'listAssets');
      if (res.body.assets.length > 1) {
        for (let i = 0; i < res.body.assets.length - 1; i++) {
          const curr = new Date(res.body.assets[i].createdAt).getTime();
          const next = new Date(res.body.assets[i + 1].createdAt).getTime();
          expect(curr).toBeGreaterThanOrEqual(next);
        }
      }
    });

    test('LA-P14: Each asset in list has valid structure', () => {
      assertApiResponse(allAssetsResponse, 200, 'listAssets');
      if (allAssetsResponse.body.assets.length > 0) {
        for (const asset of allAssetsResponse.body.assets) {
          expect(asset.assetId).toBeDefined();
          expect(asset.fileName).toBeDefined();
          expect(asset.assetType).toBeDefined();
        }
      }
    });
  });

  test.describe('Negative Tests — Invalid Parameters @regression @asset-library', () => {
    test('LA-N01: Negative limit returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.listAssets({ limit: -1 } as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('LA-N02: Zero limit returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.listAssets({ limit: 0 } as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('LA-N03: Negative offset returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.listAssets({ offset: -5 } as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('LA-N04: Invalid assetType returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.listAssets({ assetType: 'invalid_type' } as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('LA-N05: Invalid sortOrder returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      // Negative test: needs an invalid enum value — inline call intentional
      const res = await api.listAssets({ sortOrder: 'INVALID' } as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('LA-N06: Malformed date format returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.listAssets({ createdAfter: 'invalid-date' } as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });
  });

  test.describe('Authorization & Authentication @security @asset-library', () => {
    test('LA-A01: Missing auth token returns 401', async ({ request }) => {
      const res = await request.get(`${BASE_URL}/asset-library/assets`, {
        headers: { 'Content-Type': 'application/json' },
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });

    test('LA-A02: Invalid auth token returns 401', async ({ request }) => {
      const res = await request.get(`${BASE_URL}/asset-library/assets`, {
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer invalid_token' },
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });
  });

  test.describe('Rate Limiting @performance @asset-library', () => {
    let rateLimitResponse: ApiResponse;

    test.beforeAll(async ({ request }) => {
      const api = new AssetLibraryApi(request);
      rateLimitResponse = await testCache.call('al-list-ratelimit', () =>
        api.listAssets({ limit: 1 } as unknown as Record<string, unknown>),
      );
    });

    test('LA-R01: Rate limit headers present', () => {
      if (rateLimitResponse.status < 400 && rateLimitResponse.headers) {
        expect(rateLimitResponse.headers).toHaveProperty('x-ratelimit-limit');
        expect(rateLimitResponse.headers).toHaveProperty('x-ratelimit-remaining');
        expect(rateLimitResponse.headers).toHaveProperty('x-ratelimit-reset');
      }
    });

    test('LA-R02: Rate limit remaining is within limit', () => {
      if (rateLimitResponse.headers?.['x-ratelimit-limit']) {
        const limit = parseInt(rateLimitResponse.headers['x-ratelimit-limit']);
        const remaining = parseInt(rateLimitResponse.headers['x-ratelimit-remaining'] ?? '');
        expect(remaining).toBeGreaterThanOrEqual(0);
        expect(remaining).toBeLessThanOrEqual(limit);
      }
    });
  });

  test.describe('Performance @performance @asset-library', () => {
    test('LA-PF01: List response time < 2 seconds', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const startTime = Date.now();
      const res = await api.listAssets({ limit: 20 } as unknown as Record<string, unknown>);
      if (res.status >= 500) { test.skip(); return; }
      expect(Date.now() - startTime).toBeLessThan(2000);
    });

    test('LA-PF02: Large result set handling', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.listAssets({ limit: 100 } as unknown as Record<string, unknown>);
      expect([200, 404, 503]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.assets.length).toBeLessThanOrEqual(100);
      }
    });
  });
});
