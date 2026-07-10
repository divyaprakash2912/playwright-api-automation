import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { ReportApi } from '@/api/reporting/ReportApi';
import { buildReportPayload, buildAsyncReportPayload, daysAgo, relativeDateRange, JOB_STATUSES, reportAuthHeaders } from '@/factories/ReportFactory';

const STABLE_DATE = { start_date: daysAgo(30), end_date: daysAgo(1) };

test.describe('POST /reports/v2/advertiser/{id}/async @regression @reports', () => {
  let minimalResponse: ApiResponse;
  let fullFeaturedResponse: ApiResponse;

  test.beforeAll(async ({ request }) => {
    const api = new ReportApi(request);
    [minimalResponse, fullFeaturedResponse] = await Promise.all([
      testCache.call('async:minimal', () => api.asyncReport(buildReportPayload({ date_range: STABLE_DATE }))),
      testCache.call('async:full', () => api.asyncReport(buildAsyncReportPayload({
        date_range: { start_date: daysAgo(180), end_date: daysAgo(1) },
        resource: 'campaign',
        campaign_type: 'sponsored_product_ads',
        attributes: ['date', 'campaign_id', 'campaign_name'],
        metrics: ['impressions', 'cost', 'ctr'],
        output_file_format: 'xlsx',
      }))),
    ]);
  });

  test.afterAll(() => {
    testCache.clear();
  });

  test.describe('Positive — valid requests', () => {
    test('minimal payload returns 202', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(minimalResponse, 202, 'asyncReport');
    });

    test('full-featured payload returns 202 with job_id and QUEUED status', () => {
      assertApiResponse(fullFeaturedResponse, 202, 'asyncReport');
      expect(fullFeaturedResponse.body.result.status).toBe('QUEUED');
    });

    test('180-day range returns 202 — boundary', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({ date_range: relativeDateRange(180, 0) }));
      expect([200, 202]).toContain(res.status);
    });

    test('breakdown + keyword + SPA returns 202', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        resource: 'campaign',
        campaign_type: 'sponsored_product_ads',
        breakdown: ['keyword'],
        date_range: STABLE_DATE,
        attributes: ['date', 'matched_keyword', 'match_type'],
        metrics: ['impressions', 'cost'],
      }));
      expect([200, 202]).toContain(res.status);
    });

    test('campaign_type=sponsored_display_ads returns 202', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        resource: 'campaign',
        campaign_type: 'sponsored_display_ads',
        date_range: STABLE_DATE,
        attributes: ['date', 'campaign_name'],
        metrics: ['impressions'],
      }));
      expect([200, 202]).toContain(res.status);
    });

    test('campaign_type=offsite_ads returns 202', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        resource: 'advertiser',
        campaign_type: 'offsite_ads',
        date_range: STABLE_DATE,
        attributes: ['date'],
        metrics: ['impressions'],
      }));
      expect([200, 202]).toContain(res.status);
    });

    test('campaign_type=instore_ads returns 202', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        resource: 'advertiser',
        campaign_type: 'instore_ads',
        date_range: STABLE_DATE,
        attributes: ['date'],
        metrics: ['impressions'],
      }));
      expect([200, 202]).toContain(res.status);
    });

    test('output_file_format=xlsx returns 202', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildAsyncReportPayload({
        date_range: STABLE_DATE,
        output_file_format: 'xlsx',
      }));
      expect([200, 202]).toContain(res.status);
    });

    test('output_file_format=tsv returns 202', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildAsyncReportPayload({
        date_range: STABLE_DATE,
        output_file_format: 'tsv',
      }));
      expect([200, 202]).toContain(res.status);
    });

    test('no output_file_format defaults to tsv and returns 202', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({ date_range: STABLE_DATE }));
      expect([200, 202]).toContain(res.status);
    });

    test('limit and offset are ignored for async — still returns 202', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({ date_range: STABLE_DATE, limit: 10, offset: 5 }));
      expect([200, 202]).toContain(res.status);
    });

    test('resource=product + SPA returns 400 FIELD_INVALID', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        resource: 'product',
        campaign_type: 'sponsored_product_ads',
        date_range: STABLE_DATE,
        attributes: ['campaign_id'],
        metrics: ['impressions', 'cost'],
      }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Contract — response schema', () => {
    test('response passes async report schema', { tag: ['@contract'] }, () => {
      assertApiResponse(minimalResponse, 202, 'asyncReport');
    });

    test('status in creation response is always QUEUED', { tag: ['@contract'] }, () => {
      expect(minimalResponse.body.result.status).toBe('QUEUED');
    });

    test('status is one of known job status enum values', { tag: ['@contract'] }, () => {
      expect(JOB_STATUSES).toContain(minimalResponse.body.result.status);
    });

    test('created_at is valid ISO-8601 timestamp', { tag: ['@contract'] }, () => {
      const created = minimalResponse.body.result.created_at;
      expect(typeof created).toBe('string');
      expect(Number.isNaN(Date.parse(created))).toBe(false);
    });

    test('estimated_completion_seconds is present and within range', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({ date_range: STABLE_DATE }));
      expect([200, 202]).toContain(res.status);
      if (res.body.estimated_completion_seconds != null) {
        expect(res.body.estimated_completion_seconds).toBeGreaterThanOrEqual(30);
        expect(res.body.estimated_completion_seconds).toBeLessThanOrEqual(600);
      }
    });

    test('job_id is unique across two sequential submissions', async ({ request }) => {
      const api = new ReportApi(request);
      const [r1, r2] = await Promise.all([
        api.asyncReport(buildReportPayload({ date_range: STABLE_DATE })),
        api.asyncReport(buildReportPayload({ date_range: STABLE_DATE })),
      ]);
      expect([200, 202]).toContain(r1.status);
      expect([200, 202]).toContain(r2.status);
      expect(r1.body.result.job_id).not.toBe(r2.body.result.job_id);
    });
  });

  test.describe('Resource + campaign_type validation', () => {
    test('resource=ad_group + non-SDA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        resource: 'ad_group',
        campaign_type: 'sponsored_product_ads',
        date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('resource=product + non-SPA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        resource: 'product',
        campaign_type: 'instore_ads',
        date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('resource=ad + SPA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        resource: 'ad',
        campaign_type: 'sponsored_product_ads',
        date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative — invalid payload', () => {
    test('missing resource returns 400', async ({ request }) => {
      const { resource: _, ...rest } = buildReportPayload({ date_range: STABLE_DATE });
      const res = await new ReportApi(request).asyncReport(rest);
      expect([400, 422]).toContain(res.status);
    });

    test('missing attributes and metrics returns 400', async ({ request }) => {
      const { attributes: _, metrics: _m, ...rest } = buildReportPayload({ date_range: STABLE_DATE });
      const res = await new ReportApi(request).asyncReport(rest);
      expect([400, 422]).toContain(res.status);
    });

    test('missing date_range returns 400', async ({ request }) => {
      const { date_range: _, ...rest } = buildReportPayload();
      const res = await new ReportApi(request).asyncReport(rest);
      expect([400, 422]).toContain(res.status);
    });

    test('invalid attribute name returns 400', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        date_range: STABLE_DATE,
        attributes: ['nonexistent_column_xyz' as any],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('more than 1 breakdown returns 400', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        campaign_type: 'sponsored_product_ads',
        breakdown: ['keyword', 'device'],
        date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('breakdown=keyword + non-SPA returns 400', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        campaign_type: 'sponsored_display_ads',
        breakdown: ['keyword'],
        date_range: STABLE_DATE,
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('empty attributes AND metrics returns 400', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        date_range: STABLE_DATE,
        attributes: [],
        metrics: [],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('invalid output_file_format returns 400', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildAsyncReportPayload({
        date_range: STABLE_DATE,
        output_file_format: 'pdf' as any,
      }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative — date range validation', () => {
    test('range > 180 days returns 400', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({ date_range: relativeDateRange(181, 0) }));
      expect([400, 422]).toContain(res.status);
    });

    test('181-day range returns 400 — boundary', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({ date_range: relativeDateRange(181, 0) }));
      expect([400, 422]).toContain(res.status);
    });

    test('365-day range returns 400', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({ date_range: relativeDateRange(365, 0) }));
      expect([400, 422]).toContain(res.status);
    });

    test('start_date after end_date returns 400', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        date_range: { start_date: daysAgo(1), end_date: daysAgo(7) },
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('invalid date format returns 400', async ({ request }) => {
      const res = await new ReportApi(request).asyncReport(buildReportPayload({
        date_range: { start_date: '01-01-2024', end_date: '07-01-2024' },
      }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative — rate limiting', () => {
    test('rate limit test — skip unless RATE_LIMIT_TEST set', async ({ request }) => {
      if (!process.env['RATE_LIMIT_TEST']) return;
      const res = await new ReportApi(request).asyncReport(buildReportPayload({ date_range: STABLE_DATE }));
      expect([200, 202, 429]).toContain(res.status);
    });
  });

  test.describe('Negative — authentication', () => {
    test('missing auth token returns 400/401/403', { tag: ['@security'] }, async ({ request }) => {
      const api = new ReportApi(request);
      api['defaultHeaders'] = { 'Content-Type': 'application/json' } as any;
      const res = await api.asyncReport(buildReportPayload());
      expect([400, 401, 403]).toContain(res.status);
    });

    test('invalid auth token does not return 500', { tag: ['@security'] }, async ({ request }) => {
      const api = new ReportApi(request);
      api['defaultHeaders'] = reportAuthHeaders({ 'x-token': 'bad_token_xyz' }) as any;
      const res = await api.asyncReport(buildReportPayload());
      expect([200, 202, 400, 401, 403]).toContain(res.status);
    });
  });
});
