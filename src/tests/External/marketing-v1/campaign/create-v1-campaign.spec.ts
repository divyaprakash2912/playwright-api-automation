import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { CampaignApiV1 } from '@/api/marketing/CampaignApiV1';
import { buildV1CampaignPayload, buildV1UpdateCampaignPayload } from '@/factories/MarketingFactory';

const cache: { create?: ApiResponse; get?: ApiResponse; update?: ApiResponse; campaignId?: string | number } = {};
const DID = process.env['MARKETING_V1_ADVERTISER_ID'] ?? process.env['DEFAULT_ADVERTISER_ID'] ?? '';
const RID = process.env['DEFAULT_RETAILER_ID'] ?? '';
const uid = () => `TC_Auto_${Date.now()}`;

test.describe('Marketing V1 Campaign @regression @marketing', () => {
  test.beforeAll(async ({ request }) => {
    test.setTimeout(90000); // V1 create-campaign on QA can take ~55s to respond
    const api = new CampaignApiV1(request);
    cache.create = await testCache.call('v1:create', () => api.create(buildV1CampaignPayload({ name: uid() })));
    cache.campaignId = (cache.create!.body as any)?.['result']?.['id'] ?? (cache.create!.body as any)?.['id'] ?? (cache.create!.body as any)?.['data']?.['id'];
    if (!cache.campaignId) throw new Error('Campaign ID missing');

    const [g, u] = await Promise.all([
      testCache.call('v1:get', () => api.get(DID, cache.campaignId!)),
      testCache.call('v1:update', () => api.update(DID, cache.campaignId!, buildV1UpdateCampaignPayload({ name: `${uid()}_updated` }))),
    ]);
    cache.get = g;
    cache.update = u;
  });

  test.afterAll(async ({ request }) => {
    test.setTimeout(150000); // delete on QA can take 55-90s+
    if (cache.campaignId) await new CampaignApiV1(request).delete(DID, cache.campaignId).catch(() => {});
    testCache.clear();
  });

  test.describe('Create Campaign', () => {
    test('returns 200 and validates schema', { tag: ['@smoke', '@sanity', '@contract'] }, () => assertApiResponse(cache.create!, 200, 'marketingCampaignV1'));

    test('AVERAGE_DAILY_BUDGET with STANDARD pacing', { tag: ['@regression'] }, async ({ request }) => {
      test.setTimeout(90000); // create+delete on QA can each take 15-55s
      const res = await new CampaignApiV1(request).create(buildV1CampaignPayload({ name: uid(), budget_setting: { daily_budget: 100, budget_type: 'AVERAGE_DAILY_BUDGET', currency: 'INR', budget_pacing: 'STANDARD' } }));
      assertApiResponse(res, 200, 'marketingCampaignV1');
      const id = (res.body as any)?.['result']?.['id'] ?? (res.body as any)?.['id'] ?? (res.body as any)?.['data']?.['id'];
      if (id) await new CampaignApiV1(request).delete(DID, id).catch(() => {});
    });

    test('AVERAGE_DAILY_BUDGET with EVEN pacing', { tag: ['@regression'] }, async ({ request }) => {
      test.setTimeout(90000); // create+delete on QA can each take 15-55s
      const res = await new CampaignApiV1(request).create(buildV1CampaignPayload({ name: uid(), budget_setting: { daily_budget: 100, budget_type: 'AVERAGE_DAILY_BUDGET', currency: 'INR', budget_pacing: 'EVEN' } }));
      assertApiResponse(res, 200, 'marketingCampaignV1');
      const id = (res.body as any)?.['result']?.['id'] ?? (res.body as any)?.['id'] ?? (res.body as any)?.['data']?.['id'];
      if (id) await new CampaignApiV1(request).delete(DID, id).catch(() => {});
    });

    test('daily_budget_multiplier 1.5', { tag: ['@regression'] }, async ({ request }) => {
      test.setTimeout(90000); // create+delete on QA can each take 15-55s
      const res = await new CampaignApiV1(request).create(buildV1CampaignPayload({ name: uid(), budget_setting: { daily_budget: 100, budget_type: 'AVERAGE_DAILY_BUDGET', currency: 'INR', budget_pacing: 'ACCELERATED', daily_budget_multiplier: 1.5 } }));
      assertApiResponse(res, 200, 'marketingCampaignV1');
      const id = (res.body as any)?.['result']?.['id'] ?? (res.body as any)?.['id'] ?? (res.body as any)?.['data']?.['id'];
      if (id) await new CampaignApiV1(request).delete(DID, id).catch(() => {});
    });

    test('LIFETIME_BUDGET with BACKLOAD pacing', { tag: ['@regression'] }, async ({ request }) => {
      test.setTimeout(90000); // create+delete on QA can each take 15-55s
      // daily_budget is not allowed for LIFETIME_BUDGET campaigns — only max_limit applies.
      const res = await new CampaignApiV1(request).create(buildV1CampaignPayload({ name: uid(), budget_setting: { budget_type: 'LIFETIME_BUDGET', max_limit: 15000, currency: 'INR', budget_pacing: 'BACKLOAD' } }));
      assertApiResponse(res, 200, 'marketingCampaignV1');
      const id = (res.body as any)?.['result']?.['id'] ?? (res.body as any)?.['id'] ?? (res.body as any)?.['data']?.['id'];
      if (id) await new CampaignApiV1(request).delete(DID, id).catch(() => {});
    });

    test('supports multi-inventory with different bid_values', { tag: ['@regression'] }, async ({ request }) => {
      test.setTimeout(90000); // create+delete on QA can each take 15-55s
      const inventoryId2 = Number(process.env['MARKETING_V1_INVENTORY_ID_2'] ?? '55053');
      const res = await new CampaignApiV1(request).create(buildV1CampaignPayload({ name: uid(), ad_inventories: [{ id: 55036, bid_value: 20 }, { id: inventoryId2, bid_value: 25 }] }));
      assertApiResponse(res, 200, 'marketingCampaignV1');
      const id = (res.body as any)?.['id'];
      if (id) await new CampaignApiV1(request).delete(DID, id).catch(() => {});
    });

    test('supports frequency capping enabled', { tag: ['@regression'] }, async ({ request }) => {
      test.setTimeout(90000); // create+delete on QA can each take 15-55s
      const res = await new CampaignApiV1(request).create(buildV1CampaignPayload({ name: uid(), frequency_capping: { is_enabled: true, rules: [{ interval: { unit: 'DAYS', value: 1 }, impressions: 5 }] } }));
      assertApiResponse(res, 200, 'marketingCampaignV1');
      const id = (res.body as any)?.['id'];
      if (id) await new CampaignApiV1(request).delete(DID, id).catch(() => {});
    });
  });

  test.describe('Get Campaign', () => {
    test('returns 200 and validates schema', { tag: ['@smoke', '@sanity', '@contract'] }, () => assertApiResponse(cache.get!, 200, 'marketingCampaignV1'));
    test('returns same campaign_id', { tag: ['@contract'] }, () => expect((cache.get!.body as any)?.['result']?.['id'] ?? (cache.get!.body as any)?.['id'] ?? (cache.get!.body as any)?.['data']?.['id']).toBe(cache.campaignId));

    test('returns 404 for non-existent campaign', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).get(DID, 999999999);
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Update Campaign', () => {
    test('returns 200', { tag: ['@smoke', '@sanity'] }, () => assertApiResponse(cache.update!, 200));
    test('update name persists', { tag: ['@integration'] }, async ({ request }) => {
      const newName = `${uid()}_persist`;
      await new CampaignApiV1(request).update(DID, cache.campaignId!, { name: newName, userId: process.env['MARKETING_V1_USER_ID'] ?? '6030' });
      const get = await new CampaignApiV1(request).get(DID, cache.campaignId!);
      expect((get.body as any)?.['name'] ?? (get.body as any)?.['data']?.['name']).toBe(newName);
    });

    test('updates budget settings', { tag: ['@regression'] }, async ({ request }) => {
      // budget_type is immutable on update — only fields like daily_budget/max_limit/budget_pacing may change.
      const res = await new CampaignApiV1(request).update(DID, cache.campaignId!, { budget_setting: { daily_budget: 300 }, userId: process.env['MARKETING_V1_USER_ID'] ?? '6030' });
      expect(res.status).toBe(200);
    });
  });

  test.describe('Validation Errors @regression @marketing', () => {
    test('missing name returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const p = buildV1CampaignPayload() as any;
      delete p.name;
      const res = await new CampaignApiV1(request).create(p);
      expect(res.status).toBe(400);
    });

    test('invalid budget_type returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).create(buildV1CampaignPayload({ name: uid(), budget_setting: { budget_type: 'INVALID_TYPE', daily_budget: 100, currency: 'INR', budget_pacing: 'ACCELERATED' } }));
      expect([400, 422]).toContain(res.status);
    });

    test('empty name returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).create(buildV1CampaignPayload({ name: '' }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Authorization', () => {
    test('missing token returns 401/403', { tag: ['@security'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).create(buildV1CampaignPayload({ name: uid() }), DID, { 'x-token': '', 'x-retailer-id': RID, 'Content-Type': 'application/json', Accept: 'application/json' });
      assertAuthError(res);
    });
    test('invalid token returns 401/403', { tag: ['@security'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).create(buildV1CampaignPayload({ name: uid() }), DID, { 'x-token': 'invalid', 'x-retailer-id': RID, 'Content-Type': 'application/json', Accept: 'application/json' });
      assertAuthError(res);
    });
  });
});
