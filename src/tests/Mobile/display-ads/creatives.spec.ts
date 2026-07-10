import { test, expect, testCache } from '@/fixtures/apiFixture';
import { DisplayAdsApi } from '@/api/display-ads/DisplayAdsApi';
import {
  buildCreateCampaignPayload,
  buildCreateAdGroupPayload,
  buildCreateCreativePayload,
} from '@/factories/DisplayAdsFactory';

test.describe('BSDA Creatives @regression @mobile @display-ads', () => {
  let campaignId: number | null = null;
  let adGroupId: number | null = null;

  test.beforeAll(async ({ request }) => {
    const api = new DisplayAdsApi(request);
    const camp = await api.createCampaign(buildCreateCampaignPayload() as any);
    campaignId = (camp.body?.result ?? camp.body).id;
    const ag = await api.createAdGroup(campaignId!, buildCreateAdGroupPayload() as any);
    adGroupId = (ag.body?.result ?? ag.body).id;
  });

  test.afterAll(async ({ request }) => {
    const api = new DisplayAdsApi(request);
    if (adGroupId && campaignId) await api.deleteAdGroup(campaignId, adGroupId);
    if (campaignId) await api.deleteCampaign(campaignId);
    testCache.clear();
  });

  test.describe('POST /{advertiser_id}/.../adgroups/{id}/ad_creative', () => {
    test('returns 200 and creates creative @contract @smoke', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const res = await api.createCreative(campaignId!, adGroupId!, buildCreateCreativePayload() as any);
      expect(res.status).toBe(200);
    });
  });

  test.describe('GET /{advertiser_id}/.../adgroups/{id}/ad_creative', () => {
    test('returns creatives @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const res = await api.getCreatives(campaignId!, adGroupId!);
      expect(res.status).toBe(200);
    });
  });

  test.describe('PUT /{advertiser_id}/.../adgroups/{id}/ad_creative', () => {
    test('updates creative status @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const res = await api.updateCreativeStatus(campaignId!, adGroupId!, { status: 'PAUSED' } as any);
      expect(res.status).toBe(200);
    });
  });
});