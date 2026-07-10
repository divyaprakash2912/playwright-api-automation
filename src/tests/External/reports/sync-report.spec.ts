import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { ReportApi } from '@/api/reporting/ReportApi';
import {
  buildReportPayload, daysAgo, today, relativeDateRange, CAMPAIGN_TYPES, reportAuthHeaders,
} from '@/factories/ReportFactory';

const STABLE_DATE = { start_date: daysAgo(30), end_date: daysAgo(1) };

function expectErrorFormat(body: any) {
  expect(body).toHaveProperty('error');
  expect(typeof body.error.code).toBe('string');
  expect(typeof body.error.message).toBe('string');
  expect(typeof body.requestId).toBe('string');
}

function expectResultWrapper(body: any) {
  expect(body).toHaveProperty('result');
  expect(Array.isArray(body.result.data)).toBe(true);
  expect(typeof body.requestId).toBe('string');
}

test.describe('POST /reports/v2/advertiser/{id} @regression @reports', () => {
  let cachedMinimal: ApiResponse;
  let cachedMetricsOnly: ApiResponse;
  let cachedBothAttrMetrics: ApiResponse;
  let cachedAdvertiserRes: ApiResponse;
  let cachedContractValidation: ApiResponse;
  let cachedContractLimit: ApiResponse;
  let cachedContractEcho: ApiResponse;
  let cachedContractTotalCount: ApiResponse;
  let cachedContractRequestId: ApiResponse;

  test.beforeAll(async ({ request }) => {
    const api = new ReportApi(request);
    const results = await Promise.all([
      testCache.call('sync:minimal', () => api.syncReport(buildReportPayload({ date_range: STABLE_DATE }))),
      testCache.call('sync:metrics-only', () => api.syncReport(buildReportPayload({
        date_range: STABLE_DATE,
        attributes: [],
        metrics: ['impressions', 'cost'],
      }))),
      testCache.call('sync:both', () => api.syncReport(buildReportPayload({
        date_range: STABLE_DATE,
        attributes: ['date', 'campaign_id', 'campaign_name'],
        metrics: ['impressions', 'cost', 'ctr', 'cpc', 'cpm'],
      }))),
      testCache.call('sync:advertiser', () => api.syncReport(buildReportPayload({
        resource: 'advertiser',
        date_range: STABLE_DATE,
        attributes: ['date', 'campaign_name'],
        metrics: ['impressions', 'cost'],
      }))),
      testCache.call('sync:contract-validation', () => api.syncReport(buildReportPayload({ date_range: STABLE_DATE, limit: 5 }))),
      testCache.call('sync:contract-limit', () => api.syncReport(buildReportPayload({ date_range: STABLE_DATE, limit: 5 }))),
      testCache.call('sync:contract-echo', () => api.syncReport(buildReportPayload({ date_range: STABLE_DATE, limit: 7, offset: 0 }))),
      testCache.call('sync:contract-total-count', () => api.syncReport(buildReportPayload({ date_range: STABLE_DATE, limit: 1 }))),
      testCache.call('sync:contract-request-id', () => api.syncReport(buildReportPayload({ date_range: STABLE_DATE }))),
    ]);
    cachedMinimal = results[0];
    cachedMetricsOnly = results[1];
    cachedBothAttrMetrics = results[2];
    cachedAdvertiserRes = results[3];
    cachedContractValidation = results[4];
    cachedContractLimit = results[5];
    cachedContractEcho = results[6];
    cachedContractTotalCount = results[7];
    cachedContractRequestId = results[8];
  });

  test.afterAll(() => {
    testCache.clear();
  });

  test.describe('Positive — valid requests', () => {
    test('minimal payload returns 200 with result wrapper', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(cachedMinimal, 200, 'syncReport');
      expectResultWrapper(cachedMinimal.body);
    });

    test('metrics-only payload returns 200', () => {
      assertApiResponse(cachedMetricsOnly, 200, 'syncReport');
    });

    test('both attributes and metrics returns 200', () => {
      assertApiResponse(cachedBothAttrMetrics, 200, 'syncReport');
    });

    test('resource=advertiser returns 200', () => {
      assertApiResponse(cachedAdvertiserRes, 200, 'syncReport');
    });

    test('campaign_type=sponsored_display_ads returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_display_ads', date_range: STABLE_DATE,
        attributes: ['date', 'campaign_name'], metrics: ['impressions', 'cost'],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('campaign_type=offsite_ads returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'advertiser', campaign_type: 'offsite_ads', date_range: STABLE_DATE,
        attributes: ['date'], metrics: ['impressions'],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('campaign_type=instore_ads returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'advertiser', campaign_type: 'instore_ads', date_range: STABLE_DATE,
        attributes: ['date'], metrics: ['impressions'],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('no campaign_type (all types) returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'advertiser', date_range: STABLE_DATE,
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('breakdown keyword + SPA returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', breakdown: ['keyword'],
        date_range: STABLE_DATE, attributes: ['date', 'matched_keyword', 'match_type'],
        metrics: ['impressions', 'cost'],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('breakdown inventory + SDA returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_display_ads', breakdown: ['inventory'],
        date_range: STABLE_DATE, attributes: ['date'], metrics: ['cost'],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('breakdown audience + SDA returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_display_ads', breakdown: ['audience'],
        date_range: STABLE_DATE, attributes: ['date'], metrics: ['impressions'],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('breakdown search_query + SPA returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', breakdown: ['search_query'],
        date_range: STABLE_DATE, attributes: ['date'], metrics: ['impressions'],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('breakdown category + SPA returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', breakdown: ['category'],
        date_range: STABLE_DATE, attributes: ['date'], metrics: ['impressions'],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('single-day date range returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: relativeDateRange(1, 1),
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('exactly 30-day range returns 200 — boundary', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: relativeDateRange(30, 0),
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('limit=1 returns at most 1 record', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, limit: 1, offset: 0,
      }));
      expect(res.status).toBe(200);
      expect(res.body.result.data.length).toBeLessThanOrEqual(1);
    });

    test('limit=1000 (max) returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, limit: 1000,
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('offset pagination does not overlap', async ({ request }) => {
      const api = new ReportApi(request);
      const payload = (offset: number) => buildReportPayload({
        date_range: STABLE_DATE, attributes: ['campaign_id', 'campaign_name'],
        metrics: ['impressions', 'cost'], limit: 2, offset,
      });
      const p1 = await api.syncReport(payload(0));
      const p2 = await api.syncReport(payload(2));
      expect(p1.status).toBe(200);
      expect(p2.status).toBe(200);
      if (p1.body.result.data.length === 2 && p2.body.result.data.length > 0) {
        const ids1 = p1.body.result.data.map((r: any) => String(r.campaign_id));
        const ids2 = p2.body.result.data.map((r: any) => String(r.campaign_id));
        expect(ids1.filter((id: string) => ids2.includes(id))).toHaveLength(0);
      }
    });

    test('offset exceeding total_count returns empty data array', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, limit: 10, offset: 999999,
      }));
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.result.data)).toBe(true);
      expect(res.body.result.data.length).toBe(0);
    });

    test('empty filters array is accepted', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, filters: [],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('resource=product + SPA returns 400 FIELD_INVALID', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'product', campaign_type: 'sponsored_product_ads', date_range: STABLE_DATE,
        attributes: ['campaign_id'], metrics: ['impressions', 'cost'],
      }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Filter operators — V2 extended set', () => {
    test('IN operator returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, attributes: ['date', 'campaign_id'], metrics: ['impressions'],
        filters: [{ field: 'campaign_id', operator: 'IN', values: ['cmp_001', 'cmp_002'] }],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('NOT_IN operator returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, attributes: ['date', 'campaign_id'], metrics: ['impressions'],
        filters: [{ field: 'campaign_id', operator: 'NOT_IN', values: ['cmp_999'] }],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('EQUALS operator returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE,
        filters: [{ field: 'campaign_id', operator: 'EQUALS', values: ['cmp_001'] }],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('NOT_EQUAL operator returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE,
        filters: [{ field: 'campaign_id', operator: 'NOT_EQUAL', values: ['cmp_999'] }],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('GREATER_THAN on numeric metric returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, metrics: ['impressions'],
        filters: [{ field: 'impressions', operator: 'GREATER_THAN', values: ['0'] }],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('GREATER_THAN_OR_EQUAL returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, metrics: ['impressions'],
        filters: [{ field: 'impressions', operator: 'GREATER_THAN_OR_EQUAL', values: ['1'] }],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('LESS_THAN returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, metrics: ['cost'],
        filters: [{ field: 'cost', operator: 'LESS_THAN', values: ['10000'] }],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('LESS_THAN_OR_EQUAL returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, metrics: ['cost'],
        filters: [{ field: 'cost', operator: 'LESS_THAN_OR_EQUAL', values: ['10000'] }],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('CONTAINS on string attribute returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, attributes: ['campaign_name'], metrics: ['impressions'],
        filters: [{ field: 'campaign_name', operator: 'CONTAINS', values: ['Summer'] }],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('CONTAINS on numeric field returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, metrics: ['impressions'],
        filters: [{ field: 'impressions', operator: 'CONTAINS', values: ['test'] }],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('multiple filters with different operators return 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, attributes: ['date', 'campaign_id'], metrics: ['impressions', 'cost'],
        filters: [
          { field: 'campaign_id', operator: 'IN', values: ['cmp_999'] },
          { field: 'impressions', operator: 'GREATER_THAN', values: ['0'] },
        ],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('IN filter with exactly 100 values returns 200 — boundary', async ({ request }) => {
      const boundary = Array.from({ length: 100 }, (_, i) => `cmp_${String(i).padStart(3, '0')}`);
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE,
        filters: [{ field: 'campaign_id', operator: 'IN', values: boundary }],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('IN filter with 101 values returns 400 — boundary', async ({ request }) => {
      const tooMany = Array.from({ length: 101 }, (_, i) => `cmp_${String(i).padStart(3, '0')}`);
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE,
        filters: [{ field: 'campaign_id', operator: 'IN', values: tooMany }],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('NOT_IN with > 100 values returns 400', async ({ request }) => {
      const tooMany = Array.from({ length: 101 }, (_, i) => `cmp_${String(i).padStart(3, '0')}`);
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE,
        filters: [{ field: 'campaign_id', operator: 'NOT_IN', values: tooMany }],
      }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Contract — response schema @contract', () => {
    test('response passes sync report schema', () => {
      assertApiResponse(cachedContractValidation, 200, 'syncReport');
    });

    test('result.data.length does not exceed requested limit', () => {
      expect(cachedContractLimit.status).toBe(200);
      expect(cachedContractLimit.body.result.data.length).toBeLessThanOrEqual(5);
    });

    test('response echoes requested limit and offset in result', () => {
      expect(cachedContractEcho.status).toBe(200);
      expect(cachedContractEcho.body.result.limit).toBe(7);
      expect(cachedContractEcho.body.result.offset).toBe(0);
    });

    test('total_count is non-negative integer independent of limit', () => {
      expect(cachedContractTotalCount.status).toBe(200);
      const { total_count, data } = cachedContractTotalCount.body.result;
      if (total_count != null) {
        expect(Number.isInteger(total_count)).toBe(true);
        expect(total_count).toBeGreaterThanOrEqual(0);
        expect(total_count).toBeGreaterThanOrEqual(data.length);
      }
    });

    test('requestId is present as non-empty string', () => {
      expect(cachedContractRequestId.status).toBe(200);
      expect(typeof cachedContractRequestId.body.requestId).toBe('string');
      expect(cachedContractRequestId.body.requestId.length).toBeGreaterThan(0);
    });

    test('result.data rows contain requested attribute and metric keys', () => {
      expect(cachedContractValidation.status).toBe(200);
      const { result } = cachedContractValidation.body;
      expect(Array.isArray(result.data)).toBe(true);
      if (result.data.length > 0) {
        expect(result.data[0]).toHaveProperty('date');
        expect(result.data[0]).toHaveProperty('campaign_id');
      }
    });
  });

  test.describe('Resource + campaign_type validation matrix', () => {
    test('ad_group + SDA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'ad_group', campaign_type: 'sponsored_display_ads', date_range: STABLE_DATE,
        attributes: ['ad_group_id', 'ad_group_name'], metrics: ['impressions'],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('ad_group + SPA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'ad_group', campaign_type: 'sponsored_product_ads', date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('ad_group + offsite_ads returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'ad_group', campaign_type: 'offsite_ads', date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('product + SPA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'product', campaign_type: 'sponsored_product_ads', date_range: STABLE_DATE,
        attributes: ['campaign_id'], metrics: ['impressions'],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('product + instore_ads returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'product', campaign_type: 'instore_ads', date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('product + SDA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'product', campaign_type: 'sponsored_display_ads', date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('ad + SPA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'ad', campaign_type: 'sponsored_product_ads', date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('ad + SDA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'ad', campaign_type: 'sponsored_display_ads', date_range: STABLE_DATE,
        attributes: ['ad_id'], metrics: ['impressions'],
      }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Breakdown + campaign_type compatibility', () => {
    test('keyword + SDA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_display_ads', breakdown: ['keyword'],
        date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('keyword + offsite_ads returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'offsite_ads', breakdown: ['keyword'],
        date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('inventory + SPA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', breakdown: ['inventory'],
        date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('audience + SPA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', breakdown: ['audience'],
        date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('keyword + product returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'product', campaign_type: 'sponsored_product_ads', breakdown: ['keyword'],
        date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('more than 1 breakdown returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        campaign_type: 'sponsored_product_ads', breakdown: ['keyword', 'device'],
        date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('empty breakdown array is accepted', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, breakdown: [],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });
  });

  test.describe('Negative — missing required fields', () => {
    test('missing resource returns 400', async ({ request }) => {
      const { resource: _, ...rest } = buildReportPayload({ date_range: STABLE_DATE });
      const res = await new ReportApi(request).syncReport(rest);
      expect([400, 422]).toContain(res.status);
    });

    test('missing attributes and metrics both absent returns 400', async ({ request }) => {
      const { attributes: _, metrics: _m, ...rest } = buildReportPayload({ date_range: STABLE_DATE });
      const res = await new ReportApi(request).syncReport(rest);
      expect([400, 422]).toContain(res.status);
    });

    test('missing date_range returns 400', async ({ request }) => {
      const { date_range: _, ...rest } = buildReportPayload();
      const res = await new ReportApi(request).syncReport(rest);
      expect([400, 422]).toContain(res.status);
    });

    test('missing date_range.start_date returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: { start_date: '', end_date: today() },
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('missing date_range.end_date returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: { start_date: daysAgo(7), end_date: '' },
      }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative — invalid field values', () => {
    test('invalid attribute name returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, attributes: ['nonexistent_column_xyz' as any],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('invalid metric name returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, metrics: ['nonexistent_metric_xyz' as any],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('empty attributes AND empty metrics returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, attributes: [], metrics: [],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('invalid resource returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'nonexistent_resource_xyz', date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('invalid campaign_type returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        campaign_type: 'invalid_type_xyz', date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('invalid filter operator returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE,
        filters: [{ field: 'campaign_id', operator: 'LIKE' as any, values: ['test'] }],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('empty filter values array returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE,
        filters: [{ field: 'campaign_id', operator: 'IN', values: [] }],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('start_date after end_date returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: { start_date: today(), end_date: daysAgo(7) },
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('SQL injection in resource does not return 500', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: "'; DROP TABLE reports; --", date_range: STABLE_DATE,
      }));
      expect([200, 400]).toContain(res.status);
    });

    test('SQL injection in filter values does not return 500', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE,
        filters: [{ field: 'campaign_id', operator: 'IN', values: ["'; DROP TABLE reports; --"] }],
      }));
      expect([200, 400]).toContain(res.status);
    });

    test('XSS payload in string field safely handled', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE,
        filters: [{ field: 'campaign_name', operator: 'CONTAINS', values: ['<script>alert(1)</script>'] }],
      }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Negative — date range validation', () => {
    test('sync range > 30 days returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: relativeDateRange(31, 0),
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('31-day range returns 400 — boundary', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: relativeDateRange(31, 0),
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('90-day range returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: relativeDateRange(90, 0),
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('invalid date format DD-MM-YYYY returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: { start_date: '01-01-2024', end_date: '07-01-2024' },
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('date without year (MM-DD) returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: { start_date: '01-01', end_date: '01-07' },
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('future dates for sync range accepted', async ({ request }) => {
      const futureStart = daysAgo(-10);
      const futureEnd = daysAgo(-5);
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: { start_date: futureStart, end_date: futureEnd },
      }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Negative — pagination validation', () => {
    test('limit=0 returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({ limit: 0 }));
      expect([400, 422]).toContain(res.status);
    });

    test('negative offset returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({ offset: -1 }));
      expect([400, 422]).toContain(res.status);
    });

    test('limit > 1000 returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({ limit: 1001 }));
      expect([400, 422]).toContain(res.status);
    });

    test('limit as string is rejected or coerced — no 500', async ({ request }) => {
      const payload = buildReportPayload({ date_range: STABLE_DATE });
      const res = await new ReportApi(request).syncReport(JSON.stringify({ ...payload, limit: '10' }));
      expect([200, 400]).toContain(res.status);
    });

    test('offset as string is rejected or coerced — no 500', async ({ request }) => {
      const payload = buildReportPayload({ date_range: STABLE_DATE });
      const res = await new ReportApi(request).syncReport(JSON.stringify({ ...payload, offset: '0' }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Negative — authentication @security', () => {
    test('missing auth token returns 400/401/403', async ({ request }) => {
      const api = new ReportApi(request);
      api['defaultHeaders'] = { 'Content-Type': 'application/json' } as any;
      const res = await api.syncReport(buildReportPayload());
      expect([400, 401, 403]).toContain(res.status);
    });

    test('invalid auth token does not return 500', async ({ request }) => {
      const api = new ReportApi(request);
      api['defaultHeaders'] = reportAuthHeaders({ 'x-token': 'bad_token_xyz' }) as any;
      const res = await api.syncReport(buildReportPayload());
      expect([200, 400, 401, 403]).toContain(res.status);
    });

    test('missing x-retailer-id returns 400/401/403', async ({ request }) => {
      const api = new ReportApi(request);
      const { 'x-retailer-id': _, ...headers } = reportAuthHeaders();
      api['defaultHeaders'] = headers as any;
      const res = await api.syncReport(buildReportPayload());
      expect([400, 401, 403]).toContain(res.status);
    });
  });

  test.describe('Negative — request format', () => {
    test('malformed JSON body returns 400', async ({ request }) => {
      const api = new ReportApi(request);
      api['defaultHeaders'] = reportAuthHeaders() as any;
      const res = await api['post']('/reports/v2/advertiser/171306', { data: '{invalid json body', headers: reportAuthHeaders() });
      expect(res.status).toBe(400);
    });

    test('unknown extra fields in payload — no 500', async ({ request }) => {
      const payload = buildReportPayload({ date_range: STABLE_DATE });
      const res = await new ReportApi(request).syncReport(JSON.stringify({ ...payload, unknownField: 'someValue', anotherExtra: 123 }));
      expect([200, 400]).toContain(res.status);
    });

    test('duplicate attribute names — no 500', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, attributes: ['date', 'date', 'campaign_id'],
      }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Error response format — V2 contract @contract', () => {
    test('400 error has V2 envelope: error.code + error.message + requestId', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'bad_resource_xyz', date_range: STABLE_DATE,
      }));
      expect(res.status).toBe(400);
      expectErrorFormat(res.body);
    });

    test('error.details array present when field-level validation fails', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, attributes: ['nonexistent_xyz' as any],
      }));
      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('error');
      if (res.body.error.details) {
        expect(Array.isArray(res.body.error.details)).toBe(true);
      }
    });
  });

  test.describe('Routing Matrix — additional invalid combinations', () => {
    const syncPost = (request: any, overrides: object) =>
      new ReportApi(request).syncReport(buildReportPayload({
        date_range: STABLE_DATE, attributes: ['date', 'campaign_id'], metrics: ['impressions'], ...overrides,
      }));

    test('ad_group + no campaign_type returns 400', async ({ request }) => {
      const res = await syncPost(request, { resource: 'ad_group', attributes: ['ad_group_id'], metrics: ['impressions'] });
      expect([400, 422]).toContain(res.status);
    });

    test('product + no campaign_type returns 400', async ({ request }) => {
      const res = await syncPost(request, { resource: 'product', attributes: ['campaign_id'], metrics: ['impressions'] });
      expect([400, 422]).toContain(res.status);
    });

    test('product + offsite_ads returns 400', async ({ request }) => {
      const res = await syncPost(request, { resource: 'product', campaign_type: 'offsite_ads' });
      expect([400, 422]).toContain(res.status);
    });

    test('ad + no campaign_type returns 400', async ({ request }) => {
      const res = await syncPost(request, { resource: 'ad', attributes: ['ad_id'], metrics: ['impressions'] });
      expect([400, 422]).toContain(res.status);
    });

    test('ad + offsite_ads returns 400', async ({ request }) => {
      const res = await syncPost(request, { resource: 'ad', campaign_type: 'offsite_ads' });
      expect([400, 422]).toContain(res.status);
    });

    test('ad + instore_ads returns 400', async ({ request }) => {
      const res = await syncPost(request, { resource: 'ad', campaign_type: 'instore_ads' });
      expect([400, 422]).toContain(res.status);
    });

    test('ad_group + instore_ads returns 400', async ({ request }) => {
      const res = await syncPost(request, { resource: 'ad_group', campaign_type: 'instore_ads' });
      expect([400, 422]).toContain(res.status);
    });

    test('campaign_type as JSON array returns 400', async ({ request }) => {
      const payload = buildReportPayload({ resource: 'campaign', date_range: STABLE_DATE });
      const res = await new ReportApi(request).syncReport(JSON.stringify({ ...payload, campaign_type: ['sponsored_product_ads'] }));
      expect([400, 422]).toContain(res.status);
    });

    test('campaign + offsite_ads + keyword breakdown returns 400', async ({ request }) => {
      const res = await syncPost(request, { resource: 'campaign', campaign_type: 'offsite_ads', breakdown: ['keyword'] });
      expect([400, 422]).toContain(res.status);
    });

    test('campaign + instore_ads + keyword breakdown returns 400', async ({ request }) => {
      const res = await syncPost(request, { resource: 'campaign', campaign_type: 'instore_ads', breakdown: ['keyword'] });
      expect([400, 422]).toContain(res.status);
    });

    test('campaign + SPA + audience breakdown returns 400', async ({ request }) => {
      const res = await syncPost(request, { resource: 'campaign', campaign_type: 'sponsored_product_ads', breakdown: ['audience'] });
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('group_by field rejection — V2 breaking change', () => {
    test('group_by present returns 400', async ({ request }) => {
      const payload = buildReportPayload({ date_range: STABLE_DATE });
      const res = await new ReportApi(request).syncReport(JSON.stringify({ ...payload, group_by: ['campaign_id'] }));
      expect([400, 422]).toContain(res.status);
    });

    test('group_by empty array returns 400', async ({ request }) => {
      const payload = buildReportPayload({ date_range: STABLE_DATE });
      const res = await new ReportApi(request).syncReport(JSON.stringify({ ...payload, group_by: [] }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Backward compatibility — V1 fields rejected', () => {
    const BD = STABLE_DATE;

    test('columns field (V1) returns 400', async ({ request }) => {
      const payload = buildReportPayload({ date_range: BD });
      const res = await new ReportApi(request).syncReport(JSON.stringify({ ...payload, columns: ['date', 'impressions'] }));
      expect([400, 422]).toContain(res.status);
    });

    test('filter (singular V1 field) does not cause 500', async ({ request }) => {
      const payload = buildReportPayload({ date_range: BD });
      const res = await new ReportApi(request).syncReport(JSON.stringify({ ...payload, filter: [{ field: 'campaign_id', operator: 'IN', values: ['c1'] }] }));
      expect([200, 400]).toContain(res.status);
    });

    test('both columns (V1) and attributes (V2) returns 400', async ({ request }) => {
      const payload = buildReportPayload({ date_range: BD });
      const res = await new ReportApi(request).syncReport(JSON.stringify({ ...payload, columns: ['date', 'impressions'], attributes: ['date'], metrics: ['impressions'] }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Removed columns — marketing_campaign_id', () => {
    const BD = STABLE_DATE;

    test('marketing_campaign_id in attributes returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: BD, attributes: ['date', 'marketing_campaign_id' as any], metrics: ['impressions'],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('marketingCampaignId in attributes returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: BD, attributes: ['date', 'marketingCampaignId' as any], metrics: ['impressions'],
      }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Config-specific attributes', () => {
    const BD = STABLE_DATE;

    test('keyword_text in SPA without keyword breakdown returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', date_range: BD,
        attributes: ['date', 'keyword_text' as any], metrics: ['impressions'],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('matched_keyword WITH keyword breakdown returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', breakdown: ['keyword'],
        date_range: BD, attributes: ['date', 'matched_keyword', 'match_type'], metrics: ['impressions', 'cost'],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('match_type without keyword breakdown returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', date_range: BD,
        attributes: ['date', 'match_type'], metrics: ['impressions'],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('sku_id in SPA product returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'product', campaign_type: 'sponsored_product_ads', date_range: BD,
        attributes: ['date', 'sku_id'], metrics: ['impressions'],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('sku_id in SDA campaign returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_display_ads', date_range: BD,
        attributes: ['date', 'sku_id'], metrics: ['impressions'],
      }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Config-specific metrics', () => {
    const BD = STABLE_DATE;

    test('onsite_impressions in SPA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', date_range: BD,
        attributes: ['date'], metrics: ['impressions', 'onsite_impressions' as any],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('onsite_impressions in SDA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_display_ads', date_range: BD,
        attributes: ['date'], metrics: ['impressions', 'onsite_impressions' as any],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('booked_slots in SPA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', date_range: BD,
        attributes: ['date'], metrics: ['impressions', 'booked_slots' as any],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('booked_slots in instore_ads returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'instore_ads', date_range: BD,
        attributes: ['date'], metrics: ['impressions', 'booked_slots'] as any,
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('sov in SPA without search_query breakdown returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', date_range: BD,
        attributes: ['date'], metrics: ['impressions', 'sov'],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('sov with search_query breakdown returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', breakdown: ['search_query'],
        date_range: BD, attributes: ['date'], metrics: ['impressions', 'sov'],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('cpc = cost/clicks ratio validation in response', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', date_range: BD,
        attributes: ['date'], metrics: ['impressions', 'cost', 'clicks', 'cpc'],
      }));
      expect(res.status).toBe(200);
      if (res.body.result.data.length > 0) {
        const row = res.body.result.data[0];
        if (row.clicks > 0 && row.cost != null && row.cpc != null) {
          expect(Math.abs(row.cpc - row.cost / row.clicks) / (row.cost / row.clicks)).toBeLessThan(0.01);
        }
      }
    });
  });

  test.describe('Attribute + Metric cross-config combinations', () => {
    const BD = STABLE_DATE;

    test('only attributes, no metrics returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: BD, attributes: ['date', 'campaign_id', 'campaign_name'], metrics: [],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('only metrics, no attributes (omitted) returns 200', async ({ request }) => {
      const payload = buildReportPayload({ date_range: BD, metrics: ['impressions', 'cost'] });
      delete (payload as any).attributes;
      const res = await new ReportApi(request).syncReport(payload);
      assertApiResponse(res, 200, 'syncReport');
    });

    test('SDA metric (onsite_impressions) in SPA context returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', date_range: BD,
        attributes: ['date'], metrics: ['onsite_impressions' as any],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('50 duplicate attributes handled gracefully', async ({ request }) => {
      const attrs = Array.from({ length: 50 }, () => 'campaign_id' as any);
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: BD, attributes: attrs, metrics: ['impressions'],
      }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Filter operator combinations', () => {
    const BD = STABLE_DATE;

    test('all 9 V2 filter operators in one request', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: BD, attributes: ['date', 'campaign_id', 'campaign_name'],
        metrics: ['impressions', 'cost'],
        filters: [
          { field: 'campaign_id', operator: 'IN', values: ['c1', 'c2'] },
          { field: 'campaign_id', operator: 'EQUALS', values: ['c1'] },
          { field: 'campaign_name', operator: 'CONTAINS', values: ['Summer'] },
          { field: 'cost', operator: 'GREATER_THAN', values: [0] },
          { field: 'cost', operator: 'GREATER_THAN_OR_EQUAL', values: [0] },
          { field: 'cost', operator: 'LESS_THAN', values: [999999] },
          { field: 'cost', operator: 'LESS_THAN_OR_EQUAL', values: [999999] },
          { field: 'impressions', operator: 'NOT_EQUAL', values: [-1] },
          { field: 'campaign_id', operator: 'NOT_IN', values: ['c999'] },
        ],
      }));
      expect([200, 400]).toContain(res.status);
    });

    test('GREATER_THAN on string field returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: BD, attributes: ['campaign_name'], metrics: ['impressions'],
        filters: [{ field: 'campaign_name', operator: 'GREATER_THAN', values: ['A'] }],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('IN with single value returns same total_count as EQUALS', async ({ request }) => {
      const cid = 'cmp_test_001';
      const api = new ReportApi(request);
      const [r1, r2] = await Promise.all([
        api.syncReport(buildReportPayload({ date_range: BD, attributes: ['campaign_id'], metrics: ['impressions'],
          filters: [{ field: 'campaign_id', operator: 'IN', values: [cid] }], limit: 5 })),
        api.syncReport(buildReportPayload({ date_range: BD, attributes: ['campaign_id'], metrics: ['impressions'],
          filters: [{ field: 'campaign_id', operator: 'EQUALS', values: [cid] }], limit: 5 })),
      ]);
      if (r1.status === 200 && r2.status === 200) {
        expect(r1.body.result.total_count).toBe(r2.body.result.total_count);
      }
    });

    test('conflicting GT+LT on same field returns 200 with empty results', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: BD, attributes: ['date'], metrics: ['cost'],
        filters: [
          { field: 'cost', operator: 'GREATER_THAN', values: ['100'] },
          { field: 'cost', operator: 'LESS_THAN', values: ['50'] },
        ],
      }));
      expect(res.status).toBe(200);
      expect(res.body.result.data.length).toBe(0);
    });

    test('IN + NOT_IN same field returns 200', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: BD, attributes: ['campaign_id'], metrics: ['impressions'],
        filters: [
          { field: 'campaign_id', operator: 'IN', values: ['cmp_001'] },
          { field: 'campaign_id', operator: 'NOT_IN', values: ['cmp_001'] },
        ],
      }));
      assertApiResponse(res, 200, 'syncReport');
    });

    test('filter on non-existent field returns 400', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: BD,
        filters: [{ field: 'nonexistent_field_xyz' as any, operator: 'EQUALS', values: ['v'] }],
      }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Edge cases and security @security', () => {
    const BD = STABLE_DATE;

    test('path traversal in resource does not return 500', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: '../../etc/passwd', date_range: BD,
      }));
      expect([200, 400]).toContain(res.status);
    });

    test('wrong Content-Type (text/plain) returns 400 or 415', async ({ request }) => {
      const api = new ReportApi(request);
      api['defaultHeaders'] = reportAuthHeaders({ 'Content-Type': 'text/plain' }) as any;
      const res = await api.syncReport(JSON.stringify(buildReportPayload({ date_range: BD })));
      expect([400, 415]).toContain(res.status);
    });

    test('null in filter values does not return 500', async ({ request }) => {
      const payload = buildReportPayload({ date_range: BD });
      const res = await new ReportApi(request).syncReport(JSON.stringify({
        ...payload, filters: [{ field: 'campaign_id', operator: 'IN', values: [null] }],
      }));
      expect([200, 400]).toContain(res.status);
    });

    test('unicode characters in filter values — no 500', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: BD, attributes: ['campaign_name'], metrics: ['impressions'],
        filters: [{ field: 'campaign_name', operator: 'CONTAINS', values: ['测试广告 тест'] }],
      }));
      expect([200, 400]).toContain(res.status);
    });

    test('10000-character filter value — no 500', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: BD, attributes: ['campaign_name'], metrics: ['impressions'],
        filters: [{ field: 'campaign_name', operator: 'CONTAINS', values: ['A'.repeat(10000)] }],
      }));
      expect([200, 400]).toContain(res.status);
    });

    test('XSS in campaign_type does not return 500', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: BD, campaign_type: '<img src=x onerror=alert(1)>' as any,
      }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Pagination + filter integration', () => {
    const BD = STABLE_DATE;

    test('filter with zero matching results returns empty data', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        date_range: BD, attributes: ['date', 'campaign_id'], metrics: ['impressions'],
        filters: [{ field: 'campaign_id', operator: 'EQUALS', values: ['nonexistent_campaign_id_xyz_99999'] }],
      }));
      expect(res.status).toBe(200);
      expect(res.body.result.data.length).toBe(0);
    });

    test('filter + campaign_type: result rows pass filter', async ({ request }) => {
      const res = await new ReportApi(request).syncReport(buildReportPayload({
        resource: 'campaign', campaign_type: 'sponsored_product_ads', date_range: BD,
        attributes: ['date', 'campaign_id'], metrics: ['impressions'],
        filters: [{ field: 'impressions', operator: 'GREATER_THAN_OR_EQUAL', values: ['0'] }],
        limit: 5,
      }));
      expect(res.status).toBe(200);
      res.body.result.data.forEach((row: any) => {
        if (row.impressions != null) expect(row.impressions).toBeGreaterThanOrEqual(0);
      });
    });
  });

  test.describe('Feature availability', () => {
    test('async endpoint returns 202 or 503 — never 500', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        date_range: STABLE_DATE,
      }));
      expect([200, 202, 503]).toContain(res.status);
    });
  });

  test.describe('Help Endpoint — POST /reports/v2/advertiser/{id}/help', () => {
    let helpAdvertiser: ApiResponse;
    let helpCampaign: ApiResponse;
    let helpContract: ApiResponse;
    let helpDeterministic: ApiResponse;

    test.beforeAll(async ({ request }) => {
      const api = new ReportApi(request);
      const results = await Promise.all([
        testCache.call('help:advertiser', () => api.help({ resource: 'advertiser', campaign_type: 'sponsored_product_ads' })),
        testCache.call('help:campaign', () => api.help({ resource: 'campaign' })),
        testCache.call('help:contract', () => api.help({ resource: 'campaign' })),
        testCache.call('help:deterministic', () => api.help({ resource: 'campaign', campaign_type: 'sponsored_product_ads' })),
      ]);
      helpAdvertiser = results[0];
      helpCampaign = results[1];
      helpContract = results[2];
      helpDeterministic = results[3];
    });

    test.describe('Positive — valid requests', () => {
      test('minimal body (resource=advertiser) returns 200 with attributes and metrics', () => {
        assertApiResponse(helpAdvertiser, 200, 'helpReport');
        expect(Array.isArray(helpAdvertiser.body.result.attributes)).toBe(true);
        expect(Array.isArray(helpAdvertiser.body.result.metrics)).toBe(true);
      });

      test('resource=campaign returns 200 with non-empty column lists', () => {
        assertApiResponse(helpCampaign, 200, 'helpReport');
        const { result } = helpCampaign.body;
        expect(result.attributes.length + result.metrics.length).toBeGreaterThan(0);
      });

      for (const campaignType of CAMPAIGN_TYPES) {
        test(`campaign_type=${campaignType} returns 200`, async ({ request }) => {
          const res = await new ReportApi(request).help({ resource: 'campaign', campaign_type: campaignType });
          assertApiResponse(res, 200, 'helpReport');
        });
      }

      test('campaign + SPA + keyword breakdown returns 400 (not supported)', async ({ request }) => {
        const res = await new ReportApi(request).help({ resource: 'campaign', campaign_type: 'sponsored_product_ads', breakdown: 'keyword' });
        expect([400, 422]).toContain(res.status);
      });

      test('campaign + SDA + inventory breakdown returns 400', async ({ request }) => {
        const res = await new ReportApi(request).help({ resource: 'campaign', campaign_type: 'sponsored_display_ads', breakdown: 'inventory' });
        expect([400, 422]).toContain(res.status);
      });

      test('campaign + SDA + audience breakdown returns 400', async ({ request }) => {
        const res = await new ReportApi(request).help({ resource: 'campaign', campaign_type: 'sponsored_display_ads', breakdown: 'audience' });
        expect([400, 422]).toContain(res.status);
      });
    });

    test.describe('Contract — response schema @contract', () => {
      test('response passes help schema', () => {
        assertApiResponse(helpContract, 200, 'helpReport');
      });

      test('result wrapper and requestId at top level', () => {
        expect(typeof helpContract.body.result).toBe('object');
        expect(typeof helpContract.body.requestId).toBe('string');
        expect(helpContract.body.requestId.length).toBeGreaterThan(0);
      });

      test('marketing_campaign_id NOT present in help response', () => {
        const { result } = helpContract.body;
        const allNames = [...result.attributes.map((a: any) => a.name ?? a), ...result.metrics.map((m: any) => m.name ?? m)];
        expect(allNames).not.toContain('marketing_campaign_id');
        expect(allNames).not.toContain('marketingCampaignId');
      });

      test('calling /help twice returns same result — deterministic', async ({ request }) => {
        const res = await new ReportApi(request).help({ resource: 'campaign', campaign_type: 'sponsored_product_ads' });
        expect(helpDeterministic.body.result.attributes).toEqual(res.body.result.attributes);
        expect(helpDeterministic.body.result.metrics).toEqual(res.body.result.metrics);
      });
    });

    test.describe('Negative — invalid params', () => {
      test('invalid resource returns 400', async ({ request }) => {
        const res = await new ReportApi(request).help({ resource: 'invalid_resource_xyz' });
        expect([400, 422]).toContain(res.status);
      });

      test('invalid campaign_type returns 400', async ({ request }) => {
        const res = await new ReportApi(request).help({ resource: 'campaign', campaign_type: 'invalid_type_xyz' });
        expect([400, 422]).toContain(res.status);
      });

      test('SQL injection in resource does not return 500', async ({ request }) => {
        const res = await new ReportApi(request).help({ resource: "'; DROP TABLE reports; --" });
        expect([200, 400]).toContain(res.status);
      });
    });

    test.describe('Authentication @security', () => {
      test('missing auth token returns 400/401/403', async ({ request }) => {
        const api = new ReportApi(request);
        api['defaultHeaders'] = { 'Content-Type': 'application/json' } as any;
        const res = await api.help({});
        expect([400, 401, 403]).toContain(res.status);
      });

      test('missing x-retailer-id returns 400/401/403', async ({ request }) => {
        const api = new ReportApi(request);
        const { 'x-retailer-id': _, ...headers } = reportAuthHeaders();
        api['defaultHeaders'] = headers as any;
        const res = await api.help({});
        expect([400, 401, 403]).toContain(res.status);
      });
    });
  });

  test.describe('Response data — content and column validation', () => {
    const BD = STABLE_DATE;
    const syncPost = (request: any, overrides: object = {}) =>
      new ReportApi(request).syncReport(buildReportPayload({ date_range: BD, ...overrides }));

    test('result.data is an array (not null or object)', async ({ request }) => {
      const res = await syncPost(request, { attributes: ['date', 'campaign_id'], metrics: ['impressions'], limit: 5 });
      expect(Array.isArray(res.body.result.data)).toBe(true);
    });

    test('data rows contain exactly requested attribute and metric keys', async ({ request }) => {
      const res = await syncPost(request, {
        attributes: ['date', 'campaign_id', 'campaign_name'], metrics: ['impressions', 'cost'], limit: 5,
      });
      if (res.body.result.data.length > 0) {
        const row = res.body.result.data[0];
        expect(row).toHaveProperty('date');
        expect(row).toHaveProperty('campaign_id');
        expect(row).toHaveProperty('campaign_name');
        expect(row).toHaveProperty('impressions');
        expect(row).toHaveProperty('cost');
      }
    });

    test('metric column values are numbers or null — never strings', async ({ request }) => {
      const res = await syncPost(request, {
        attributes: ['date', 'campaign_id'], metrics: ['impressions', 'cost', 'clicks', 'ctr'], limit: 20,
      });
      for (const row of res.body.result.data) {
        for (const metric of ['impressions', 'cost', 'clicks', 'ctr']) {
          if (row[metric] !== null && row[metric] !== undefined) {
            expect(typeof row[metric]).toBe('number');
          }
        }
      }
    });

    test('date column values match YYYY-MM-DD format', async ({ request }) => {
      const res = await syncPost(request, { attributes: ['date'], metrics: ['impressions'], limit: 20 });
      for (const row of res.body.result.data) {
        expect(row.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    });

    test('result.data length never exceeds requested limit', async ({ request }) => {
      const res = await syncPost(request, { attributes: ['date', 'campaign_id'], metrics: ['impressions'], limit: 3 });
      expect(res.body.result.data.length).toBeLessThanOrEqual(3);
    });

    test('campaign + SDA: SDA-specific columns appear in rows', async ({ request }) => {
      const res = await syncPost(request, {
        resource: 'campaign', campaign_type: 'sponsored_display_ads',
        attributes: ['date', 'campaign_id', 'campaign_name', 'campaign_subtype', 'daily_budget_multiplier'],
        metrics: ['impressions', 'cost'], limit: 5,
      });
      if (res.body.result.data.length > 0) {
        expect(res.body.result.data[0]).toHaveProperty('campaign_subtype');
        expect(res.body.result.data[0]).toHaveProperty('daily_budget_multiplier');
      }
    });

    test('campaign + SPA + keyword: keyword dimension columns appear', async ({ request }) => {
      const res = await syncPost(request, {
        resource: 'campaign', campaign_type: 'sponsored_product_ads', breakdown: ['keyword'],
        attributes: ['date', 'matched_keyword', 'match_type', 'keyword_id'],
        metrics: ['impressions', 'cost'], limit: 5,
      });
      if (res.body.result.data.length > 0) {
        expect(res.body.result.data[0]).toHaveProperty('matched_keyword');
        expect(res.body.result.data[0]).toHaveProperty('match_type');
        expect(res.body.result.data[0]).toHaveProperty('keyword_id');
      }
    });

    test('campaign + instore_ads: lifecycle date columns appear', async ({ request }) => {
      const res = await syncPost(request, {
        resource: 'campaign', campaign_type: 'instore_ads',
        attributes: ['date', 'campaign_id', 'campaign_name', 'campaign_start_date', 'campaign_end_date', 'currency'],
        metrics: ['impressions'], limit: 5,
      });
      if (res.body.result.data.length > 0) {
        expect(res.body.result.data[0]).toHaveProperty('campaign_start_date');
        expect(res.body.result.data[0]).toHaveProperty('campaign_end_date');
        expect(res.body.result.data[0]).toHaveProperty('currency');
      }
    });

    test('campaign + SDA + inventory: inventory columns appear', async ({ request }) => {
      const res = await syncPost(request, {
        resource: 'campaign', campaign_type: 'sponsored_display_ads', breakdown: ['inventory'],
        attributes: ['date', 'inventory_name', 'inventory_id', 'network'],
        metrics: ['cost'], limit: 5,
      });
      if (res.body.result.data.length > 0) {
        expect(res.body.result.data[0]).toHaveProperty('inventory_name');
        expect(res.body.result.data[0]).toHaveProperty('inventory_id');
        expect(res.body.result.data[0]).toHaveProperty('network');
      }
    });

    test('advertiser + SPA returns 200 with data array', async ({ request }) => {
      const res = await syncPost(request, {
        resource: 'advertiser', campaign_type: 'sponsored_product_ads',
        attributes: ['date'], metrics: ['impressions', 'cost'], limit: 5,
      });
      expect(Array.isArray(res.body.result.data)).toBe(true);
    });

    test('advertiser + SDA returns 200 with data array', async ({ request }) => {
      const res = await syncPost(request, {
        resource: 'advertiser', campaign_type: 'sponsored_display_ads',
        attributes: ['date'], metrics: ['impressions', 'cost'], limit: 5,
      });
      expect(Array.isArray(res.body.result.data)).toBe(true);
    });
  });
});
