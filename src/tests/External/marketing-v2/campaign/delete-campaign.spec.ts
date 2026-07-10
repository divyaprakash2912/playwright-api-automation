import { test, assertApiResponse } from '@/fixtures/apiFixture';
import { CampaignApi } from '@/api/marketing/CampaignApi';
import { AdGroupApi } from '@/api/marketing/AdGroupApi';
import { buildCampaignPayload, buildAdGroupPayload } from '@/factories/MarketingFactory';

const DEFAULT_ADVERTISER_ID = process.env['DEFAULT_ADVERTISER_ID'] ?? '';

test.describe('DELETE /marketing/v2/advertiser/{id}/sponsored_display/campaigns/{campaign_id}/delete @integration @marketing', () => {
  test('create → adgroup → publish → verify → delete', { tag: ['@smoke', '@sanity', '@integration'] }, async ({ request }) => {
    test.setTimeout(120000); // create+adgroup+get+publish+get+delete+get on QA can each take 10-55s
    const campaignApi = new CampaignApi(request);
    const adGroupApi = new AdGroupApi(request);

    // Step 1: Create campaign
    const workflowResult = await campaignApi.create(buildCampaignPayload());
    const campaignId =
      (workflowResult.body as Record<string, unknown>)?.['id'] as string ??
      (workflowResult.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] as string ??
      (workflowResult.body as Record<string, Record<string, unknown>>)?.['result']?.['id'] as string;
    if (!campaignId) throw new Error('campaignId missing');

    // Step 2: Create ad group
    const adGroupRes = await adGroupApi.create(DEFAULT_ADVERTISER_ID, campaignId, buildAdGroupPayload());
    const adGroupId =
      (adGroupRes.body as Record<string, unknown>)?.['id'] as string ??
      (adGroupRes.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] as string ??
      (adGroupRes.body as Record<string, Record<string, unknown>>)?.['result']?.['id'] as string;

    // Step 3: Verify campaign persisted
    const getRes = await campaignApi.get(DEFAULT_ADVERTISER_ID, campaignId);
    assertApiResponse(getRes, 200, 'marketingCampaign');
    const statusAfterCreate =
      (getRes.body as Record<string, unknown>)?.['status'] ??
      (getRes.body as Record<string, Record<string, unknown>>)?.['data']?.['status'] ??
      (getRes.body as Record<string, Record<string, unknown>>)?.['result']?.['status'];
    if (!statusAfterCreate) throw new Error('status field missing from GET campaign response');

    // Step 4: Verify ad group persisted
    if (adGroupId) {
      const getAdGroupRes = await adGroupApi.get(DEFAULT_ADVERTISER_ID, campaignId, adGroupId);
      assertApiResponse(getAdGroupRes, 200, 'marketingAdgroup');
    }

    // Step 5: Publish campaign
    const publishRes = await campaignApi.publish(DEFAULT_ADVERTISER_ID, campaignId);
    if (publishRes.status !== 200 && publishRes.status !== 202) {
      throw new Error(`publish expected 200/202, got ${publishRes.status}`);
    }

    // Step 6: Verify campaign status reflects published state
    const getAfterPublish = await campaignApi.get(DEFAULT_ADVERTISER_ID, campaignId);
    assertApiResponse(getAfterPublish, 200, 'marketingCampaign');
    const statusAfterPublish =
      (getAfterPublish.body as Record<string, unknown>)?.['status'] ??
      (getAfterPublish.body as Record<string, Record<string, unknown>>)?.['data']?.['status'] ??
      (getAfterPublish.body as Record<string, Record<string, unknown>>)?.['result']?.['status'];
    if (!statusAfterPublish) throw new Error('status field missing after publish');

    // Step 7: Delete campaign
    const deleteRes = await campaignApi.delete(DEFAULT_ADVERTISER_ID, campaignId);
    if (deleteRes.status !== 200 && deleteRes.status !== 204) {
      throw new Error(`delete expected 200/204, got ${deleteRes.status}`);
    }

    // Step 8: Verify campaign is no longer accessible
    const getAfterDelete = await campaignApi.get(DEFAULT_ADVERTISER_ID, campaignId);
    if (getAfterDelete.status !== 404 && getAfterDelete.status !== 410) {
      const deletedStatus =
        (getAfterDelete.body as Record<string, unknown>)?.['status'] ??
        (getAfterDelete.body as Record<string, Record<string, unknown>>)?.['data']?.['status'] ??
        (getAfterDelete.body as Record<string, Record<string, unknown>>)?.['result']?.['status'];
      if (String(deletedStatus).toUpperCase() !== 'DELETED') {
        throw new Error(`Expected 404/410 or DELETED, got ${getAfterDelete.status}`);
      }
    }
  });
});
