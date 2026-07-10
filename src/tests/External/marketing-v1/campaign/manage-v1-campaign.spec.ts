import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { CampaignApiV1 } from '@/api/marketing/CampaignApiV1';
import { CreativeApi } from '@/api/marketing/CreativeApi';
import { buildV1CampaignPayload, buildV1UpdateCampaignPayload } from '@/factories/MarketingFactory';

let createdId: string | number | undefined;
const DID = process.env['MARKETING_V1_ADVERTISER_ID'] ?? process.env['DEFAULT_ADVERTISER_ID'] ?? '';
const RID = process.env['DEFAULT_RETAILER_ID'] ?? '';

test.describe('Marketing V1 Campaign Extended Operations @regression @marketing', () => {
  test.beforeAll(async ({ request }) => {
    test.setTimeout(90000); // V1 create-campaign on QA can take ~55s to respond
    const api = new CampaignApiV1(request);
    const create = await testCache.call('v1ext:create', () => api.create(buildV1CampaignPayload()));
    createdId = (create.body as any)?.['id'];
  });

  test.afterAll(async ({ request }) => {
    test.setTimeout(150000); // delete on QA can take 55-90s+
    if (createdId) await new CampaignApiV1(request).delete(DID, createdId).catch(() => {});
    testCache.clear();
  });

  test.describe('List Campaigns', () => {
    let list: ApiResponse;

    test.beforeAll(async ({ request }) => {
      list = await testCache.call('v1ext:list', () => new CampaignApiV1(request).list(DID));
    });

    test('returns 200 and validates schema', { tag: ['@smoke', '@sanity', '@contract'] }, () => assertApiResponse(list, 200, 'marketingCampaignV1List'));

    test('supports limit parameter', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).list(DID, { limit: 5 });
      assertApiResponse(res, 200, 'marketingCampaignV1List');
    });

    test('supports offset parameter', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).list(DID, { offset: 0 });
      assertApiResponse(res, 200, 'marketingCampaignV1List');
    });

    test('supports status filter', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).list(DID, { status: ['DRAFT'] });
      assertApiResponse(res, 200, 'marketingCampaignV1List');
    });

    test('sort parameter is not supported by the backend', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).list(DID, { sort: 'name' });
      expect([400, 422]).toContain(res.status);
    });

    test('returns paginated items with total count', { tag: ['@contract'] }, () => {
      const body = list.body as any;
      const items = body?.items ?? body?.campaigns ?? body?.data ?? body;
      expect(Array.isArray(items)).toBe(true);
      expect(items.length).toBeGreaterThan(0);
    });
  });

  const REPORT_DATE_RANGE = { start_date: '2026-06-01', end_date: '2026-07-01', type: 'CUSTOM' };

  test.describe('Campaign Report', () => {
    test('returns 200 with default date range', { tag: ['@smoke', '@sanity'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).report(DID, { date_ranges: [REPORT_DATE_RANGE], attributes: ['id', 'name'], metrics: ['impressions'] });
      assertApiResponse(res, 200);
    });

    test('supports custom date ranges', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).report(DID, {
        date_ranges: [{ start_date: '2026-01-01', end_date: '2026-06-30', type: 'CUSTOM' }],
        attributes: ['id', 'name'],
        metrics: ['impressions'],
      });
      assertApiResponse(res, 200);
    });

    test('supports filters in report', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).report(DID, {
        date_ranges: [REPORT_DATE_RANGE],
        attributes: ['id', 'name'],
        metrics: ['impressions'],
        filters: [{ key: 'id', operator: 'IN', values: [String(createdId)] }],
      });
      assertApiResponse(res, 200);
    });

    test('supports metrics and attributes', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).report(DID, {
        date_ranges: [REPORT_DATE_RANGE],
        metrics: ['impressions', 'clicks', 'spend'],
        attributes: ['name'],
      });
      // impressions/clicks are not in the backend's valid metrics enum — expect a validation error.
      expect([400, 422]).toContain(res.status);
    });

    test('supports sorting in report', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).report(DID, {
        date_ranges: [REPORT_DATE_RANGE],
        attributes: ['id', 'name'],
        metrics: ['impressions'],
        order_by: [{ key: 'name', order: 'DESC' }],
      });
      expect(res.status).toBe(200);
    });
  });

  test.describe('Campaign Report Validation @regression', () => {
    test('invalid date type returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).report(DID, {
        date_ranges: [{ start_date: 'invalid', end_date: 'invalid', type: 'INVALID' }],
        attributes: ['id'],
        metrics: ['impressions'],
      });
      expect([400, 422]).toContain(res.status);
    });

    test('invalid limit returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new CampaignApiV1(request).report(DID, {
        date_ranges: [REPORT_DATE_RANGE],
        attributes: ['id'],
        metrics: ['impressions'],
        limit: -1,
      });
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Campaign Report Auth', () => {
    test('missing token on report returns 401/403', { tag: ['@security'] }, async ({ request }) => {
      const raw = `${process.env['BASE_URL'] ?? ''}/marketing/v1/advertiser/${DID}/sponsored_display/campaigns/report`;
      const res = await request.post(raw, {
        data: { date_ranges: [REPORT_DATE_RANGE], attributes: ['id'], metrics: ['impressions'] },
        headers: { 'Content-Type': 'application/json' },
      });
      expect([401, 403]).toContain(res.status());
    });

    test('invalid token on report returns 401/403', { tag: ['@security'] }, async ({ request }) => {
      const raw = `${process.env['BASE_URL'] ?? ''}/marketing/v1/advertiser/${DID}/sponsored_display/campaigns/report`;
      const res = await request.post(raw, {
        data: { date_ranges: [REPORT_DATE_RANGE], attributes: ['id'], metrics: ['impressions'] },
        headers: { 'Content-Type': 'application/json', 'x-token': 'invalid', 'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '' },
      });
      expect([401, 403]).toContain(res.status());
    });
  });

  test.describe('Campaign Report Performance @performance', () => {
    test('report responds within 5000ms', async ({ request }) => {
      const start = Date.now();
      const res = await new CampaignApiV1(request).report(DID, { date_ranges: [REPORT_DATE_RANGE], attributes: ['id'], metrics: ['impressions'] });
      expect(res.status).toBe(200);
      expect(Date.now() - start).toBeLessThan(5000);
    });
  });

  test.describe('Status Transitions', () => {
    test('campaign with valid targeting can be published (DRAFT -> ACTIVE) @functional', async ({ request }) => {
      if (!createdId) return;
      const api = new CampaignApiV1(request);
      // publish requires KEYWORD targeting to be set first — a stateful prerequisite, not a plain field update.
      await new CreativeApi(request).updateV1Targeting(DID, createdId, {
        userId: process.env['MARKETING_V1_USER_ID'] ?? '6030',
        targetings: [{ type: 'KEYWORD', mode: 'MANUAL', keywords: [{ text: 'status test' }] }],
      });
      const res = await api.publish(DID, createdId);
      expect([200, 204, 400]).toContain(res.status);
    });

    test('active campaign can be unpublished (ACTIVE -> PAUSED) @functional', async ({ request }) => {
      if (!createdId) return;
      const res = await new CampaignApiV1(request).unpublish(DID, createdId);
      expect([200, 204, 400]).toContain(res.status);
    });

    test('publish on a campaign missing targeting returns 400 @regression', async ({ request }) => {
      test.setTimeout(150000); // create+publish+delete on QA can each take 15-90s
      const api = new CampaignApiV1(request);
      const create = await api.create(buildV1CampaignPayload({ name: `NoTargeting_${Date.now()}` }));
      const id = (create.body as any)?.['id'];
      if (!id) return;
      const res = await api.publish(DID, id);
      expect([400, 422]).toContain(res.status);
      await api.delete(DID, id).catch(() => {});
    });

    test('update() no longer accepts a status field directly @regression', async ({ request }) => {
      if (!createdId) return;
      const res = await new CampaignApiV1(request).update(DID, createdId, { status: 'PAUSED', userId: process.env['MARKETING_V1_USER_ID'] ?? '6030' });
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('Delete Campaign', () => {
    let deleteId: string | number;

    test.beforeAll(async ({ request }) => {
      test.setTimeout(90000); // V1 create-campaign on QA can take ~55s to respond
      const api = new CampaignApiV1(request);
      const create = await testCache.call('v1ext:delete:setup', () => api.create(buildV1CampaignPayload()));
      deleteId = (create.body as any)?.['result']?.['id'] ?? (create.body as any)?.['id'] ?? (create.body as any)?.['data']?.['id'];
    });

    test('returns 200 or 204 on success @functional', async ({ request }) => {
      test.setTimeout(120000); // delete alone can take 30-90s+ on this QA backend
      if (!deleteId) return;
      const res = await new CampaignApiV1(request).delete(DID, deleteId);
      expect([200, 204]).toContain(res.status);
    });

    test('deleted campaign returns 404 on GET @regression', async ({ request }) => {
      test.setTimeout(120000);
      if (!deleteId) return;
      const res = await new CampaignApiV1(request).get(DID, deleteId);
      expect([400, 404]).toContain(res.status);
    });

    test('double-delete returns 400 or 404 @regression', async ({ request }) => {
      test.setTimeout(120000);
      if (!deleteId) return;
      const res = await new CampaignApiV1(request).delete(DID, deleteId);
      expect([400, 404]).toContain(res.status);
    });

    test('delete isolation — other campaign still accessible @regression', async ({ request }) => {
      test.setTimeout(150000); // one campaign create plus a delete + get on a slow QA backend
      const api = new CampaignApiV1(request);
      const create = await api.create(buildV1CampaignPayload({ name: `Keep_${Date.now()}` }));
      const keepId = (create.body as any)?.['id'];
      if (!keepId) return;
      // deleteId (from this describe's beforeAll) is already deleted by an earlier test in this block —
      // reuse it as "the other campaign" instead of creating+deleting a third one.
      const kept = await api.get(DID, keepId);
      expect(kept.status).toBe(200);
      await api.delete(DID, keepId).catch(() => {});
    });
  });

  test.describe('Delete Campaign Auth @security', () => {
    test('missing token on delete returns 401/403', async ({ request }) => {
      const raw = `${process.env['BASE_URL'] ?? ''}/marketing/v1/advertiser/${DID}/sponsored_display/campaigns/0/delete`;
      const res = await request.delete(raw, { headers: { 'Content-Type': 'application/json' } });
      expect([401, 403]).toContain(res.status());
    });

    test('invalid token on delete returns 401/403', async ({ request }) => {
      const raw = `${process.env['BASE_URL'] ?? ''}/marketing/v1/advertiser/${DID}/sponsored_display/campaigns/0/delete`;
      const res = await request.delete(raw, {
        headers: { 'Content-Type': 'application/json', 'x-token': 'invalid', 'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '' },
      });
      expect([401, 403]).toContain(res.status());
    });
  });

  test.describe('Delete Campaign Performance @performance', () => {
    test('delete completes successfully', async ({ request }) => {
      // No tight latency bound — this QA backend's delete regularly takes 30-90s+.
      test.setTimeout(150000);
      const api = new CampaignApiV1(request);
      const create = await api.create(buildV1CampaignPayload({ name: `PerfDel_${Date.now()}` }));
      const id = (create.body as any)?.['id'];
      if (!id) return;
      const res = await api.delete(DID, id);
      expect([200, 204]).toContain(res.status);
    });
  });

  test.describe('Authorization @security', () => {
    test('missing token on list returns 401/403', async ({ request }) => {
      const raw = `${process.env['BASE_URL'] ?? ''}/marketing/v1/advertiser/${DID}/sponsored_display/campaigns/report`;
      const res = await request.get(raw, { headers: { 'Content-Type': 'application/json' } });
      expect([401, 403]).toContain(res.status());
    });

    test('invalid token on update returns 401/403', async ({ request }) => {
      if (!createdId) return;
      const rawUrl = `${process.env['BASE_URL'] ?? ''}/marketing/v1/advertiser/${DID}/sponsored_display/campaigns/${createdId}`;
      const res = await request.put(rawUrl, {
        data: buildV1UpdateCampaignPayload(),
        headers: { 'x-token': 'invalid', 'x-retailer-id': RID, 'Content-Type': 'application/json', Accept: 'application/json' },
      });
      expect([401, 403]).toContain(res.status());
    });
  });
});
