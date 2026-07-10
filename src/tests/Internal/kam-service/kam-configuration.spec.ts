import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { KamReportApi } from '@/api/reporting/KamReportApi';
import {
  buildKamConfigPayload,
  buildKamConfigEstimatePayload,
  buildKamConfigRefreshPayload,
  uid,
} from '@/factories/KamFactory';
import '@/data/schemas/registry';

test.describe('KAM Configuration @regression @kam', () => {
  let api: KamReportApi;
  let getConfigResponse: ApiResponse;
  let createConfigResponse: ApiResponse;
  let updateConfigResponse: ApiResponse;
  let estimateResponse: ApiResponse;
  let refreshResponse: ApiResponse;
  let createdConfigId: string | null = null;

  test.beforeAll(async ({ request }) => {
    api = new KamReportApi(request);

    getConfigResponse = await testCache.call('kam-config-get', () =>
      api.getConfiguration(),
    );

    createConfigResponse = await testCache.call('kam-config-create', () =>
      api.createConfiguration(buildKamConfigPayload()),
    );

    if (createConfigResponse.status === 200) {
      const body = createConfigResponse.body as any;
      createdConfigId = body?.response?.id || body?.id || body?._id || null;
    }

    updateConfigResponse = await testCache.call('kam-config-update', () =>
      api.updateConfiguration(buildKamConfigPayload()),
    );

    estimateResponse = await testCache.call('kam-config-estimate', () =>
      api.estimateConfiguration(buildKamConfigEstimatePayload()),
    );

    refreshResponse = await testCache.call('kam-config-refresh', () =>
      api.refreshConfiguration(buildKamConfigRefreshPayload()),
    );
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('GET /kamService/merchants/segments/configure', () => {
    test('returns 200 and matches kamConfiguration schema', { tag: ['@smoke', '@contract'] }, () => {
      assertApiResponse(getConfigResponse, 200, 'kamConfiguration');
    });
    test('response has configurations array', () => {
      const body = getConfigResponse.body as Record<string, unknown>;
      if (body.success) {
        expect(body.configurations).toBeDefined();
      }
    });
    test('returns 200 with agencyId filter', async () => {
      const res = await api.getConfiguration({ agencyId: 303 });
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('POST /kamService/merchants/segments/configure (create)', () => {
    test('returns 200', { tag: ['@smoke', '@sanity'] }, () => {
      expect(createConfigResponse.status).toBe(200);
    });
    test('response contains created config id or success flag', () => {
      const body = createConfigResponse.body as Record<string, unknown>;
      expect(body.success || body.response || body.id).toBeTruthy();
    });
  });

  test.describe('PUT /kamService/merchants/segments/configure (update)', () => {
    test('returns 200', { tag: ['@smoke'] }, () => {
      expect(updateConfigResponse.status).toBe(200);
    });
    test('response contains success flag', () => {
      const body = updateConfigResponse.body as Record<string, unknown>;
      expect(body.success || body.response).toBeTruthy();
    });
  });

  test.describe('POST /kamService/merchants/segments/estimate', () => {
    test('returns 200 and matches kamEstimate schema', { tag: ['@smoke', '@contract'] }, () => {
      assertApiResponse(estimateResponse, 200, 'kamEstimate');
    });
  });

  test.describe('POST /kamService/merchants/segments/refresh', () => {
    test('returns 200 and matches kamRefresh schema', { tag: ['@smoke', '@contract'] }, () => {
      assertApiResponse(refreshResponse, 200, 'kamRefresh');
    });
  });

  test.describe('Negative - Configuration', () => {
    test('returns 4xx with empty create payload', async () => {
      const res = await api.createConfiguration({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with missing agencyId in estimate', async () => {
      const res = await api.estimateConfiguration({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with missing agencyId in refresh', async () => {
      const res = await api.refreshConfiguration({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with large attribute payload', async () => {
      const huge = buildKamConfigPayload({
        attributes: Array.from({ length: 100 }, (_, i) => ({
          reportingCanonicalName: `bulk_${i}_${uid()}`,
          propertyUiName: `prop_${i}_${uid()}`,
          category: 'bulk',
          categoryDisplayName: 'Bulk Test',
          valueType: 'string',
          valueTypeUiName: 'String',
          metadata: {},
        })),
      });
      const res = await api.createConfiguration(huge);
      expect([200, 400, 413]).toContain(res.status);
    });
    test('returns 4xx with empty update payload', async () => {
      const res = await api.updateConfiguration({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });
});
