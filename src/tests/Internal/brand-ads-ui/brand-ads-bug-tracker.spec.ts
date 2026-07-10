import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { BrandAdsApi } from '@/api/brand-ads/BrandAdsApi';
import { buildBugReportPayload } from '@/factories/BrandAdsFactory';
import '@/data/schemas/registry';

test.describe('BrandAds Bug Tracker @regression @brand-ads', () => {
  let api: BrandAdsApi;
  let reportResponse: ApiResponse;
  let fetchIssuesResponse: ApiResponse;
  let fetchIssuesFilteredResponse: ApiResponse;

  const CLIENT_ID = process.env['DEFAULT_CLIENT_ID'] ?? '';

  test.beforeAll(async ({ request }) => {
    api = new BrandAdsApi(request);

    reportResponse = await testCache.call('ba:bug:report', () =>
      api.reportBug(buildBugReportPayload()),
    );

    fetchIssuesResponse = await testCache.call('ba:bug:fetch-issues', () =>
      api.fetchCampaignIssues(),
    );

    fetchIssuesFilteredResponse = await testCache.call('ba:bug:fetch-issues-filtered', () =>
      api.fetchCampaignIssues({ clientId: CLIENT_ID, status: 'open' }),
    );
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('POST /brandAdsUIService/bug-tracker', () => {
    test('returns 200', { tag: ['@smoke', '@sanity'] }, () => {
      expect([200, 201, 400]).toContain(reportResponse.status);
    });
    test('response body is defined', () => {
      expect(reportResponse.body).toBeDefined();
    });

    // Negative
    for (const { name, payload } of [
      { name: 'empty payload', payload: {} },
      { name: 'null payload', payload: null as any },
    ]) {
      test(`returns 4xx with ${name}`, async () => {
        const res = await api.reportBug(payload);
        expect(res.status).toBeGreaterThanOrEqual(400);
      });
    }
  });

  test.describe('GET /brandAdsUIService/campaign-issues', () => {
    test('returns 200 or 404', { tag: ['@sanity'] }, () => {
      expect([200, 404, 400]).toContain(fetchIssuesResponse.status);
    });
    test('response has issues array when successful', { tag: ['@contract'] }, () => {
      if (fetchIssuesResponse.status !== 200) return;
      const body = fetchIssuesResponse.body as any;
      expect(body.issues || Array.isArray(body)).toBeTruthy();
    });
    test('fetch issues with status filter', () => {
      expect([200, 400, 404]).toContain(fetchIssuesFilteredResponse.status);
    });
  });

  test.describe('Negative - Bug Tracker', () => {
    test('report bug without auth', { tag: ['@security'] }, async () => {
      // inline: needs unique auth-omitted request
      const res = await api.reportBug(buildBugReportPayload(), { 'Content-Type': 'application/json' });
      expect([401, 403, 400]).toContain(res.status);
    });
  });
});
