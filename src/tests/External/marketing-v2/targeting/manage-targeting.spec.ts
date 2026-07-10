import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { CampaignApi } from '@/api/marketing/CampaignApi';
import { AdGroupApi } from '@/api/marketing/AdGroupApi';
import { CreativeApi } from '@/api/marketing/CreativeApi';
import { buildCampaignPayload, buildAdGroupPayload } from '@/factories/MarketingFactory';

let campaignId: string | number | undefined;
let adgroupId: string | number | undefined;
const DID = process.env['DEFAULT_ADVERTISER_ID'] ?? '';

test.describe('Marketing V2 Targeting @regression @marketing', () => {
  test.beforeAll(async ({ request }) => {
    const campaignApi = new CampaignApi(request);
    const create = await testCache.call('v2tg:campaign', () => campaignApi.create(buildCampaignPayload()));
    campaignId = (create.body as any)?.['id'] ?? (create.body as any)?.['data']?.['id'] ?? (create.body as any)?.['result']?.['id'];
    if (!campaignId) return;

    const adGroupApi = new AdGroupApi(request);
    const adgroup = await testCache.call('v2tg:adgroup', () => adGroupApi.create(DID, campaignId!, buildAdGroupPayload()));
    adgroupId = (adgroup.body as any)?.['id'] ?? (adgroup.body as any)?.['data']?.['id'] ?? (adgroup.body as any)?.['result']?.['id'];
  });

  test.afterAll(async ({ request }) => {
    if (campaignId) await new CampaignApi(request).delete(DID, campaignId).catch(() => {});
    testCache.clear();
  });

  test.describe('Get Targeting', () => {
    test('returns 200 for existing adgroup', { tag: ['@smoke', '@sanity', '@contract'] }, async ({ request }) => {
      if (!campaignId || !adgroupId) return;
      const res = await new CreativeApi(request).getTargeting(DID, campaignId, adgroupId);
      assertApiResponse(res, 200);
    });

    test('returns 400/404 for non-existent adgroup', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      if (!campaignId) return;
      const res = await new CreativeApi(request).getTargeting(DID, campaignId, 999999999);
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Set Targeting by Type', () => {
    test('sets GEO targeting in AUTO mode', { tag: ['@smoke', '@sanity', '@contract'] }, async ({ request }) => {
      if (!campaignId || !adgroupId) return;
      const res = await new CreativeApi(request).setTargeting(DID, campaignId, adgroupId, {
        targetings: [{ type: 'GEO', mode: 'AUTO' }],
      });
      assertApiResponse(res, 200);
    });

    test('sets DEVICE targeting in MANUAL mode', { tag: ['@contract'] }, async ({ request }) => {
      if (!campaignId || !adgroupId) return;
      const res = await new CreativeApi(request).setTargeting(DID, campaignId, adgroupId, {
        targetings: [{ type: 'DEVICE', mode: 'MANUAL', included: [{ value: 'ANDROID' }] }],
      });
      assertApiResponse(res, 200);
    });

    test('sets category targeting', { tag: ['@contract'] }, async ({ request }) => {
      if (!campaignId || !adgroupId) return;
      const res = await new CreativeApi(request).setTargeting(DID, campaignId, adgroupId, {
        targetings: [{ type: 'CATEGORY', mode: 'MANUAL', filters: [{ key: 'CATEGORY_L1', operator: 'NONE_OF', values: ['Hair'] }] }],
      });
      assertApiResponse(res, 200);
    });

    test('sets KEYWORD targeting (query)', { tag: ['@contract'] }, async ({ request }) => {
      if (!campaignId || !adgroupId) return;
      const res = await new CreativeApi(request).setTargeting(DID, campaignId, adgroupId, {
        targetings: [{ type: 'KEYWORD', mode: 'MANUAL', keywords: [{ text: 'running shoes', matchType: 'PHRASE', isNegative: false }] }],
      });
      assertApiResponse(res, 200);
    });

    test('sets combined targeting (GEO + DEVICE)', { tag: ['@contract'] }, async ({ request }) => {
      if (!campaignId || !adgroupId) return;
      const res = await new CreativeApi(request).setTargeting(DID, campaignId, adgroupId, {
        targetings: [
          { type: 'GEO', mode: 'AUTO' },
          { type: 'DEVICE', mode: 'MANUAL', included: [{ value: 'ANDROID' }] },
        ],
      });
      assertApiResponse(res, 200);
    });

    test('sets empty targeting list (reset)', { tag: ['@contract'] }, async ({ request }) => {
      if (!campaignId || !adgroupId) return;
      const res = await new CreativeApi(request).setTargeting(DID, campaignId, adgroupId, {
        targetings: [],
      });
      assertApiResponse(res, 200);
    });
  });

  test.describe('Update Targeting', () => {
    test('updates from GEO to DEVICE targeting', { tag: ['@smoke', '@sanity', '@contract'] }, async ({ request }) => {
      if (!campaignId || !adgroupId) return;
      const res = await new CreativeApi(request).updateTargeting(DID, campaignId, adgroupId, {
        targetings: [{ type: 'DEVICE', mode: 'MANUAL', included: [{ value: 'IOS' }] }],
      });
      assertApiResponse(res, 200);
    });
  });

  test.describe('Set Targeting by Type (Extended)', () => {
    test('multi-attribute combined targeting', { tag: ['@contract'] }, async ({ request }) => {
      if (!campaignId || !adgroupId) return;
      const res = await new CreativeApi(request).setTargeting(DID, campaignId, adgroupId, {
        targetings: [
          { type: 'DEVICE', mode: 'MANUAL', included: [{ value: 'ANDROID' }] },
          { type: 'CATEGORY', mode: 'MANUAL', filters: [{ key: 'CATEGORY_L1', operator: 'NONE_OF', values: ['Hair'] }] },
          { type: 'KEYWORD', mode: 'MANUAL', keywords: [{ text: 'test product', matchType: 'PHRASE', isNegative: false }] },
        ],
      });
      assertApiResponse(res, 200);
    });

    test('long keyword text value', { tag: ['@contract'] }, async ({ request }) => {
      if (!campaignId || !adgroupId) return;
      const longText = 'shoe'.repeat(50);
      const res = await new CreativeApi(request).setTargeting(DID, campaignId, adgroupId, {
        targetings: [{ type: 'KEYWORD', mode: 'MANUAL', keywords: [{ text: longText, matchType: 'PHRASE', isNegative: false }] }],
      });
      assertApiResponse(res, 200);
    });

    test('keyword with special characters', { tag: ['@contract'] }, async ({ request }) => {
      if (!campaignId || !adgroupId) return;
      const res = await new CreativeApi(request).setTargeting(DID, campaignId, adgroupId, {
        targetings: [{ type: 'KEYWORD', mode: 'MANUAL', keywords: [{ text: 'running-shoes & sneakers', matchType: 'PHRASE', isNegative: false }] }],
      });
      assertApiResponse(res, 200);
    });
  });

  test.describe('Validation Errors @regression @marketing', () => {
    test('rejects invalid targeting type', { tag: ['@contract'] }, async ({ request }) => {
      // inline: needs a distinct invalid payload
      if (!campaignId || !adgroupId) return;
      const res = await new CreativeApi(request).setTargeting(DID, campaignId, adgroupId, {
        targetings: [{ type: 'INVALID_TYPE', mode: 'AUTO' }],
      });
      expect([400, 422]).toContain(res.status);
    });

    test('rejects DEVICE targeting with empty included list', { tag: ['@contract'] }, async ({ request }) => {
      // inline: needs a distinct invalid payload
      if (!campaignId || !adgroupId) return;
      const res = await new CreativeApi(request).setTargeting(DID, campaignId, adgroupId, {
        targetings: [{ type: 'DEVICE', mode: 'MANUAL', included: [] }],
      });
      expect([400, 422]).toContain(res.status);
    });

    test('rejects non-existent adgroup ID', { tag: ['@contract'] }, async ({ request }) => {
      if (!campaignId) return;
      const res = await new CreativeApi(request).setTargeting(DID, campaignId, 999999999, {
        targetings: [{ type: 'GEO', mode: 'AUTO' }],
      });
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Authorization @security', () => {
    test('missing token on set returns 401/403', { tag: ['@security'] }, async ({ request }) => {
      if (!campaignId || !adgroupId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v2/advertiser/${DID}/sponsored_display/campaigns/${campaignId}/targeting/adgroups/${adgroupId}`;
      const res = await request.post(url, {
        data: { targetings: [{ type: 'GEO', mode: 'AUTO' }] },
        headers: { 'Content-Type': 'application/json', 'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '' },
      });
      expect([401, 403]).toContain(res.status());
    });

    test('invalid token on get returns 401/403', { tag: ['@security'] }, async ({ request }) => {
      if (!campaignId || !adgroupId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v2/advertiser/${DID}/sponsored_display/campaigns/${campaignId}/targeting/adgroups/${adgroupId}`;
      const res = await request.get(url, {
        headers: { 'Content-Type': 'application/json', 'x-token': 'invalid', 'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '' },
      });
      expect([401, 403]).toContain(res.status());
    });
  });
});
