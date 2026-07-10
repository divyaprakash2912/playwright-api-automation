import { test, expect, testCache } from '@/fixtures/apiFixture';
import { DisplayAdsApi } from '@/api/display-ads/DisplayAdsApi';
import {
  buildCreateCampaignPayload,
  buildCreateAdGroupPayload,
  buildAutoTargeting,
  buildGeoManualTargeting,
  buildDeviceManualTargeting,
  buildSetTargetingPayload,
} from '@/factories/DisplayAdsFactory';

test.describe('BSDA Targeting @regression @mobile @display-ads', () => {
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

  test.describe('PUT /{advertiser_id}/.../targeting/adgroups/{id}', () => {
    test('sets GEO auto targeting @functional @smoke', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const payload = buildSetTargetingPayload([buildAutoTargeting('GEO')]);
      const res = await api.setTargeting(campaignId!, adGroupId!, payload as any);
      expect(res.status).toBe(200);
    });

    test('sets GEO + DEVICE manual targeting @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const payload = buildSetTargetingPayload([
        buildGeoManualTargeting(['maharashtra,india'], ['delhi,india']),
        buildDeviceManualTargeting(['ANDROID']),
      ]);
      const res = await api.setTargeting(campaignId!, adGroupId!, payload as any);
      expect(res.status).toBe(200);
    });
  });

  test.describe('GET /{advertiser_id}/.../targeting/adgroups/{id}', () => {
    test('returns targeting configuration @functional', async ({ request }) => {
      const api = new DisplayAdsApi(request);
      const res = await api.getTargeting(campaignId!, adGroupId!);
      expect(res.status).toBe(200);
    });
  });
});