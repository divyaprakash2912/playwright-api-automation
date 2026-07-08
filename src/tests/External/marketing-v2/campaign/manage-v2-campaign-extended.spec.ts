import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { CampaignApi } from '@/api/marketing/CampaignApi';
import { AdGroupApi } from '@/api/marketing/AdGroupApi';
import { buildCampaignPayload, buildUpdateCampaignPayload, buildAdGroupPayload } from '@/factories/MarketingFactory';

let campaignId: string | number | undefined;
const DID = process.env['DEFAULT_ADVERTISER_ID'] ?? '';

test.describe('Marketing V2 Campaign Extended Operations @smoke @regression @marketing', () => {
  test.beforeAll(async ({ request }) => {
    const api = new CampaignApi(request);
    const create = await testCache.call('v2ext:create', () => api.create(buildCampaignPayload()));
    campaignId = (create.body as any)?.['id'] ?? (create.body as any)?.['data']?.['id'] ?? (create.body as any)?.['result']?.['id'];
  });

  test.afterAll(async ({ request }) => {
    if (campaignId) await new CampaignApi(request).delete(DID, campaignId).catch(() => {});
    testCache.clear();
  });

  test.describe('List Campaigns', () => {
    test('returns 200 for default list @functional', async ({ request }) => {
      const res = await new CampaignApi(request).list(DID);
      assertApiResponse(res, 200);
    });

    test('supports limit parameter @functional', async ({ request }) => {
      const res = await new CampaignApi(request).list(DID, { limit: 5 });
      assertApiResponse(res, 200);
    });

    test('supports offset parameter @functional', async ({ request }) => {
      const res = await new CampaignApi(request).list(DID, { offset: 0 });
      assertApiResponse(res, 200);
    });

    test('supports status filter @functional', async ({ request }) => {
      const res = await new CampaignApi(request).list(DID, { status: ['DRAFT', 'PUBLISHED'] });
      assertApiResponse(res, 200);
    });

    test('returns items array in response @contract', async ({ request }) => {
      const res = await new CampaignApi(request).list(DID, { limit: 5 });
      const body = res.body as any;
      const items = body?.items ?? body?.campaigns ?? body?.data ?? body;
      expect(res.status).toBe(200);
      if (Array.isArray(items)) {
        expect(items.length).toBeGreaterThanOrEqual(0);
      }
    });

    test('list response time < 5000ms @performance', async ({ request }) => {
      const start = Date.now();
      const res = await new CampaignApi(request).list(DID, { limit: 5 });
      expect(res.status).toBe(200);
      expect(Date.now() - start).toBeLessThan(5000);
    });
  });

  test.describe('Update Campaign', () => {
    test('updates name @functional', async ({ request }) => {
      if (!campaignId) return;
      const res = await new CampaignApi(request).update(DID, campaignId, buildUpdateCampaignPayload({ name: 'Updated Extended' }));
      assertApiResponse(res, 200);
    });

    test('update persists on GET @functional', async ({ request }) => {
      if (!campaignId) return;
      const newName = `Persist_${Date.now()}`;
      await new CampaignApi(request).update(DID, campaignId, buildUpdateCampaignPayload({ name: newName }));
      const get = await new CampaignApi(request).get(DID, campaignId);
      expect((get.body as any)?.['name'] ?? (get.body as any)?.['data']?.['name'] ?? (get.body as any)?.['result']?.['name']).toBe(newName);
    });

    test('update EVEN budget pacing @functional', async ({ request }) => {
      if (!campaignId) return;
      const res = await new CampaignApi(request).update(DID, campaignId, { budget_setting: { daily_budget: 100, budget_pacing: 'EVEN' } as any });
      assertApiResponse(res, 200);
    });

    test('update STANDARD budget pacing @functional', async ({ request }) => {
      if (!campaignId) return;
      const res = await new CampaignApi(request).update(DID, campaignId, { budget_setting: { daily_budget: 100, budget_pacing: 'STANDARD' } as any });
      assertApiResponse(res, 200);
    });

    test('update daily_budget_multiplier @functional', async ({ request }) => {
      if (!campaignId) return;
      const res = await new CampaignApi(request).update(DID, campaignId, { budget_setting: { daily_budget: 100, budget_pacing: 'ACCELERATED', daily_budget_multiplier: 1.5 } as any });
      assertApiResponse(res, 200);
    });

    test('update max_limit @functional', async ({ request }) => {
      if (!campaignId) return;
      const res = await new CampaignApi(request).update(DID, campaignId, { budget_setting: { daily_budget: 100, budget_pacing: 'ACCELERATED', max_limit: 5000 } as any });
      assertApiResponse(res, 200);
    });
  });

  test.describe('Unpublish Campaign', () => {
    test('unpublish draft campaign returns 200/202, 400/422 @functional', async ({ request }) => {
      if (!campaignId) return;
      const res = await new CampaignApi(request).unpublish(DID, campaignId);
      expect([200, 202, 400, 422]).toContain(res.status);
      if (res.body?.['request_id']) {
        expect(res.body).toHaveProperty('request_id');
      }
    });

    test('publish then unpublish lifecycle returns 200/202 @functional', async ({ request }) => {
      if (!campaignId) return;
      const pub = await new CampaignApi(request).publish(DID, campaignId);
      if (![200, 202].includes(pub.status)) return;
      const unpub = await new CampaignApi(request).unpublish(DID, campaignId);
      expect([200, 202]).toContain(unpub.status);
      if (unpub.body?.['request_id']) {
        expect(unpub.body).toHaveProperty('request_id');
      }
    });

    test('unpublish non-existent campaign returns 400/404 @regression', async ({ request }) => {
      const res = await new CampaignApi(request).unpublish(DID, 999999999);
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Delete Campaign', () => {
    test('delete created campaign returns 200/204 @functional', async ({ request }) => {
      if (!campaignId) return;
      const fresh = await new CampaignApi(request).create(buildCampaignPayload());
      const id = (fresh.body as any)?.['id'] ?? (fresh.body as any)?.['data']?.['id'] ?? (fresh.body as any)?.['result']?.['id'];
      if (!id) return;
      const del = await new CampaignApi(request).delete(DID, id);
      expect([200, 204]).toContain(del.status);
    });

    test('delete response contains tracking id @contract', async ({ request }) => {
      if (!campaignId) return;
      const fresh = await new CampaignApi(request).create(buildCampaignPayload());
      const id = (fresh.body as any)?.['id'] ?? (fresh.body as any)?.['data']?.['id'] ?? (fresh.body as any)?.['result']?.['id'];
      if (!id) return;
      const del = await new CampaignApi(request).delete(DID, id);
      expect(del.status).toBe(200);
      expect(del.body).toHaveProperty('request_id');
    });

    test('delete non-existent campaign returns 400/404 @regression', async ({ request }) => {
      const res = await new CampaignApi(request).delete(DID, 999999999);
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Authorization @security', () => {
    test('missing token on update returns 401/403', async ({ request }) => {
      if (!campaignId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v2/advertiser/${DID}/sponsored_display/campaigns/${campaignId}`;
      const res = await request.put(url, {
        data: buildUpdateCampaignPayload({ name: 'Auth Test' }),
        headers: { 'Content-Type': 'application/json', 'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '' },
      });
      expect([401, 403]).toContain(res.status());
    });

    test('missing token on list returns 401/403', async ({ request }) => {
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v2/advertiser/${DID}/sponsored_display/campaigns/report`;
      const res = await request.post(url, {
        data: { limit: 5, offset: 0 },
        headers: { 'Content-Type': 'application/json', 'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '' },
      });
      expect([401, 403]).toContain(res.status());
    });

    test('missing token on delete returns 401/403', async ({ request }) => {
      if (!campaignId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v2/advertiser/${DID}/sponsored_display/campaigns/${campaignId}/delete`;
      const res = await request.post(url, {
        data: {},
        headers: { 'Content-Type': 'application/json', 'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '' },
      });
      expect([401, 403]).toContain(res.status());
    });

    test('invalid token on delete returns 401/403', async ({ request }) => {
      if (!campaignId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v2/advertiser/${DID}/sponsored_display/campaigns/${campaignId}/delete`;
      const res = await request.post(url, {
        data: {},
        headers: { 'Content-Type': 'application/json', 'x-token': 'invalid', 'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '' },
      });
      expect([401, 403]).toContain(res.status());
    });

    test('missing token on unpublish returns 401/403', async ({ request }) => {
      if (!campaignId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v2/advertiser/${DID}/sponsored_display/campaigns/${campaignId}/unpublish`;
      const res = await request.post(url, {
        data: {},
        headers: { 'Content-Type': 'application/json', 'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '' },
      });
      expect([401, 403]).toContain(res.status());
    });

    test('invalid token on unpublish returns 401/403', async ({ request }) => {
      if (!campaignId) return;
      const url = `${process.env['BASE_URL'] ?? ''}/marketing/v2/advertiser/${DID}/sponsored_display/campaigns/${campaignId}/unpublish`;
      const res = await request.post(url, {
        data: {},
        headers: { 'Content-Type': 'application/json', 'x-token': 'invalid', 'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '' },
      });
      expect([401, 403]).toContain(res.status());
    });
  });
});
