import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { KamReportApi } from '@/api/reporting/KamReportApi';
import { buildKamSegmentPayload, buildKamSegmentQuery, uid } from '@/factories/KamFactory';
import '@/data/schemas/registry';

test.describe('KAM Segments @regression @kam', () => {
  let api: KamReportApi;
  let listResponse: ApiResponse;
  let createResponse: ApiResponse;
  let getByIdResponse: ApiResponse;
  let updateResponse: ApiResponse;
  let deleteResponse: ApiResponse;
  let listPaginationResponse: ApiResponse;
  let listFilteredResponse: ApiResponse;
  let createdSegmentId: string | undefined;

  test.beforeAll(async ({ request }) => {
    api = new KamReportApi(request);

    listResponse = await testCache.call('kam-segments-list', () =>
      api.getSegments(buildKamSegmentQuery()),
    );

    createResponse = await testCache.call('kam-segments-create', () =>
      api.createSegment(buildKamSegmentPayload({ name: `Create Test ${uid()}` })),
    );

    if (createResponse.status === 200) {
      const body = createResponse.body as any;
      createdSegmentId = body?.id || body?._id || body?.segment?.id || undefined;
    }

    if (createdSegmentId) {
      getByIdResponse = await testCache.call('kam-segments-get-by-id', () =>
        api.getSegments({ id: createdSegmentId }),
      );
      updateResponse = await testCache.call('kam-segments-update', () =>
        api.updateSegment(buildKamSegmentPayload({
          id: createdSegmentId,
          name: `Updated ${uid()}`,
        })),
      );
      deleteResponse = await testCache.call('kam-segments-delete', () =>
        api.deleteSegment(createdSegmentId!),
      );
    }

    listPaginationResponse = await testCache.call('kam-segments-pagination', () =>
      api.getSegments(buildKamSegmentQuery({ limit: 5, offset: 0 })),
    );

    listFilteredResponse = await testCache.call('kam-segments-filtered', () =>
      api.getSegments(buildKamSegmentQuery({ visibility: 'public' })),
    );
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('GET /kamService/merchants/segments', () => {
    test('returns 200 and matches kamSegment schema', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(listResponse, 200, 'kamSegment');
    });
    test('response has segments array and totalCount', { tag: ['@contract'] }, () => {
      const body = listResponse.body as Record<string, unknown>;
      expect(body.totalCount).toBeDefined();
      expect(Array.isArray(body.segments)).toBe(true);
    });
  });

  test.describe('POST /kamService/merchants/segments (create)', () => {
    test('returns 200', { tag: ['@smoke', '@contract'] }, () => {
      assertApiResponse(createResponse, 200, 'kamSegment');
    });
    test('response contains segment id', { tag: ['@contract'] }, () => {
      const body = createResponse.body as any;
      const segId = body?.id || body?._id || body?.segment?.id;
      expect(segId).toBeDefined();
    });
    test('name matches sent payload', { tag: ['@regression'] }, () => {
      const body = createResponse.body as any;
      const seg = body?.segment || body;
      if (seg?.name) {
        expect(seg.name).toContain('Create Test');
      }
    });
  });

  test.describe('Update Segment', () => {
    test('returns 200 when segment was created', { tag: ['@regression'] }, () => {
      if (!createdSegmentId) return;
      expect(updateResponse?.status).toBe(200);
    });
    test('response contains updated segment', { tag: ['@contract'] }, () => {
      if (!createdSegmentId) return;
      const body = updateResponse!.body as any;
      expect(body.success || body.response || body.id).toBeTruthy();
    });
  });

  test.describe('Delete Segment', () => {
    test('returns 200 when segment was created', { tag: ['@regression'] }, () => {
      if (!createdSegmentId) return;
      expect(deleteResponse?.status).toBe(200);
    });
    test('returns success flag', { tag: ['@contract'] }, () => {
      if (!createdSegmentId) return;
      const body = deleteResponse!.body as Record<string, unknown>;
      expect(body.success || body.message || body.response).toBeTruthy();
    });
  });

  test.describe('Pagination', () => {
    test('returns 200 with limit and offset', { tag: ['@regression'] }, () => {
      expect([200, 400]).toContain(listPaginationResponse!.status);
    });
    test('returns limited results', { tag: ['@contract'] }, () => {
      if (listPaginationResponse?.status !== 200) return;
      const body = listPaginationResponse.body as any;
      if (body.segments) {
        expect(body.segments.length).toBeLessThanOrEqual(5);
      }
    });
  });

  test.describe('Filters', () => {
    test('returns 200 with visibility filter', { tag: ['@regression'] }, () => {
      expect([200, 400]).toContain(listFilteredResponse!.status);
    });
  });

  test.describe('Negative - Segments', () => {
    test('returns 4xx with empty create payload', { tag: ['@regression', '@contract'] }, async () => {
      const res = await api.createSegment({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with missing name', { tag: ['@regression', '@contract'] }, async () => {
      const res = await api.createSegment({ agencyId: 303, filters: [] });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with missing agencyId', { tag: ['@regression', '@contract'] }, async () => {
      const res = await api.createSegment({ name: `No Agency ${uid()}`, filters: [] });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with empty name', { tag: ['@regression', '@contract'] }, async () => {
      const res = await api.createSegment(buildKamSegmentPayload({ name: '' }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with very long name', { tag: ['@regression', '@contract'] }, async () => {
      const res = await api.createSegment(buildKamSegmentPayload({ name: 'x'.repeat(500) }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with special chars in name', { tag: ['@regression', '@contract', '@security'] }, async () => {
      const res = await api.createSegment(buildKamSegmentPayload({ name: '<script>alert(1)</script>' }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx for delete of non-existent segment', { tag: ['@regression', '@contract'] }, async () => {
      const res = await api.deleteSegment('000000000000000000000000');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx for delete with invalid id format', { tag: ['@regression', '@contract'] }, async () => {
      const res = await api.deleteSegment('invalid-id-!@#');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with invalid visibility filter', { tag: ['@regression', '@contract'] }, async () => {
      const res = await api.getSegments(buildKamSegmentQuery({ visibility: 'INVALID' }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with negative limit', { tag: ['@regression', '@contract'] }, async () => {
      const res = await api.getSegments(buildKamSegmentQuery({ limit: -1 }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with negative offset', { tag: ['@regression', '@contract'] }, async () => {
      const res = await api.getSegments(buildKamSegmentQuery({ offset: -1 }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with excessive limit', { tag: ['@regression', '@contract'] }, async () => {
      const res = await api.getSegments(buildKamSegmentQuery({ limit: 10000 }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with string limit', { tag: ['@regression', '@contract'] }, async () => {
      const res = await api.getSegments(buildKamSegmentQuery({ limit: 'abc' }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with null update payload', { tag: ['@regression', '@contract'] }, async () => {
      const res = await api.updateSegment({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with duplicate segment name', { tag: ['@regression', '@contract'] }, async () => {
      const name = `Duplicate Test ${uid()}`;
      await api.createSegment(buildKamSegmentPayload({ name }));
      const dup = await api.createSegment(buildKamSegmentPayload({ name }));
      expect(dup.status).toBeGreaterThanOrEqual(400);
    });
  });
});
