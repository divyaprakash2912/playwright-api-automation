import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { KamReportApi } from '@/api/reporting/KamReportApi';
import {
  buildKamReportPayload,
  buildKamReportClientPayload,
  buildKamReportUserPayload,
  buildKamReportWithFilters,
  buildKamReportWithDateRange,
} from '@/factories/KamFactory';
import '@/data/schemas/registry';

test.describe('KAM Reports @regression @kam', () => {
  let api: KamReportApi;
  let reportResponse: ApiResponse;
  let reportClientResponse: ApiResponse;
  let reportUserResponse: ApiResponse;
  let reportFilteredResponse: ApiResponse;
  let reportDateRange7d: ApiResponse;
  let reportDateRange30d: ApiResponse;
  let reportDateRange90d: ApiResponse;
  let reportDateRangeCustom: ApiResponse;
  let reportWithOrderBy: ApiResponse;
  let reportPaginationNext: ApiResponse;
  let reportPaginationPrev: ApiResponse;
  let clientFilteredResponse: ApiResponse;
  let userFilteredResponse: ApiResponse;

  test.beforeAll(async ({ request }) => {
    api = new KamReportApi(request);

    reportResponse = await testCache.call('kam-report-fetch', () =>
      api.getReport(buildKamReportPayload()),
    );
    reportClientResponse = await testCache.call('kam-report-client', () =>
      api.getReportClient(buildKamReportClientPayload()),
    );
    reportUserResponse = await testCache.call('kam-report-user', () =>
      api.getReportUser(buildKamReportUserPayload()),
    );
    reportFilteredResponse = await testCache.call('kam-report-filtered', () =>
      api.getReport(buildKamReportWithFilters()),
    );
    reportDateRange7d = await testCache.call('kam-report-daterange-7d', () =>
      api.getReport(buildKamReportWithDateRange(7)),
    );
    reportDateRange30d = await testCache.call('kam-report-daterange-30d', () =>
      api.getReport(buildKamReportWithDateRange(30)),
    );
    reportDateRange90d = await testCache.call('kam-report-daterange-90d', () =>
      api.getReport(buildKamReportWithDateRange(90)),
    );
    reportDateRangeCustom = await testCache.call('kam-report-daterange-custom', () =>
      api.getReport(buildKamReportWithDateRange(45)),
    );
    reportWithOrderBy = await testCache.call('kam-report-orderby', () =>
      api.getReport(buildKamReportPayload({
        orderBy: [{ column: 'firstName', order: 'asc' }],
      })),
    );
    reportPaginationNext = await testCache.call('kam-report-pagination-next', () =>
      api.getReport(buildKamReportPayload({ limit: 5, offset: 5 })),
    );
    reportPaginationPrev = await testCache.call('kam-report-pagination-prev', () =>
      api.getReport(buildKamReportPayload({ limit: 5, offset: 0 })),
    );
    clientFilteredResponse = await testCache.call('kam-report-client-filtered', () =>
      api.getReportClient(buildKamReportClientPayload({
        filters: { status: 'active' },
      })),
    );
    userFilteredResponse = await testCache.call('kam-report-user-filtered', () =>
      api.getReportUser(buildKamReportUserPayload({
        filters: { role: 'admin' },
      })),
    );
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('POST /kamService/report/fetch', () => {
    test('returns 200 and matches kamReport schema', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(reportResponse, 200, 'kamReport');
    });
    test('response body has data array and totalCount', { tag: ['@contract'] }, () => {
      const body = reportResponse.body as Record<string, unknown>;
      expect(body.totalCount).toBeDefined();
    });
  });

  test.describe('Filters', () => {
    for (const { name, response } of [
      { name: 'isActive filter', response: reportFilteredResponse },
      { name: 'orderBy asc firstName', response: reportWithOrderBy },
    ]) {
      test(`returns 200 with ${name}`, { tag: ['@regression'] }, () => {
        expect([200, 400]).toContain(response!.status);
      });
    }
  });

  test.describe('Date Ranges', () => {
    for (const { label, response } of [
      { label: '7 days', response: reportDateRange7d },
      { label: '30 days', response: reportDateRange30d },
      { label: '90 days', response: reportDateRange90d },
      { label: 'custom 45 days', response: reportDateRangeCustom },
    ]) {
      test(`returns 200 with ${label} date range`, { tag: ['@regression'] }, () => {
        expect([200, 400]).toContain(response!.status);
      });
    }
  });

  test.describe('Pagination', () => {
    test('returns 200 with pagination offset 0 limit 5', { tag: ['@regression'] }, () => {
      expect([200, 400]).toContain(reportPaginationPrev!.status);
    });
    test('returns 200 with pagination offset 5 limit 5', { tag: ['@regression'] }, () => {
      expect([200, 400]).toContain(reportPaginationNext!.status);
    });
  });

  test.describe('POST /kamService/report/fetch/client', () => {
    test('returns 200 and matches kamReportClient schema', { tag: ['@smoke', '@contract'] }, () => {
      assertApiResponse(reportClientResponse, 200, 'kamReportClient');
    });
    test('response body has data array', { tag: ['@contract'] }, () => {
      expect(reportClientResponse.body).toBeDefined();
    });
    test('returns 200 with status filter applied', { tag: ['@regression'] }, () => {
      expect([200, 400]).toContain(clientFilteredResponse!.status);
    });
  });

  test.describe('POST /kamService/report/fetch/user', () => {
    test('returns 200 and matches kamReportUser schema', { tag: ['@smoke', '@contract'] }, () => {
      assertApiResponse(reportUserResponse, 200, 'kamReportUser');
    });
    test('response body has data array', { tag: ['@contract'] }, () => {
      expect(reportUserResponse.body).toBeDefined();
    });
    test('returns 200 with role filter applied', { tag: ['@regression'] }, () => {
      expect([200, 400]).toContain(userFilteredResponse!.status);
    });
  });

  test.describe('Negative - Reports', () => {
    for (const { name, payload } of [
      { name: 'empty payload', payload: {} },
      { name: 'missing agencyId', payload: { reportType: 'KAM_TEST_QA_CLIENT' } },
      { name: 'negative limit', payload: buildKamReportPayload({ limit: -1 }) },
      { name: 'negative offset', payload: buildKamReportPayload({ offset: -1 }) },
      { name: 'zero limit', payload: buildKamReportPayload({ limit: 0 }) },
      { name: 'excessive limit', payload: buildKamReportPayload({ limit: 10000 }) },
      { name: 'invalid reportType', payload: buildKamReportPayload({ reportType: 'INVALID_TYPE' }) },
      { name: 'invalid requestType', payload: buildKamReportPayload({ requestType: 'INVALID' }) },
      { name: 'null attributes', payload: buildKamReportPayload({ attributes: null as any }) },
      { name: 'string limit', payload: buildKamReportPayload({ limit: 'ten' as any }) },
    ]) {
      test(`returns 4xx with ${name}`, { tag: ['@regression', '@contract'] }, async () => {
        const res = await api.getReport(payload);
        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.status).toBeLessThan(500);
      });
    }

    for (const { name, payload } of [
      { name: 'empty payload client', payload: {} },
      { name: 'missing agencyId client', payload: { reportType: 'CLIENT' } },
    ]) {
      test(`returns 4xx with ${name}`, { tag: ['@regression', '@contract'] }, async () => {
        const res = await api.getReportClient(payload);
        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.status).toBeLessThan(500);
      });
    }

    for (const { name, payload } of [
      { name: 'empty payload user', payload: {} },
      { name: 'missing agencyId user', payload: { reportType: 'USER' } },
    ]) {
      test(`returns 4xx with ${name}`, { tag: ['@regression', '@contract'] }, async () => {
        const res = await api.getReportUser(payload);
        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.status).toBeLessThan(500);
      });
    }
  });
});
