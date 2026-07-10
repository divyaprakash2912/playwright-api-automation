import { test, expect, testCache } from '@/fixtures/apiFixture';
import { DisplayAdsApi } from '@/api/display-ads/DisplayAdsApi';
import {
  buildCreateCampaignPayload,
  buildCreateAdGroupPayload,
  buildUpdateAdGroupPayload,
  buildAdGroupListRequest,
} from '@/factories/DisplayAdsFactory';

test.describe('BSDA AdGroups @regression @mobile @display-ads', () => {
  let campaignId: number | null = null;
  let adGroupId: number | null = null;

  test.beforeAll(async ({ request }) => {
    const api = new DisplayAdsApi(request);
    const camp = await api.createCampaign(buildCreateCampaignPayload() as any);
    campaignId = (camp.body?.result ?? camp.body).id;
  });

  test.afterAll(async ({ request }) => {
    const api = new DisplayAdsApi(request);
    if (adGroupId && campaignId) await api.deleteAdGroup(campaignId, adGroupId);
    if (campaignId) await api.deleteCampaign(campaignId);
    testCache.clear();
  });

  test.describe('POST /{advertiser_id}/.../campaigns/{id}/adgroups', () => {
    test('returns 200 and creates adgroup @contract @smoke', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const res = await api.createAdGroup(campaignId!, buildCreateAdGroupPayload() as any);
      expect(res.status).toBe(200);
      const result = res.body?.result ?? res.body;
      if (result?.id) adGroupId = result.id;
    });
  });

  test.describe('GET /{advertiser_id}/.../adgroups/{id}', () => {
    test('returns adgroup details @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const res = await api.getAdGroup(campaignId!, adGroupId!);
      expect(res.status).toBe(200);
      expect(res.body?.result?.name).toBeDefined();
    });
  });

  test.describe('PUT /{advertiser_id}/.../adgroups/{id}', () => {
    test('updates adgroup name @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const res = await api.updateAdGroup(campaignId!, adGroupId!, buildUpdateAdGroupPayload() as any);
      expect(res.status).toBe(200);
    });
  });

  test.describe('PUT /{advertiser_id}/.../adgroups/{id}/publish', () => {
    test('publishes adgroup @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const res = await api.publishAdGroup(campaignId!, adGroupId!);
      expect(res.status).toBe(200);
    });
  });

  test.describe('PUT /{advertiser_id}/.../adgroups/{id}/unpublish', () => {
    test('unpublishes adgroup @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const res = await api.unpublishAdGroup(campaignId!, adGroupId!);
      expect(res.status).toBe(200);
    });
  });

  test.describe('POST /{advertiser_id}/.../adgroups/report', () => {
    test('lists adgroups with report @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const res = await api.listAdGroups(campaignId!, buildAdGroupListRequest() as any);
      expect(res.status).toBe(200);
    });
  });
});