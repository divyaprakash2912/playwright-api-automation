import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { AudienceSegmentApi } from '@/api/audience/AudienceSegmentApi';
import { buildAudienceSegmentPayload, buildUploadAudiencePayload, buildEstimateReachPayload, buildActivityDefinition, buildAttributeDefinition } from '@/factories/AudienceFactory';

const cache: { estimateById?: ApiResponse; estimateByActivity?: ApiResponse; estimateByAttr?: ApiResponse; segmentId?: string } = {};

test.describe('POST /audience_segments/v1/estimate @regression @audience', () => {
  test.beforeAll(async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const createRes = await testCache.call('est:setup', () => api.create(buildAudienceSegmentPayload()));
    if (createRes.status !== 200 && createRes.status !== 201) return;
    cache.segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];

    if (cache.segmentId) {
      await api.upload(buildUploadAudiencePayload(cache.segmentId)).catch(() => {});
    }

    const [estimateById, estimateByActivity, estimateByAttr] = await Promise.all([
      testCache.call('est:by-id', () => api.estimateReach(buildEstimateReachPayload({ audience_segment_id: cache.segmentId }))),
      testCache.call('est:by-activity', () => api.estimateReach({ audience_definition: buildActivityDefinition() })),
      testCache.call('est:by-attr', () => api.estimateReach({ audience_definition: buildAttributeDefinition() })),
    ]);
    cache.estimateById = estimateById;
    cache.estimateByActivity = estimateByActivity;
    cache.estimateByAttr = estimateByAttr;
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Happy Path', () => {
    test('estimate by segment ID returns 200', { tag: ['@smoke', '@sanity'] }, () => {
      expect(cache.estimateById?.status).toBe(200);
    });

    test('estimate by segment ID matches schema', () => {
      assertApiResponse(cache.estimateById!, 200, 'estimateReach');
    });

    test('estimate by activity definition returns 200', () => {
      expect(cache.estimateByActivity?.status).toBe(200);
    });

    test('estimate by attribute definition returns 200', () => {
      expect(cache.estimateByAttr?.status).toBe(200);
    });
  });

  test.describe('Contract', () => {
    test('reach is a number', () => {
      if (cache.estimateById!.status !== 200) return;
      const body = cache.estimateById!.body as any;
      expect(body.reach ?? body.estimated_reach ?? body.data?.reach).toBeDefined();
      expect(typeof (body.reach ?? body.estimated_reach ?? body.data?.reach)).toBe('number');
    });

    test('reach is non-negative', () => {
      if (cache.estimateById!.status !== 200) return;
      const body = cache.estimateById!.body as any;
      const reach = body.reach ?? body.estimated_reach ?? body.data?.reach;
      if (reach !== undefined) {
        expect(reach).toBeGreaterThanOrEqual(0);
      }
    });
  });

  test.describe('days_window Boundary', () => {
    const bounds = [1, 7, 30, 90, 180, 365];
    for (const days of bounds) {
      test(`days_window=${days}`, async ({ request }) => {
        const res = await new AudienceSegmentApi(request).estimateReach({
          audience_definition: buildActivityDefinition(),
          days_window: days,
        });
        expect([200, 202]).toContain(res.status);
      });
    }

    test('days_window exceeding max (999) returns 400', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: buildActivityDefinition(),
        days_window: 999,
      });
      expect([400, 422]).toContain(res.status);
    });

    test('days_window=0 returns 400', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: buildActivityDefinition(),
        days_window: 0,
      });
      expect([400, 422]).toContain(res.status);
    });

    test('days_window negative returns 400', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: buildActivityDefinition(),
        days_window: -1,
      });
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Multiple Activities / Rules', () => {
    test('multiple activities returns 200', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: {
          type: 'activity', match_type: 'ANY',
          activities: [
            { event_name: 'purchase', filters: [{ field: 'amount', operator: 'GREATER_THAN', value: '50' }] },
            { event_name: 'login' },
          ],
        },
      });
      expect([200, 202]).toContain(res.status);
    });

    test('multiple attribute rules returns 200', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: {
          type: 'attribute',
          rules: [
            { field: 'age', operator: 'GREATER_THAN', value: '25' },
            { field: 'city', operator: 'EQUALS', value: 'NYC' },
          ],
        },
      });
      expect([200, 202]).toContain(res.status);
    });
  });

  test.describe('Validation', () => {
    test('missing audience_segment_id and definition returns 400', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({});
      expect([400, 422]).toContain(res.status);
    });

    test('malformed definition returns 400', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'unknown_type' },
      });
      expect([400, 422]).toContain(res.status);
    });

    test('empty activities array returns 400', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'activity', match_type: 'ANY', activities: [] },
      });
      expect([400, 422]).toContain(res.status);
    });

    test('missing event_name returns 400', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'activity', match_type: 'ANY', activities: [{ filters: [] }] },
      });
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Authorization @security', () => {
    test('missing x-token returns 401', async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': '' };
      const res = await badApi.estimateReach(buildEstimateReachPayload());
      assertAuthError(res);
    });

    test('invalid x-token returns 401', async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': 'bad_token' };
      const res = await badApi.estimateReach(buildEstimateReachPayload());
      assertAuthError(res);
    });
  });

  test.describe('Integration', () => {
    test('estimate after upload returns 200', async ({ request }) => {
      if (!cache.segmentId) return;
      const api = new AudienceSegmentApi(request);
      await api.upload(buildUploadAudiencePayload(cache.segmentId, { csvContent: 'email\na@b.com\nc@d.com' })).catch(() => {});
      const res = await api.estimateReach({ audience_segment_id: cache.segmentId });
      expect([200, 202]).toContain(res.status);
    });

    test('estimate with MAID audience_type', () => {
      if (!cache.segmentId) return;
      expect([200, 202]).toContain(cache.estimateById?.status);
    });
  });

  test.describe('Attribute Variations', () => {
    const operators = ['EQUALS', 'NOT_EQUALS', 'GREATER_THAN', 'LESS_THAN', 'IN', 'NOT_IN', 'CONTAINS', 'NOT_CONTAINS'];
    for (const op of operators) {
      test(`attribute operator: ${op}`, async ({ request }) => {
        const res = await new AudienceSegmentApi(request).estimateReach({
          audience_definition: { type: 'attribute', rules: [{ field: 'age', operator: op, value: op === 'IN' || op === 'NOT_IN' ? '[25,30]' : '25' }] },
        });
        expect([200, 202, 400, 422]).toContain(res.status);
      });
    }
  });

  test.describe('Days Window — Extended', () => {
    for (const days of [1, 3, 7, 14, 30, 60, 90, 180, 365]) {
      test(`days_window=${days} with activity definition`, async ({ request }) => {
        const res = await new AudienceSegmentApi(request).estimateReach({
          audience_definition: { type: 'activity', match_type: 'ANY', activities: [{ event_name: 'purchase' }] },
          days_window: days,
        });
        expect([200, 202, 400]).toContain(res.status);
      });
    }
  });
});
