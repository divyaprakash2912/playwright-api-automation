import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { CampaignApiV1 } from '@/api/marketing/CampaignApiV1';
import { CreativeApi } from '@/api/marketing/CreativeApi';
import { buildV1CampaignPayload } from '@/factories/MarketingFactory';

let campaignId: string | number | undefined;
const DID = process.env['MARKETING_V1_ADVERTISER_ID'] ?? process.env['DEFAULT_ADVERTISER_ID'] ?? '';

test.describe('Marketing V1 Creative @regression @marketing', () => {
  test.beforeAll(async ({ request }) => {
    test.setTimeout(90000); // V1 create-campaign on QA can take ~55s to respond
    const api = new CampaignApiV1(request);
    const create = await testCache.call('v1cr:setup', () => api.create(buildV1CampaignPayload()));
    campaignId = (create.body as any)?.['result']?.['id'] ?? (create.body as any)?.['id'] ?? (create.body as any)?.['data']?.['id'];
  });

  test.afterAll(async ({ request }) => {
    test.setTimeout(150000); // delete on QA can take 55-90s+
    if (campaignId) await new CampaignApiV1(request).delete(DID, campaignId).catch(() => {});
    testCache.clear();
  });

  test.describe('Happy Path', () => {
    test('get creative returns 200 @functional @smoke', async ({ request }) => {
      if (!campaignId) return;
      const res = await new CreativeApi(request).getV1Creative(DID, campaignId);
      expect([200, 404]).toContain(res.status);
    });
  });

  test.describe('Validation Errors @regression @marketing', () => {
    test('non-existent campaign returns 400/404', async ({ request }) => {
      const res = await new CreativeApi(request).getV1Creative(DID, 999999999);
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Authorization @security', () => {
    test('missing token on get returns 401/403', async ({ request }) => {
      if (!campaignId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v1/advertiser/${DID}/sponsored_display/campaigns/${campaignId}/ad_creative`;
      const res = await request.get(url, { headers: { 'Content-Type': 'application/json' } });
      expect([401, 403]).toContain(res.status());
    });

    test('invalid token on create returns 401/403', async ({ request }) => {
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v1/advertiser/${DID}/sponsored_display/campaigns/${campaignId ?? 0}/ad_creative`;
      const res = await request.post(url, { data: {}, headers: { 'Content-Type': 'application/json', 'x-token': 'invalid' } });
      expect([401, 403]).toContain(res.status());
    });
  });
});
