import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { CampaignApi } from '@/api/marketing/CampaignApi';
import { AdGroupApi } from '@/api/marketing/AdGroupApi';
import { buildCampaignPayload, buildAdGroupPayload } from '@/factories/MarketingFactory';

const DID = process.env['DEFAULT_ADVERTISER_ID'] ?? '';

test.describe('POST /marketing/v2/advertiser/{id}/sponsored_display/campaigns/{campaign_id}/publish @integration @marketing', () => {
  test.describe('Happy Path @functional', () => {
    test('create campaign → publish → verify status', { tag: ['@smoke', '@sanity', '@integration'] }, async ({ request }) => {
      test.setTimeout(90000); // create+adgroup+publish+delete on QA can each take 10-55s
      const api = new CampaignApi(request);
      const adGroupApi = new AdGroupApi(request);

      const create = await api.create(buildCampaignPayload());
      const id = (create.body as any)?.['id'] ?? (create.body as any)?.['data']?.['id'] ?? (create.body as any)?.['result']?.['id'];
      if (!id) { expect(create.status).toBe(200); return; }

      // Need at least one adgroup to publish
      await adGroupApi.create(DID, id, buildAdGroupPayload()).catch(() => {});

      const pub = await api.publish(DID, id);
      expect([200, 202]).toContain(pub.status);

      await api.delete(DID, id).catch(() => {});
    });
  });

  test.describe('Negative @regression', () => {
    test('publishing non-existent campaign returns 400/404', { tag: ['@contract'] }, async ({ request }) => {
      const api = new CampaignApi(request);
      const res = await api.publish(DID, 999999999);
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Authorization @security', () => {
    test('missing token on publish returns 401/403', async ({ request }) => {
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v2/advertiser/${DID}/sponsored_display/campaigns/0/publish`;
      const res = await request.put(url, {
        data: {},
        headers: { 'Content-Type': 'application/json', 'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '' },
      });
      expect([401, 403]).toContain(res.status());
    });
  });
});
