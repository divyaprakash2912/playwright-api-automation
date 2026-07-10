import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { BrandAdsApi } from '@/api/brand-ads/BrandAdsApi';
import {
  buildBrandAdsCampaignPayload, buildFetchQuery, buildAssignReviewerPayload,
  buildReviewerFetchQuery, buildCreativeTemplatePayload, buildInventoryConfigPayload,
  buildSaveCreativesPayload, buildTargetingDeviceQuery, buildGeoLocationQuery,
} from '@/factories/BrandAdsFactory';

test.describe('Brand Ads Management @regression @brand-ads', () => {
  let api: BrandAdsApi;
  let campaignId: string | number | undefined;
  let templateId: string | number | undefined;

  let campaignCreate: ApiResponse | undefined;
  let campaignFetch: ApiResponse | undefined;
  let campaignGet: ApiResponse | undefined;
  let campaignReviewerFetch: ApiResponse | undefined;
  let reviewerAssign: ApiResponse | undefined;
  let templateCreate: ApiResponse | undefined;
  let templateFetch: ApiResponse | undefined;
  let templateGet: ApiResponse | undefined;
  let inventoryConfig: ApiResponse | undefined;
  let inventoryConfigGet: ApiResponse | undefined;
  let targetingDevice: ApiResponse | undefined;
  let geoLocation: ApiResponse | undefined;
  let saveCreatives: ApiResponse | undefined;

  test.beforeAll(async ({ request }) => {
    api = new BrandAdsApi(request);

    campaignCreate = await testCache.call('ba:mgmt:campaign:create', () =>
      api.createCampaign(buildBrandAdsCampaignPayload()),
    );
    campaignId = (campaignCreate!.body as any)?.id ?? (campaignCreate!.body as any)?.data?.id;

    campaignFetch = await testCache.call('ba:mgmt:campaign:fetch', () =>
      api.fetchCampaigns(buildFetchQuery()),
    );

    if (campaignId) {
      [campaignGet, campaignReviewerFetch, reviewerAssign] = await Promise.all([
        testCache.call('ba:mgmt:campaign:get', () => api.getCampaignById(campaignId!)),
        testCache.call('ba:mgmt:reviewer:fetch', () => api.fetchCampaignReviewers(buildReviewerFetchQuery())),
        testCache.call('ba:mgmt:reviewer:assign', () => api.assignCampaignReviewer(buildAssignReviewerPayload({ marketingCampaignId: campaignId!, reviewerId: '1' }))),
      ]);
    }

    [templateCreate, templateFetch, inventoryConfig, targetingDevice, geoLocation, saveCreatives] = await Promise.all([
      testCache.call('ba:mgmt:template:create', () => api.createCreativeTemplate(buildCreativeTemplatePayload())),
      testCache.call('ba:mgmt:template:fetch', () => api.fetchCreativeTemplates(buildFetchQuery())),
      testCache.call('ba:mgmt:inventory:config', () => api.createInventoryConfiguration(buildInventoryConfigPayload())),
      testCache.call('ba:mgmt:targeting:device', () => api.fetchTargetingDevice(buildTargetingDeviceQuery())),
      testCache.call('ba:mgmt:targeting:geo', () => api.fetchGeoLocation(buildGeoLocationQuery())),
      testCache.call('ba:mgmt:creatives:save', () => api.saveCreatives(buildSaveCreativesPayload())),
    ]);

    templateId = (templateCreate!.body as any)?.id ?? (templateCreate!.body as any)?.data?.id;

    if (templateId) {
      templateGet = await testCache.call('ba:mgmt:template:get', () =>
        api.getCreativeTemplateById(templateId!),
      );
    }

    inventoryConfigGet = await testCache.call('ba:mgmt:inventory:get', () =>
      api.fetchInventoryConfiguration(buildFetchQuery()),
    );
  });

  test.afterAll(async () => {
    if (templateId) await api.deleteCreativeTemplate(templateId).catch(() => {});
    if (campaignId) await api.deleteCampaign(campaignId).catch(() => {});
    testCache.clear();
  });

  test.describe('Create Campaign', () => {
    test('returns 200', { tag: ['@smoke', '@sanity'] }, () => { expect(campaignCreate?.status).toBe(200); });
    test('creates with full payload variants', { tag: ['@integration'] }, async () => {
      for (const budgetType of ['DAILY', 'MONTHLY', 'TOTAL']) {
        const res = await api.createCampaign(buildBrandAdsCampaignPayload({ budgetType }));
        expect([200, 400]).toContain(res.status);
        if (res.status === 200) {
          const id = (res.body as any)?.id ?? (res.body as any)?.data?.id;
          if (id) await api.deleteCampaign(id).catch(() => {});
        }
      }
    });
  });

  test.describe('Fetch Campaigns', () => {
    test('returns 200', { tag: ['@sanity'] }, () => { expect(campaignFetch?.status).toBe(200); });
    test('fetches with different limits', async () => {
      const r1 = await api.fetchCampaigns(buildFetchQuery({ limit: 5 }));
      const r2 = await api.fetchCampaigns(buildFetchQuery({ limit: 20 }));
      expect([200, 400]).toContain(r1.status);
      expect([200, 400]).toContain(r2.status);
    });
  });

  test.describe('Get Campaign', () => {
    test('returns 200 for created campaign', () => { expect(campaignGet?.status).toBe(200); });
  });

  test.describe('Campaign Reviewer', () => {
    test('fetch returns 200', () => { expect(campaignReviewerFetch?.status).toBe(200); });
    test('assign returns 200', () => { expect(reviewerAssign?.status).toBe(200); });
    test('assign with missing fields returns 4xx', async () => {
      const res = await api.assignCampaignReviewer({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('Creative Templates', () => {
    test('create returns 200', () => { expect(templateCreate?.status).toBe(200); });
    test('fetch returns 200', () => { expect(templateFetch?.status).toBe(200); });
    test('get by id returns 200', () => { expect(templateGet?.status).toBe(200); });
    test('create with missing name returns 4xx', async () => {
      const res = await api.createCreativeTemplate({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('fetch with negative limit returns 4xx', async () => {
      const res = await api.fetchCreativeTemplates(buildFetchQuery({ limit: -1 }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('Inventory Configuration', () => {
    test('create returns 200', () => { expect(inventoryConfig?.status).toBe(200); });
    test('fetch returns 200', () => { expect(inventoryConfigGet?.status).toBe(200); });
    test('create with empty payload returns 4xx', async () => {
      const res = await api.createInventoryConfiguration({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('Targeting', () => {
    test('device targeting returns 200', () => { expect(targetingDevice?.status).toBe(200); });
    test('geo location returns 200', () => { expect(geoLocation?.status).toBe(200); });
    test('device with empty query returns 4xx', async () => {
      const res = await api.fetchTargetingDevice({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('geo with empty query returns 4xx', async () => {
      const res = await api.fetchGeoLocation({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('Save Creatives', () => {
    test('returns 200', () => { expect(saveCreatives?.status).toBe(200); });
    test('with null creatives returns 4xx', async () => {
      const res = await api.saveCreatives(buildSaveCreativesPayload({ creatives: null as any }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('Delete Campaign', () => {
    test('returns 200 or 204', async () => {
      if (!campaignId) return;
      const res = await api.deleteCampaign(campaignId);
      expect([200, 204]).toContain(res.status);
      campaignId = undefined;
    });
  });
});
