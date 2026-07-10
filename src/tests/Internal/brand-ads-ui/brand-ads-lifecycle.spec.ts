import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { BrandAdsApi } from '@/api/brand-ads/BrandAdsApi';
import {
  buildBrandAdsCampaignPayload, buildUpdateCampaignPayload,
  buildCreativeTemplatePayload, buildUpdateCreativeTemplatePayload,
  buildValidateCreativeTemplatePayload,
  buildInventoryConfigPayload, buildUpdateInventoryConfigPayload,
  buildSaveInventoryConfigPayload, buildFetchQuery, buildAssignReviewerPayload,
} from '@/factories/BrandAdsFactory';

test.describe('Brand Ads Lifecycle @regression @integration @brand-ads', () => {
  let api: BrandAdsApi;
  let campaignId: string | number | undefined;
  let templateId: string | number | undefined;
  let inventoryId: string | number | undefined;

  let campaignGet: ApiResponse | undefined;
  let campaignUpdate: ApiResponse | undefined;
  let reviewerAssign: ApiResponse | undefined;
  let reviewerFetch: ApiResponse | undefined;

  let templateGet: ApiResponse | undefined;
  let templateUpdate: ApiResponse | undefined;
  let templateValidate: ApiResponse | undefined;
  let templatePreview: ApiResponse | undefined;

  let inventoryFetch: ApiResponse | undefined;
  let inventoryGet: ApiResponse | undefined;
  let inventoryUpdate: ApiResponse | undefined;
  let inventorySave: ApiResponse | undefined;

  test.beforeAll(async ({ request }) => {
    api = new BrandAdsApi(request);

    const campRes = await testCache.call('ba:life:campaign:create', () =>
      api.createCampaign(buildBrandAdsCampaignPayload()),
    );
    campaignId = (campRes.body as any)?.id ?? (campRes.body as any)?.data?.id;

    const tplRes = await testCache.call('ba:life:template:create', () =>
      api.createCreativeTemplate(buildCreativeTemplatePayload()),
    );
    templateId = (tplRes.body as any)?.id ?? (tplRes.body as any)?.data?.id;

    const invRes = await testCache.call('ba:life:inventory:create', () =>
      api.createInventoryConfiguration(buildInventoryConfigPayload()),
    );
    inventoryId = (invRes.body as any)?.id ?? (invRes.body as any)?.data?.id;

    if (campaignId) {
      [campaignGet, campaignUpdate, reviewerAssign, reviewerFetch] = await Promise.all([
        testCache.call('ba:life:campaign:get', () => api.getCampaignById(campaignId!)),
        testCache.call('ba:life:campaign:update', () => api.updateCampaign(campaignId!, buildUpdateCampaignPayload())),
        testCache.call('ba:life:reviewer:assign', () => api.assignCampaignReviewer(buildAssignReviewerPayload({ marketingCampaignId: campaignId!, reviewerId: '1' }))),
        testCache.call('ba:life:reviewer:fetch', () => api.fetchCampaignReviewers(buildFetchQuery())),
      ]);
    }

    if (templateId) {
      [templateGet, templateUpdate, templateValidate, templatePreview] = await Promise.all([
        testCache.call('ba:life:template:get', () => api.getCreativeTemplateById(templateId!)),
        testCache.call('ba:life:template:update', () => api.updateCreativeTemplate(templateId!, buildUpdateCreativeTemplatePayload())),
        testCache.call('ba:life:template:validate', () => api.validateCreativeTemplate(buildValidateCreativeTemplatePayload())),
        testCache.call('ba:life:template:preview', () => api.previewCreativeTemplate(templateId!)),
      ]);
    }

    if (inventoryId) {
      [inventoryFetch, inventoryGet, inventoryUpdate, inventorySave] = await Promise.all([
        testCache.call('ba:life:inv:fetch', () => api.fetchInventoryConfiguration(buildFetchQuery())),
        testCache.call('ba:life:inv:get', () => api.getInventoryConfigById(inventoryId!)),
        testCache.call('ba:life:inv:update', () => api.updateInventoryConfiguration(inventoryId!, buildUpdateInventoryConfigPayload())),
        testCache.call('ba:life:inv:save', () => api.saveInventoryConfiguration(buildSaveInventoryConfigPayload())),
      ]);
    }
  });

  test.afterAll(async () => {
    if (inventoryId) await api.deleteInventoryConfiguration(inventoryId).catch(() => {});
    if (templateId) await api.deleteCreativeTemplate(templateId).catch(() => {});
    if (campaignId) await api.deleteCampaign(campaignId).catch(() => {});
    testCache.clear();
  });

  test.describe('Campaign', () => {
    test('get by id returns 200', { tag: ['@smoke', '@sanity'] }, () => { expect(campaignGet?.status).toBe(200); });
    test('update returns 200', () => { expect(campaignUpdate?.status).toBe(200); });
    test('assign reviewer returns 200', () => { expect(reviewerAssign?.status).toBe(200); });

    // Negative
    test('get by non-existent id returns 4xx', async () => {
      const res = await api.getCampaignById('000000000000000000000000');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('update with empty payload returns 4xx', async () => {
      if (!campaignId) return;
      const res = await api.updateCampaign(campaignId!, {});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('assign reviewer with empty payload returns 4xx', async () => {
      if (!campaignId) return;
      const res = await api.assignCampaignReviewer({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('Creative Template', () => {
    test('get by id returns 200', () => { expect(templateGet?.status).toBe(200); });
    test('update returns 200', () => { expect(templateUpdate?.status).toBe(200); });
    test('validate returns 200', () => { expect(templateValidate?.status).toBe(200); });
    test('preview returns 200', () => { expect(templatePreview?.status).toBe(200); });

    // Negative
    test('get by non-existent id returns 4xx', async () => {
      const res = await api.getCreativeTemplateById('000000000000000000000000');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('update with empty payload returns 4xx', async () => {
      if (!templateId) return;
      const res = await api.updateCreativeTemplate(templateId!, {});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('validate with empty payload returns 4xx', async () => {
      const res = await api.validateCreativeTemplate({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('preview non-existent template returns 4xx', async () => {
      const res = await api.previewCreativeTemplate('000000000000000000000000');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('Inventory Configuration', () => {
    test('fetch returns 200', () => { expect(inventoryFetch?.status).toBe(200); });
    test('get by id returns 200', () => { expect(inventoryGet?.status).toBe(200); });
    test('update returns 200', () => { expect(inventoryUpdate?.status).toBe(200); });
    test('save returns 200', () => { expect(inventorySave?.status).toBe(200); });

    // Negative
    test('fetch with negative limit returns 4xx', async () => {
      const res = await api.fetchInventoryConfiguration(buildFetchQuery({ limit: -1 }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('get by non-existent id returns 4xx', async () => {
      const res = await api.getInventoryConfigById('000000000000000000000000');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('update with empty payload returns 4xx', async () => {
      if (!inventoryId) return;
      const res = await api.updateInventoryConfiguration(inventoryId!, {});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('save with empty payload returns 4xx', async () => {
      const res = await api.saveInventoryConfiguration({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('Delete', () => {
    test('delete inventory returns 200 or 204', async () => {
      if (!inventoryId) return;
      const res = await api.deleteInventoryConfiguration(inventoryId);
      expect([200, 204]).toContain(res.status);
      inventoryId = undefined;
    });
    test('delete non-existent inventory returns 4xx', async () => {
      const res = await api.deleteInventoryConfiguration('000000000000000000000000');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });
});
