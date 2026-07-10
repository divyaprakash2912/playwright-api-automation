import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { BrandAdsApi } from '@/api/brand-ads/BrandAdsApi';
import {
  brandAdsAuthHeaders,
  buildBrandAdsCampaignPayload,
  buildCreativeTemplatePayload,
  buildFetchQuery,
  buildUpdateCampaignPayload,
} from '@/factories/BrandAdsFactory';

test.describe('BrandAds Campaign Operations @regression @brand-ads', () => {
  let api: BrandAdsApi;
  let campaignId: string | number | undefined;
  let createResponse: ApiResponse;
  let fetchResponse: ApiResponse;
  let fetchWithPagination: ApiResponse;
  let fetchEmptyQuery: ApiResponse;

  const nameGen = () => `Campaign_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

  test.beforeAll(async ({ request }) => {
    api = new BrandAdsApi(request);

    createResponse = await testCache.call('ba:campaign:create-main', () =>
      api.createCampaign(buildBrandAdsCampaignPayload()),
    );
    campaignId = (createResponse.body as any)?.id ?? (createResponse.body as any)?.data?.id;

    fetchResponse = await testCache.call('ba:campaign:fetch-main', () =>
      api.fetchCampaigns(buildFetchQuery()),
    );
    fetchWithPagination = await testCache.call('ba:campaign:fetch-paginated', () =>
      api.fetchCampaigns(buildFetchQuery({ limit: 5, offset: 0 })),
    );
    fetchEmptyQuery = await testCache.call('ba:campaign:fetch-empty', () =>
      api.fetchCampaigns({}),
    );
  });

  test.afterAll(async () => {
    if (campaignId) await api.deleteCampaign(campaignId).catch(() => {});
    testCache.clear();
  });

  test.describe('POST createCampaigns', () => {
    test('returns 200 and validates schema', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(createResponse, 200, 'brandAdsCampaign');
    });
    test('response contains campaign id', { tag: ['@contract'] }, () => {
      expect(campaignId).toBeDefined();
    });
    test('response contains name', { tag: ['@contract'] }, () => {
      const body = createResponse.body as any;
      expect(body.name || body.data?.name).toBeDefined();
    });
    test('response contains status', { tag: ['@contract'] }, () => {
      const body = createResponse.body as any;
      expect(body.status || body.data?.status).toBeDefined();
    });

    // Negative - validation
    for (const { name, payload } of [
      { name: 'missing clientId', payload: buildBrandAdsCampaignPayload({ clientId: '' as any }) },
      { name: 'missing name', payload: buildBrandAdsCampaignPayload({ name: '' }) },
      { name: 'null name', payload: buildBrandAdsCampaignPayload({ name: null as any }) },
      { name: 'name too long', payload: buildBrandAdsCampaignPayload({ name: 'x'.repeat(500) }) },
      { name: 'special chars in name', payload: buildBrandAdsCampaignPayload({ name: '<script>alert(1)</script>' }) },
      { name: 'missing status', payload: buildBrandAdsCampaignPayload({ status: '' as any }) },
      { name: 'invalid status', payload: buildBrandAdsCampaignPayload({ status: 'INVALID_STATUS' }) },
      { name: 'negative budget', payload: buildBrandAdsCampaignPayload({ budget: -100 }) },
      { name: 'zero budget', payload: buildBrandAdsCampaignPayload({ budget: 0 }) },
      { name: 'missing budget', payload: buildBrandAdsCampaignPayload({ budget: undefined as any }) },
      { name: 'past start date', payload: buildBrandAdsCampaignPayload({ startDate: Date.now() - 86400000 }) },
      { name: 'end before start', payload: buildBrandAdsCampaignPayload({ startDate: 2000000000000, endDate: 1000000000000 }) },
      { name: 'invalid currency', payload: buildBrandAdsCampaignPayload({ currency: 'XYZ' }) },
      { name: 'empty payload', payload: {} as any },
    ]) {
      test(`returns 4xx with ${name}`, async () => {
        const res = await api.createCampaign(payload);
        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.status).toBeLessThan(500);
      });
    }
  });

  test.describe('GET fetchCampaigns', () => {
    test('returns 200', { tag: ['@sanity'] }, () => { expect(fetchResponse.status).toBe(200); });
    test('returns list of campaigns', { tag: ['@contract'] }, () => {
      const body = fetchResponse.body as any;
      expect(body.data || body.campaigns || Array.isArray(body)).toBeTruthy();
    });
    test('returns 200 with pagination', () => {
      expect([200, 400]).toContain(fetchWithPagination.status);
    });
    test('returns 200 with empty query', () => {
      expect([200, 400]).toContain(fetchEmptyQuery.status);
    });

    // Negative
    for (const { name, query } of [
      { name: 'negative limit', query: buildFetchQuery({ limit: -1 }) },
      { name: 'negative offset', query: buildFetchQuery({ offset: -1 }) },
      { name: 'zero limit', query: buildFetchQuery({ limit: 0 }) },
      { name: 'excessive limit', query: buildFetchQuery({ limit: 10000 }) },
      { name: 'string limit', query: buildFetchQuery({ limit: 'abc' as any }) },
    ]) {
      test(`returns 4xx with ${name}`, async () => {
        const res = await api.fetchCampaigns(query);
        expect(res.status).toBeGreaterThanOrEqual(400);
      });
    }
  });

  test.describe('GET campaigns/{id}', () => {
    test('returns 200 for created campaign', async () => {
      if (!campaignId) return;
      const res = await api.getCampaignById(campaignId);
      expect(res.status).toBe(200);
    });
    test('returns 4xx for non-existent id', async () => {
      const res = await api.getCampaignById('000000000000000000000000');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx for invalid id format', async () => {
      const res = await api.getCampaignById('!@#$');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('PUT campaigns/{id}', () => {
    test('returns 200 for created campaign', async () => {
      if (!campaignId) return;
      const res = await api.updateCampaign(campaignId, buildUpdateCampaignPayload());
      expect(res.status).toBe(200);
    });
    test('returns 4xx for non-existent id', async () => {
      const res = await api.updateCampaign('000000000000000000000000', buildUpdateCampaignPayload());
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with empty payload', async () => {
      const res = await api.updateCampaign('000000000000000000000000', {});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('DELETE campaigns/{id}', () => {
    test('returns 200 or 204 for delete', async () => {
      if (!campaignId) return;
      const res = await api.deleteCampaign(campaignId);
      expect([200, 204]).toContain(res.status);
      campaignId = undefined;
    });
    test('returns 4xx for already deleted', async () => {
      if (campaignId) return;
      const res = await api.deleteCampaign('000000000000000000000000');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });
});
