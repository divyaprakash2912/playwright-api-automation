import { test, expect, testCache } from '@/fixtures/apiFixture';
import { DisplayAdsApi } from '@/api/display-ads/DisplayAdsApi';
import {
  buildCreateCampaignPayload,
  buildUpdateCampaignPayload,
  buildCampaignListRequest,
  DEFAULT_ADVERTISER_ID,
} from '@/factories/DisplayAdsFactory';

test.describe('BSDA Campaigns @regression @mobile @display-ads', () => {
  let createdCampaignId: number | null = null;

  test.afterAll(async ({ request }) => {
    if (createdCampaignId) {
      const api = new DisplayAdsApi(request);
      await api.deleteCampaign(createdCampaignId);
    }
    testCache.clear();
  });

  test.describe('POST /{advertiser_id}/sponsored_display/campaigns', () => {
    test('returns 200 and creates campaign @contract @smoke @sanity', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const res = await api.createCampaign(buildCreateCampaignPayload() as any);
      expect(res.status).toBe(200);
      expect(res.body).toBeDefined();
      const result = res.body?.result ?? res.body;
      if (result?.id) createdCampaignId = result.id;
    });
  });

  test.describe('GET /{advertiser_id}/sponsored_display/campaigns/{id}', () => {
    test('returns campaign details @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const create = await api.createCampaign(buildCreateCampaignPayload() as any);
      const result = create.body?.result ?? create.body;
      expect(result?.id).toBeDefined();
      createdCampaignId = result.id;

      const res = await api.getCampaign(result.id);
      expect(res.status).toBe(200);
      expect(res.body?.result?.name).toBeDefined();
    });
  });

  test.describe('PUT /{advertiser_id}/sponsored_display/campaigns/{id}', () => {
    test('updates campaign name @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const create = await api.createCampaign(buildCreateCampaignPayload() as any);
      const id = (create.body?.result ?? create.body).id;

      const res = await api.updateCampaign(id, buildUpdateCampaignPayload() as any);
      expect(res.status).toBe(200);
    });
  });

  test.describe('PUT /{advertiser_id}/sponsored_display/campaigns/{id}/publish', () => {
    test('publishes campaign @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const create = await api.createCampaign(buildCreateCampaignPayload() as any);
      const id = (create.body?.result ?? create.body).id;

      const res = await api.publishCampaign(id);
      expect(res.status).toBe(200);
    });
  });

  test.describe('PUT /{advertiser_id}/sponsored_display/campaigns/{id}/unpublish', () => {
    test('unpublishes campaign @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const create = await api.createCampaign(buildCreateCampaignPayload() as any);
      const id = (create.body?.result ?? create.body).id;

      await api.publishCampaign(id);
      const res = await api.unpublishCampaign(id);
      expect(res.status).toBe(200);
    });
  });

  test.describe('POST /{advertiser_id}/sponsored_display/campaigns/report', () => {
    test('lists campaigns with report @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const res = await api.listCampaigns(buildCampaignListRequest() as any);
      expect(res.status).toBe(200);
    });
  });
});