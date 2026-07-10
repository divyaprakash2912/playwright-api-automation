import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { AdGroupApi } from '@/api/marketing/AdGroupApi';
import { CampaignApi } from '@/api/marketing/CampaignApi';
import { CreativeApi } from '@/api/marketing/CreativeApi';
import { buildCampaignPayload, buildAdGroupPayload, buildCreativePayload } from '@/factories/MarketingFactory';

let campaignId: string | number | undefined;
let adGroupId: string | number | undefined;
let creativeId: string | number | undefined;
const DID = process.env['DEFAULT_ADVERTISER_ID'] ?? '';

test.describe('Marketing V2 Creative @regression @marketing', () => {
  test.beforeAll(async ({ request }) => {
    const campaignApi = new CampaignApi(request);
    const adGroupApi = new AdGroupApi(request);
    const creativeApi = new CreativeApi(request);

    const cRes = await testCache.call('v2cr:campaign', () => campaignApi.create(buildCampaignPayload()));
    campaignId = (cRes.body as any)?.['id'] ?? (cRes.body as any)?.['data']?.['id'] ?? (cRes.body as any)?.['result']?.['id'];
    if (!campaignId) throw new Error('Campaign ID missing');

    const aRes = await testCache.call('v2cr:adgroup', () => adGroupApi.create(DID, campaignId!, buildAdGroupPayload()));
    adGroupId = (aRes.body as any)?.['id'] ?? (aRes.body as any)?.['data']?.['id'] ?? (aRes.body as any)?.['result']?.['id'];
    if (!adGroupId) throw new Error('AdGroup ID missing');
  });

  test.afterAll(async ({ request }) => {
    if (adGroupId && campaignId) await new AdGroupApi(request).delete(DID, campaignId, adGroupId).catch(() => {});
    if (campaignId) await new CampaignApi(request).delete(DID, campaignId).catch(() => {});
    testCache.clear();
  });

  test.describe('Create Creative', () => {
    test('returns 200 and validates schema @functional @smoke @sanity', async ({ request }) => {
      if (!campaignId || !adGroupId) return;
      const res = await new CreativeApi(request).create(DID, campaignId, adGroupId, buildCreativePayload({ ad_group_id: String(adGroupId) }));
      assertApiResponse(res, 200, 'creativeResponse');
      creativeId = (res.body as any)?.['id'] ?? (res.body as any)?.['data']?.['id'] ?? (res.body as any)?.['result']?.['id'];
    });

    test('get creative returns 200 @functional', async ({ request }) => {
      if (!campaignId || !adGroupId || !creativeId) return;
      const res = await new CreativeApi(request).get(DID, campaignId, adGroupId, creativeId);
      assertApiResponse(res, 200);
    });

    test('update creative returns 200 @functional', async ({ request }) => {
      if (!campaignId || !adGroupId || !creativeId) return;
      const res = await new CreativeApi(request).update(DID, campaignId, adGroupId, creativeId, { name: 'Updated Creative' });
      assertApiResponse(res, 200);
    });

    test('get creative response contains required fields @contract', async ({ request }) => {
      if (!campaignId || !adGroupId || !creativeId) return;
      const res = await new CreativeApi(request).get(DID, campaignId, adGroupId, creativeId);
      const body = res.body as any;
      expect(body).toHaveProperty('id');
      expect(body).toHaveProperty('name');
    });
  });

  test.describe('Update Creative Status @functional', () => {
    test('update status to UNDER_REVIEW returns 200', { tag: ['@smoke'] }, async ({ request }) => {
      if (!campaignId || !adGroupId || !creativeId) return;
      const res = await new CreativeApi(request).update(DID, campaignId, adGroupId, creativeId, { creative_details: [{ status: 'UNDER_REVIEW' }] });
      assertApiResponse(res, 200);
    });

    test('update creative_details elements returns 200', async ({ request }) => {
      if (!campaignId || !adGroupId || !creativeId) return;
      const res = await new CreativeApi(request).update(DID, campaignId, adGroupId, creativeId, {
        creative_details: [{ ad_name: 'Updated Ad Name', elements: { offer: 'Updated Offer' } }],
      });
      assertApiResponse(res, 200);
    });
  });

  test.describe('Validation Errors @regression @marketing', () => {
    test('rejects empty name', async ({ request }) => {
      if (!campaignId || !adGroupId) return;
      const res = await new CreativeApi(request).create(DID, campaignId, adGroupId, buildCreativePayload({ ad_group_id: String(adGroupId), name: '' }));
      expect([400, 422]).toContain(res.status);
    });

    test('rejects missing creative_template_id', async ({ request }) => {
      if (!campaignId || !adGroupId) return;
      const p = buildCreativePayload({ ad_group_id: String(adGroupId) }) as any;
      delete p.creative_template_id;
      const res = await new CreativeApi(request).create(DID, campaignId, adGroupId, p);
      expect([400, 422]).toContain(res.status);
    });

    test('rejects missing ad_inventories', async ({ request }) => {
      if (!campaignId || !adGroupId) return;
      const p = buildCreativePayload({ ad_group_id: String(adGroupId) }) as any;
      delete p.ad_inventories;
      const res = await new CreativeApi(request).create(DID, campaignId, adGroupId, p);
      expect([400, 422]).toContain(res.status);
    });

    test('rejects missing creative_details', async ({ request }) => {
      if (!campaignId || !adGroupId) return;
      const p = buildCreativePayload({ ad_group_id: String(adGroupId) }) as any;
      delete p.creative_details;
      const res = await new CreativeApi(request).create(DID, campaignId, adGroupId, p);
      expect([400, 422]).toContain(res.status);
    });

    test('rejects non-existent campaign', async ({ request }) => {
      const res = await new CreativeApi(request).create(DID, 999999999, 999, buildCreativePayload());
      expect([400, 404]).toContain(res.status);
    });

    test('get non-existent creative returns 400/404', async ({ request }) => {
      if (!campaignId || !adGroupId) return;
      const res = await new CreativeApi(request).get(DID, campaignId, adGroupId, 999999999);
      expect([400, 404]).toContain(res.status);
    });

    test('valid campaign + invalid adgroup returns 400/404', async ({ request }) => {
      if (!campaignId) return;
      const res = await new CreativeApi(request).create(DID, campaignId, 999999999, buildCreativePayload());
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Authorization @security', () => {
    test('missing token on create returns 401/403', async ({ request }) => {
      if (!campaignId || !adGroupId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v2/advertiser/${DID}/sponsored_display/campaigns/${campaignId}/adgroups/${adGroupId}/ad_creative`;
      const res = await request.post(url, {
        data: buildCreativePayload({ ad_group_id: String(adGroupId) }),
        headers: { 'Content-Type': 'application/json' },
      });
      expect([401, 403]).toContain(res.status());
    });

    test('invalid token on get returns 401/403', async ({ request }) => {
      if (!campaignId || !adGroupId || !creativeId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v2/advertiser/${DID}/sponsored_display/campaigns/${campaignId}/adgroups/${adGroupId}/ad_creative/${creativeId}`;
      const res = await request.get(url, {
        headers: { 'Content-Type': 'application/json', 'x-token': 'invalid' },
      });
      expect([401, 403]).toContain(res.status());
    });

    test('missing token on update returns 401/403', async ({ request }) => {
      if (!campaignId || !adGroupId || !creativeId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v2/advertiser/${DID}/sponsored_display/campaigns/${campaignId}/adgroups/${adGroupId}/ad_creative/${creativeId}`;
      const res = await request.put(url, {
        data: { name: 'Unauthorized Update' },
        headers: { 'Content-Type': 'application/json' },
      });
      expect([401, 403]).toContain(res.status());
    });

    test('invalid token on update returns 401/403', async ({ request }) => {
      if (!campaignId || !adGroupId || !creativeId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v2/advertiser/${DID}/sponsored_display/campaigns/${campaignId}/adgroups/${adGroupId}/ad_creative/${creativeId}`;
      const res = await request.put(url, {
        data: { name: 'Unauthorized Update' },
        headers: { 'Content-Type': 'application/json', 'x-token': 'invalid' },
      });
      expect([401, 403]).toContain(res.status());
    });
  });
});
