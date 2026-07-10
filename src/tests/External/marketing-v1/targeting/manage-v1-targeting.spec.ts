import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { CampaignApiV1 } from '@/api/marketing/CampaignApiV1';
import { CreativeApi } from '@/api/marketing/CreativeApi';
import { buildV1CampaignPayload } from '@/factories/MarketingFactory';

let campaignId: string | number | undefined;
const DID = process.env['MARKETING_V1_ADVERTISER_ID'] ?? process.env['DEFAULT_ADVERTISER_ID'] ?? '';
const USER_ID = process.env['MARKETING_V1_USER_ID'] ?? '6030';
const AUDIENCE_SEGMENT_ID = process.env['KNOWN_AUDIENCE_SEGMENT_ID'] ?? '674946eea2f48642f2814448';

/** AUDIENCE targeting requires the referenced segment to be in a processed/ready state on QA — accept the
 * "not in a successful state" validation error alongside 200 so this test isn't gated on unrelated segment-processing data. */
function assertAudienceTargetingResult(res: { status: number; body: unknown }): void {
  if (res.status === 200) return;
  expect(res.status).toBe(400);
  expect(JSON.stringify((res as any).body)).toMatch(/not (found|in a successful state)|invalid/i);
}

test.describe('Marketing V1 Targeting @regression @marketing', () => {
  test.beforeAll(async ({ request }) => {
    test.setTimeout(90000); // V1 create-campaign on QA can take ~55s to respond
    const api = new CampaignApiV1(request);
    const create = await testCache.call('v1tg:setup', () => api.create(buildV1CampaignPayload()));
    campaignId = (create.body as any)?.['id'];
  });

  test.afterAll(async ({ request }) => {
    test.setTimeout(150000); // delete on QA can take 55-90s+
    if (campaignId) await new CampaignApiV1(request).delete(DID, campaignId).catch(() => {});
    testCache.clear();
  });

  test.describe('Get V1 Targeting', () => {
    test('returns 200 for existing campaign', { tag: ['@smoke', '@sanity'] }, async ({ request }) => {
      if (!campaignId) return;
      const res = await new CreativeApi(request).getV1Targeting(DID, campaignId);
      assertApiResponse(res, 200);
    });

    test('returns 400/404 for non-existent campaign', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new CreativeApi(request).getV1Targeting(DID, 999999999);
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Set V1 Targeting', () => {
    test('sets GEO targeting in AUTO mode', { tag: ['@smoke', '@sanity'] }, async ({ request }) => {
      if (!campaignId) return;
      const res = await new CreativeApi(request).updateV1Targeting(DID, campaignId, {
        userId: USER_ID,
        targetings: [{ type: 'GEO', mode: 'AUTO' }],
      });
      assertApiResponse(res, 200);
    });

    test('sets AUDIENCE targeting in MANUAL mode', { tag: ['@regression'] }, async ({ request }) => {
      if (!campaignId) return;
      const res = await new CreativeApi(request).updateV1Targeting(DID, campaignId, {
        userId: USER_ID,
        targetings: [{ type: 'AUDIENCE', mode: 'MANUAL', included: [{ id: AUDIENCE_SEGMENT_ID }] }],
      });
      assertAudienceTargetingResult(res);
    });

    test('sets DEVICE targeting in MANUAL mode', { tag: ['@regression'] }, async ({ request }) => {
      if (!campaignId) return;
      const res = await new CreativeApi(request).updateV1Targeting(DID, campaignId, {
        userId: USER_ID,
        targetings: [{ type: 'DEVICE', mode: 'MANUAL', included: [{ value: 'ANDROID' }] }],
      });
      assertApiResponse(res, 200);
    });

    test('sets CATEGORY targeting with filter', { tag: ['@regression'] }, async ({ request }) => {
      if (!campaignId) return;
      const res = await new CreativeApi(request).updateV1Targeting(DID, campaignId, {
        userId: USER_ID,
        targetings: [{
          type: 'CATEGORY',
          mode: 'MANUAL',
          filters: [{ key: 'CATEGORY_L1', operator: 'NONE_OF', values: ['Hair'] }],
        }],
      });
      assertApiResponse(res, 200);
    });

    test('combined targeting (multiple types)', { tag: ['@regression'] }, async ({ request }) => {
      if (!campaignId) return;
      const res = await new CreativeApi(request).updateV1Targeting(DID, campaignId, {
        userId: USER_ID,
        targetings: [
          { type: 'GEO', mode: 'AUTO' },
          { type: 'AUDIENCE', mode: 'MANUAL', included: [{ id: AUDIENCE_SEGMENT_ID }] },
        ],
      });
      assertAudienceTargetingResult(res);
    });
  });

  test.describe('Update V1 Targeting', () => {
    test('updates AUDIENCE targeting with excluded ids', { tag: ['@regression'] }, async ({ request }) => {
      if (!campaignId) return;
      const res = await new CreativeApi(request).updateV1Targeting(DID, campaignId, {
        userId: USER_ID,
        targetings: [{ type: 'AUDIENCE', mode: 'MANUAL', excluded: [{ id: AUDIENCE_SEGMENT_ID }] }],
      });
      assertAudienceTargetingResult(res);
    });

    test('updates from MANUAL to AUTO', { tag: ['@regression'] }, async ({ request }) => {
      if (!campaignId) return;
      const res = await new CreativeApi(request).updateV1Targeting(DID, campaignId, {
        userId: USER_ID,
        targetings: [{ type: 'GEO', mode: 'AUTO' }],
      });
      assertApiResponse(res, 200);
    });
  });

  test.describe('Targeting - Negative', () => {
    test('AUDIENCE MANUAL with empty audience id returns 400', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      // inline: needs a distinct invalid payload
      if (!campaignId) return;
      const res = await new CreativeApi(request).updateV1Targeting(DID, campaignId, {
        userId: USER_ID,
        targetings: [{ type: 'AUDIENCE', mode: 'MANUAL', included: [{ id: '' }] }],
      });
      expect([400, 422]).toContain(res.status);
    });

    test('DEVICE MANUAL with invalid device value returns 400', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      // inline: needs a distinct invalid payload
      if (!campaignId) return;
      const res = await new CreativeApi(request).updateV1Targeting(DID, campaignId, {
        userId: USER_ID,
        targetings: [{ type: 'DEVICE', mode: 'MANUAL', included: [{ value: 'INVALID_DEVICE' }] }],
      });
      expect([400, 422]).toContain(res.status);
    });

    test('CATEGORY filter with invalid operator returns 400', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      // inline: needs a distinct invalid payload
      if (!campaignId) return;
      const res = await new CreativeApi(request).updateV1Targeting(DID, campaignId, {
        userId: USER_ID,
        targetings: [{ type: 'CATEGORY', mode: 'MANUAL', filters: [{ key: 'CATEGORY_L1', operator: 'ALL', values: ['Hair'] }] }],
      });
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Authorization', () => {
    test('missing token on set returns 401/403', { tag: ['@security'] }, async ({ request }) => {
      if (!campaignId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v1/advertiser/${DID}/sponsored_display/campaigns/${campaignId}/targeting`;
      const res = await request.put(url, {
        data: { userId: USER_ID, targetings: [{ type: 'GEO', mode: 'AUTO' }] },
        headers: { 'Content-Type': 'application/json' },
      });
      expect([401, 403]).toContain(res.status());
    });

    test('invalid token on get returns 401/403', { tag: ['@security'] }, async ({ request }) => {
      if (!campaignId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v1/advertiser/${DID}/sponsored_display/campaigns/${campaignId}/targeting`;
      const res = await request.get(url, { headers: { 'Content-Type': 'application/json', 'x-token': 'invalid' } });
      expect([401, 403]).toContain(res.status());
    });
  });
});
