import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { AudienceSegmentApi } from '@/api/audience/AudienceSegmentApi';
import { buildAudienceSegmentPayload, buildUploadAudiencePayload, buildEstimateReachPayload, buildCsvContent, buildActivityDefinition } from '@/factories/AudienceFactory';

const cache: {
  create?: ApiResponse; segmentId?: string; uploadReplace?: ApiResponse; uploadAppend?: ApiResponse;
  estimateById?: ApiResponse; estimateByDef?: ApiResponse; deleteRes?: ApiResponse;
} = {};

test.describe('Audience Segment Upload, Estimate & Delete @regression @audience', () => {
  test.beforeAll(async ({ request }) => {
    const api = new AudienceSegmentApi(request);

    cache.create = await testCache.call('mgmt:seg:create', () =>
      api.create(buildAudienceSegmentPayload()),
    );
    if (cache.create?.status !== 200 && cache.create?.status !== 201) return;
    cache.segmentId = (cache.create!.body as any)?.['segment_id'] ?? (cache.create!.body as any)?.['data']?.['segment_id'];
    if (!cache.segmentId) return;

    const [uploadReplace, uploadAppend] = await Promise.all([
      testCache.call('mgmt:seg:upload-replace', () =>
        api.upload(buildUploadAudiencePayload(cache.segmentId!, { mode: 'REPLACE' })),
      ),
      testCache.call('mgmt:seg:upload-append', () =>
        api.upload(buildUploadAudiencePayload(cache.segmentId!, { mode: 'APPEND' })),
      ),
    ]);
    cache.uploadReplace = uploadReplace;
    cache.uploadAppend = uploadAppend;

    const [estimateById, estimateByDef] = await Promise.all([
      testCache.call('mgmt:seg:estimate-id', () =>
        api.estimateReach(buildEstimateReachPayload({ audience_segment_id: cache.segmentId })),
      ),
      testCache.call('mgmt:seg:estimate-def', () =>
        api.estimateReach({ audience_definition: buildActivityDefinition() }),
      ),
    ]);
    cache.estimateById = estimateById;
    cache.estimateByDef = estimateByDef;

    cache.deleteRes = await testCache.call('mgmt:seg:delete', () => api.delete(cache.segmentId!));
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Create Segment', () => {
    test('returns 200/201', { tag: ['@smoke', '@sanity'] }, () => {
      if (cache.create!.status !== 200 && cache.create!.status !== 201) throw new Error(`Got ${cache.create!.status}`);
    });

    test('matches audienceSegment schema', { tag: ['@contract'] }, () => {
      assertApiResponse(cache.create!, 200, 'audienceSegment');
    });
  });

  test.describe('Upload Segment Data (PUT)', () => {
    test('REPLACE mode returns 200', { tag: ['@smoke', '@sanity'] }, () => {
      expect(cache.uploadReplace?.status).toBe(200);
    });

    test('APPEND mode returns 200', () => {
      expect(cache.uploadAppend?.status).toBe(200);
    });

    test('upload with different audience_type returns 200', async ({ request }) => {
      if (!cache.segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(cache.segmentId!, { audience_type: 'HASHED_EMAIL' }),
      );
      expect([200, 202]).toContain(res.status);
    });

    test('upload matches uploadAudienceSegment schema', { tag: ['@contract'] }, () => {
      assertApiResponse(cache.uploadReplace!, 200, 'uploadAudienceSegment');
    });

    test('large CSV (100 rows) is handled', async ({ request }) => {
      if (!cache.segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(cache.segmentId!, { csvContent: buildCsvContent(100) }),
      );
      expect([200, 202]).toContain(res.status);
    });
  });

  test.describe('Upload Validation & Negative', () => {
    test('upload to non-existent segment returns 400/404', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload('nonexistent-seg-xyz', { audience_type: 'USER_INFO' }),
      );
      expect([400, 404, 422]).toContain(res.status);
    });

    test('upload with invalid mode returns 400', { tag: ['@contract'] }, async ({ request }) => {
      if (!cache.segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(cache.segmentId!, { mode: 'INVALID' as any }),
      );
      expect([400, 422]).toContain(res.status);
    });

    test('upload with empty CSV is handled', { tag: ['@contract'] }, async ({ request }) => {
      if (!cache.segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(cache.segmentId!, { csvContent: '' }),
      );
      expect([400, 422, 200]).toContain(res.status);
    });

    test('upload without auth returns 401', { tag: ['@security'] }, async ({ request }) => {
      if (!cache.segmentId) return;
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': '' };
      const res = await badApi.upload(buildUploadAudiencePayload(cache.segmentId!));
      assertAuthError(res);
    });

    test('upload with CSV formula injection handled', async ({ request }) => {
      if (!cache.segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(cache.segmentId!, { csvContent: 'email\n=CMD|dir\n+SUM(1,1)\n-@SUM(1,1)\n=DDE("cmd","dir",)' }),
      );
      expect([200, 202, 400, 422]).toContain(res.status);
    });

    test('upload with missing audience_type handled', { tag: ['@contract'] }, async ({ request }) => {
      if (!cache.segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(cache.segmentId!, { audience_type: undefined as any }),
      );
      expect([200, 202, 400, 422]).toContain(res.status);
    });
  });

  test.describe('Upload Concurrency', () => {
    test('parallel REPLACE + APPEND is handled', { tag: ['@integration'] }, async ({ request }) => {
      if (!cache.segmentId) return;
      const api = new AudienceSegmentApi(request);
      const res = await Promise.all([
        api.upload(buildUploadAudiencePayload(cache.segmentId, { mode: 'REPLACE', csvContent: buildCsvContent(5, 'email') })),
        api.upload(buildUploadAudiencePayload(cache.segmentId, { mode: 'APPEND', csvContent: buildCsvContent(3, 'email') })),
      ]);
      res.forEach(r => expect([200, 202, 409]).toContain(r.status));
    });

    test('same upload twice is handled', { tag: ['@integration'] }, async ({ request }) => {
      if (!cache.segmentId) return;
      const api = new AudienceSegmentApi(request);
      const csv = buildCsvContent(2, 'email');
      const [r1, r2] = await Promise.all([
        api.upload(buildUploadAudiencePayload(cache.segmentId, { csvContent: csv })),
        api.upload(buildUploadAudiencePayload(cache.segmentId, { csvContent: csv })),
      ]);
      expect([200, 202, 409]).toContain(r1.status);
      expect([200, 202, 409]).toContain(r2.status);
    });
  });

  test.describe('Estimate Reach', () => {
    test('estimate by segment ID returns 200', { tag: ['@smoke', '@sanity'] }, () => {
      expect(cache.estimateById?.status).toBe(200);
    });

    test('estimate by definition returns 200', () => {
      expect(cache.estimateByDef?.status).toBe(200);
    });

    test('estimate matches estimateReach schema', { tag: ['@contract'] }, () => {
      assertApiResponse(cache.estimateById!, 200, 'estimateReach');
    });

    test('estimate with attribute definition returns 200', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'attribute', rules: [{ field: 'age', operator: 'GREATER_THAN', value: '25' }] },
      });
      expect([200, 202]).toContain(res.status);
    });

    test('estimate with days_window boundary (1) returns 200', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'activity', match_type: 'ANY', activities: [{ event_name: 'purchase' }] },
        days_window: 1,
      });
      expect([200, 202]).toContain(res.status);
    });

    test('estimate with days_window max (365) returns 200', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'activity', match_type: 'ANY', activities: [{ event_name: 'purchase' }] },
        days_window: 365,
      });
      expect([200, 202]).toContain(res.status);
    });
  });

  test.describe('Estimate Validation', () => {
    test('estimate with missing definition returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({});
      expect([400, 422]).toContain(res.status);
    });

    test('estimate with malformed definition returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'invalid_type' },
      });
      expect([400, 422]).toContain(res.status);
    });

    test('estimate without auth returns 401', { tag: ['@security'] }, async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': '' };
      const res = await badApi.estimateReach(buildEstimateReachPayload());
      assertAuthError(res);
    });

    test('estimate with zero days_window returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'activity', match_type: 'ANY', activities: [{ event_name: 'purchase' }] },
        days_window: 0,
      });
      expect([400, 422]).toContain(res.status);
    });

    test('estimate with empty activities returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'activity', match_type: 'ANY', activities: [] as any },
      });
      expect([400, 422]).toContain(res.status);
    });

    test('estimate with both segment_id and definition handled', async ({ request }) => {
      if (!cache.segmentId) return;
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_segment_id: cache.segmentId,
        audience_definition: buildActivityDefinition(),
      });
      expect([200, 202, 400, 422]).toContain(res.status);
    });
  });

  test.describe('Delete Segment', () => {
    test('returns 200 or 204', { tag: ['@smoke', '@sanity'] }, () => {
      expect([200, 204]).toContain(cache.deleteRes?.status);
    });

    test('deleted segment returns 400/404 on get', { tag: ['@contract'] }, async ({ request }) => {
      if (!cache.segmentId) return;
      const res = await new AudienceSegmentApi(request).get(cache.segmentId);
      expect([400, 404, 410]).toContain(res.status);
    });

    test('delete returns 401 without auth', { tag: ['@security'] }, async ({ request }) => {
      if (!cache.segmentId) return;
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': '' };
      const res = await badApi.delete(cache.segmentId!);
      assertAuthError(res);
    });

    test('delete non-existent segment returns 400/404', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).delete('nonexistent-delete-id');
      expect([400, 404]).toContain(res.status);
    });

    test('delete with invalid token returns 401', { tag: ['@security'] }, async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': 'bad' };
      const res = await badApi.delete(cache.segmentId ?? 'dummy');
      assertAuthError(res);
    });
  });

  test.describe('Upload Security', () => {
    test('upload with cross-tenant token returns 401/403', { tag: ['@security'] }, async ({ request }) => {
      if (!cache.segmentId) return;
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-retailer-id': '999999' };
      const res = await badApi.upload(buildUploadAudiencePayload(cache.segmentId));
      expect([401, 403, 404]).toContain(res.status);
    });

    test('upload with non-CSV file type handled', { tag: ['@contract'] }, async ({ request }) => {
      if (!cache.segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(cache.segmentId, { csvContent: '{"key":"value"}', audience_type: 'USER_INFO' }),
      );
      expect([200, 202, 400, 422]).toContain(res.status);
    });

    test('upload with missing mode field', { tag: ['@contract'] }, async ({ request }) => {
      if (!cache.segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(cache.segmentId, { mode: undefined as any }),
      );
      expect([200, 202, 400, 422]).toContain(res.status);
    });
  });
});
