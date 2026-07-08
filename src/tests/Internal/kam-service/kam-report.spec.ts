import { test, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { KamReportApi } from '@/api/reporting/KamReportApi';
import {
  kamAuthHeaders,
  buildKamReportPayload,
  buildKamConfigPayload,
  buildKamSegmentPayload,
} from '@/factories/KamFactory';
import '@/data/schemas/registry';

test.describe('POST /kamService/report @smoke @regression @kam', () => {
  let reportResponse: ApiResponse;
  let configResponse: ApiResponse;
  let segmentResponse: ApiResponse;

  test.beforeAll(async ({ request }) => {
    const api = new KamReportApi(request);

    reportResponse = await testCache.call('kam-report-get', () =>
      api.getReport(buildKamReportPayload()),
    );

    configResponse = await testCache.call('kam-config-get', () =>
      api.getConfiguration(buildKamConfigPayload()),
    );

    segmentResponse = await testCache.call('kam-segments-get', () =>
      api.getSegments(buildKamSegmentPayload()),
    );
  });

  test.afterAll(async () => {
    testCache.clear();
  });

  test.describe('Get Report', () => {
    test('returns 200 and validates kamReport schema', () => {
      assertApiResponse(reportResponse, 200, 'kamReport');
    });
  });

  test.describe('Get Configuration', () => {
    test('returns 200 and validates kamConfiguration schema', () => {
      assertApiResponse(configResponse, 200, 'kamConfiguration');
    });
  });

  test.describe('Get Segments', () => {
    test('returns 200 and validates kamSegment schema', () => {
      assertApiResponse(segmentResponse, 200, 'kamSegment');
    });
  });
});
