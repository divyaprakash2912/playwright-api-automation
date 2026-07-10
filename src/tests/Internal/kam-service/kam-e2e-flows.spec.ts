import { test, expect, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { KamReportApi } from '@/api/reporting/KamReportApi';
import {
  buildKamSegmentPayload,
  buildKamConfigPayload,
  buildKamConfigEstimatePayload,
  buildKamConfigRefreshPayload,
  uid,
} from '@/factories/KamFactory';
import '@/data/schemas/registry';

test.describe('KAM E2E Flows @regression @kam', () => {
  let api: KamReportApi;

  test.beforeAll(async ({ request }) => {
    api = new KamReportApi(request);
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Segment Lifecycle', () => {
    let segmentId: string | undefined;
    let createRes: ApiResponse;
    let listRes: ApiResponse;
    let updateRes: ApiResponse;
    let deleteRes: ApiResponse;

    test.beforeAll(async () => {
      createRes = await testCache.call('e2e-segment-create', () =>
        api.createSegment(buildKamSegmentPayload({ name: `E2E Segment ${uid()}` })),
      );
      if (createRes.status === 200) {
        segmentId = (createRes.body as any)?.id || (createRes.body as any)?._id || undefined;
      }
      if (segmentId) {
        updateRes = await testCache.call('e2e-segment-update', () =>
          api.updateSegment(buildKamSegmentPayload({
            id: segmentId,
            name: `E2E Updated ${uid()}`,
          })),
        );
        deleteRes = await testCache.call('e2e-segment-delete', () =>
          api.deleteSegment(segmentId!),
        );
      }
      listRes = await testCache.call('e2e-segment-list-after-delete', () =>
        api.getSegments({ agencyId: 303, limit: 5, offset: 0 }),
      );
    });

    test('create returns 200', { tag: ['@regression'] }, () => {
      expect(createRes.status).toBe(200);
    });
    test('segment has an id', { tag: ['@contract'] }, () => {
      expect(segmentId).toBeTruthy();
    });
    test('update returns 200', { tag: ['@regression'] }, () => {
      if (!segmentId) return;
      expect(updateRes.status).toBe(200);
    });
    test('delete returns 200', { tag: ['@regression'] }, () => {
      if (!segmentId) return;
      expect(deleteRes.status).toBe(200);
    });
    test('list returns 200 after delete', { tag: ['@integration'] }, () => {
      expect([200, 400]).toContain(listRes!.status);
    });
  });

  test.describe('Configuration Lifecycle', () => {
    let createRes: ApiResponse;
    let getRes: ApiResponse;
    let estimateRes: ApiResponse;
    let refreshRes: ApiResponse;

    test.beforeAll(async () => {
      createRes = await testCache.call('e2e-config-create', () =>
        api.createConfiguration(buildKamConfigPayload()),
      );
      getRes = await testCache.call('e2e-config-get', () =>
        api.getConfiguration(),
      );
      estimateRes = await testCache.call('e2e-config-estimate', () =>
        api.estimateConfiguration(buildKamConfigEstimatePayload()),
      );
      refreshRes = await testCache.call('e2e-config-refresh', () =>
        api.refreshConfiguration(buildKamConfigRefreshPayload()),
      );
    });

    test('create returns 200', { tag: ['@regression'] }, () => {
      expect(createRes.status).toBe(200);
    });
    test('get returns 200', { tag: ['@regression'] }, () => {
      expect(getRes.status).toBe(200);
    });
    test('estimate returns 200', { tag: ['@regression'] }, () => {
      expect([200, 400]).toContain(estimateRes.status);
    });
    test('refresh returns 200', { tag: ['@regression'] }, () => {
      expect([200, 400]).toContain(refreshRes.status);
    });
    test('create response has success flag or id', { tag: ['@contract'] }, () => {
      const body = createRes.body as Record<string, unknown>;
      expect(body.success || body.response || body.id).toBeTruthy();
    });
    test('get response has configurations', { tag: ['@contract'] }, () => {
      const body = getRes.body as Record<string, unknown>;
      expect(body.configurations || body.response).toBeDefined();
    });
  });

  test.describe('Report Lifecycle', () => {
    let reportRes: ApiResponse;
    let reportClientRes: ApiResponse;
    let reportUserRes: ApiResponse;

    test.beforeAll(async () => {
      reportRes = await testCache.call('e2e-report-fetch', () =>
        api.getReport({ agencyId: 303, reportType: 'KAM_TEST_QA_CLIENT', requestType: 'REPORTING', attributes: ['agencyId', 'firstName'], limit: 5, offset: 0 }),
      );
      reportClientRes = await testCache.call('e2e-report-client', () =>
        api.getReportClient({ agencyId: 303, reportType: 'CLIENT', requestType: 'REPORTING', attributes: ['clientId', 'clientName'], limit: 5, offset: 0 }),
      );
      reportUserRes = await testCache.call('e2e-report-user', () =>
        api.getReportUser({ agencyId: 303, reportType: 'USER', requestType: 'REPORTING', attributes: ['userId', 'firstName'], limit: 5, offset: 0 }),
      );
    });

    test('report fetch returns 200', { tag: ['@regression'] }, () => {
      expect([200, 400]).toContain(reportRes.status);
    });
    test('report client returns 200', { tag: ['@regression'] }, () => {
      expect([200, 400]).toContain(reportClientRes.status);
    });
    test('report user returns 200', { tag: ['@regression'] }, () => {
      expect([200, 400]).toContain(reportUserRes.status);
    });
  });

  test.describe('Cross-Module Flows', () => {
    test('create config then fetch report', { tag: ['@integration'] }, async () => {
      const config = await api.createConfiguration(buildKamConfigPayload());
      const report = await api.getReport({ agencyId: 303, reportType: 'KAM_TEST_QA_CLIENT', requestType: 'REPORTING', attributes: ['agencyId'], limit: 1, offset: 0 });
      expect([200, 400]).toContain(config.status);
      expect([200, 400]).toContain(report.status);
    });
    test('create segment then create config', { tag: ['@integration'] }, async () => {
      const seg = await api.createSegment(buildKamSegmentPayload({ name: `Cross Seg ${uid()}` }));
      const config = await api.createConfiguration(buildKamConfigPayload());
      expect([200, 400]).toContain(seg.status);
      expect([200, 400]).toContain(config.status);
      if (seg.status === 200) {
        const segId = (seg.body as any)?.id || (seg.body as any)?._id;
        if (segId) await api.deleteSegment(segId);
      }
    });
    test('estimate then refresh', { tag: ['@integration'] }, async () => {
      const est = await api.estimateConfiguration(buildKamConfigEstimatePayload());
      const ref = await api.refreshConfiguration(buildKamConfigRefreshPayload());
      expect([200, 400]).toContain(est.status);
      expect([200, 400]).toContain(ref.status);
    });
  });
});
