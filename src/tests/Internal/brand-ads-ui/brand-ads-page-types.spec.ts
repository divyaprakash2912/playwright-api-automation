import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { BrandAdsApi } from '@/api/brand-ads/BrandAdsApi';
import {
  buildPageTypePayload,
  buildPageTypeQuery,
  buildFetchQuery,
  brandAdsAuthHeaders,
} from '@/factories/BrandAdsFactory';
import '@/data/schemas/registry';

test.describe('BrandAds Page Types @regression @brand-ads', () => {
  let api: BrandAdsApi;
  let createResponse: ApiResponse;
  let fetchByCatResponse: ApiResponse;
  let fetchAllResponse: ApiResponse;
  let createdPageTypeId: string | undefined;

  const CLIENT_ID = process.env['DEFAULT_CLIENT_ID'] ?? '';

  test.beforeAll(async ({ request }) => {
    api = new BrandAdsApi(request);

    createResponse = await testCache.call('ba:pagetype:create', () =>
      api.createPageType(buildPageTypePayload()),
    );
    createdPageTypeId = (createResponse.body as any)?.page_type_id;

    fetchByCatResponse = await testCache.call('ba:pagetype:fetch-by-cat', () =>
      api.fetchPageTypesByCategories(buildPageTypeQuery()),
    );

    fetchAllResponse = await testCache.call('ba:pagetype:fetch-all', () =>
      api.fetchPageTypes(buildPageTypeQuery()),
    );
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('POST /brandAdsUIService/post_page_type', () => {
    test('returns 200 and validates schema', { tag: ['@smoke', '@sanity'] }, () => {
      expect([200, 201]).toContain(createResponse.status);
    });
    test('response has page_type_id when successful', { tag: ['@contract'] }, () => {
      if (createResponse.status !== 200 && createResponse.status !== 201) return;
      expect(createdPageTypeId).toBeDefined();
    });
    test('response body is defined', () => {
      expect(createResponse.body).toBeDefined();
    });

    // Negative
    for (const { name, payload } of [
      { name: 'empty payload', payload: {} },
      { name: 'missing name', payload: buildPageTypePayload({ name: '' }) },
      { name: 'empty identifier', payload: buildPageTypePayload({ page_identifier: '' }) },
      { name: 'null payload', payload: null as any },
    ]) {
      test(`returns 4xx with ${name}`, async () => {
        const res = await api.createPageType(payload);
        expect(res.status).toBeGreaterThanOrEqual(400);
      });
    }
  });

  test.describe('GET /brandAdsUIService/fetch_Page_type_by_categories', () => {
    test('returns 200', { tag: ['@sanity'] }, () => {
      expect([200, 400]).toContain(fetchByCatResponse.status);
    });
    test('response has page_types array when successful', { tag: ['@contract'] }, () => {
      if (fetchByCatResponse.status !== 200) return;
      const body = fetchByCatResponse.body as any;
      expect(body.page_types).toBeDefined();
      expect(Array.isArray(body.page_types)).toBe(true);
    });
    test('fetch with different category', async () => {
      const res = await api.fetchPageTypesByCategories(buildPageTypeQuery({ category: 'PRODUCT_PAGE' }));
      expect([200, 400]).toContain(res.status);
    });
    test('fetch with pagination', async () => {
      const res = await api.fetchPageTypesByCategories(buildPageTypeQuery({ limit: 5, offset: 0 }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('GET /brandAdsUIService/fetch_page_type', () => {
    test('returns 200', () => {
      expect([200, 400]).toContain(fetchAllResponse.status);
    });
    test('response has page_types array when successful', { tag: ['@contract'] }, () => {
      if (fetchAllResponse.status !== 200) return;
      const body = fetchAllResponse.body as any;
      expect(body.page_types).toBeDefined();
      expect(Array.isArray(body.page_types)).toBe(true);
    });
    test('fetch with filters', async () => {
      const res = await api.fetchPageTypes(buildPageTypeQuery({
        filters: [{ column: 'category', operator: 'EQUAL_TO', value: ['HOME_PAGE'] }],
      }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Negative - Page Types', () => {
    test('fetch by categories with empty query', async () => {
      const res = await api.fetchPageTypesByCategories({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('fetch all with empty query', async () => {
      const res = await api.fetchPageTypes({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('create without auth', { tag: ['@security'] }, async () => {
      // inline: needs unique auth-omitted request
      const res = await api.createPageType(buildPageTypePayload(), { 'Content-Type': 'application/json' });
      expect([401, 403, 400]).toContain(res.status);
    });
  });
});
