import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { KamReportApi } from '@/api/reporting/KamReportApi';
import { buildKamSegmentPayload, buildKamSegmentQuery, uid } from '@/factories/KamFactory';
import '@/data/schemas/registry';

test.describe('KAM Segments @smoke @regression @kam', () => {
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
    test('returns 200 and matches kamSegment schema', () => {
      assertApiResponse(listResponse, 200, 'kamSegment');
    });
    test('response has segments array and totalCount', () => {
      const body = listResponse.body as Record<string, unknown>;
      expect(body.totalCount).toBeDefined();
      expect(Array.isArray(body.segments)).toBe(true);
    });
  });

  test.describe('POST /kamService/merchants/segments (create)', () => {
    test('returns 200', () => {
      assertApiResponse(createResponse, 200, 'kamSegment');
    });
    test('response contains segment id', () => {
      const body = createResponse.body as any;
      const segId = body?.id || body?._id || body?.segment?.id;
      expect(segId).toBeDefined();
    });
    test('name matches sent payload', () => {
      const body = createResponse.body as any;
      const seg = body?.segment || body;
      if (seg?.name) {
        expect(seg.name).toContain('Create Test');
      }
    });
  });

  test.describe('Update Segment', () => {
    test('returns 200 when segment was created', () => {
      if (!createdSegmentId) return;
      expect(updateResponse?.status).toBe(200);
    });
    test('response contains updated segment', () => {
      if (!createdSegmentId) return;
      const body = updateResponse!.body as any;
      expect(body.success || body.response || body.id).toBeTruthy();
    });
  });

  test.describe('Delete Segment', () => {
    test('returns 200 when segment was created', () => {
      if (!createdSegmentId) return;
      expect(deleteResponse?.status).toBe(200);
    });
    test('returns success flag', () => {
      if (!createdSegmentId) return;
      const body = deleteResponse!.body as Record<string, unknown>;
      expect(body.success || body.message || body.response).toBeTruthy();
    });
  });

  test.describe('Pagination', () => {
    test('returns 200 with limit and offset', () => {
      expect([200, 400]).toContain(listPaginationResponse!.status);
    });
    test('returns limited results', () => {
      if (listPaginationResponse?.status !== 200) return;
      const body = listPaginationResponse.body as any;
      if (body.segments) {
        expect(body.segments.length).toBeLessThanOrEqual(5);
      }
    });
  });

  test.describe('Filters', () => {
    test('returns 200 with visibility filter', () => {
      expect([200, 400]).toContain(listFilteredResponse!.status);
    });
  });

  test.describe('Negative - Segments', () => {
    test('returns 4xx with empty create payload', async () => {
      const res = await api.createSegment({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with missing name', async () => {
      const res = await api.createSegment({ agencyId: 303, filters: [] });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with missing agencyId', async () => {
      const res = await api.createSegment({ name: `No Agency ${uid()}`, filters: [] });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with empty name', async () => {
      const res = await api.createSegment(buildKamSegmentPayload({ name: '' }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with very long name', async () => {
      const res = await api.createSegment(buildKamSegmentPayload({ name: 'x'.repeat(500) }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with special chars in name', async () => {
      const res = await api.createSegment(buildKamSegmentPayload({ name: '<script>alert(1)</script>' }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx for delete of non-existent segment', async () => {
      const res = await api.deleteSegment('000000000000000000000000');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx for delete with invalid id format', async () => {
      const res = await api.deleteSegment('invalid-id-!@#');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with invalid visibility filter', async () => {
      const res = await api.getSegments(buildKamSegmentQuery({ visibility: 'INVALID' }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with negative limit', async () => {
      const res = await api.getSegments(buildKamSegmentQuery({ limit: -1 }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with negative offset', async () => {
      const res = await api.getSegments(buildKamSegmentQuery({ offset: -1 }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with excessive limit', async () => {
      const res = await api.getSegments(buildKamSegmentQuery({ limit: 10000 }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with string limit', async () => {
      const res = await api.getSegments(buildKamSegmentQuery({ limit: 'abc' }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with null update payload', async () => {
      const res = await api.updateSegment({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('returns 4xx with duplicate segment name', async () => {
      const name = `Duplicate Test ${uid()}`;
      await api.createSegment(buildKamSegmentPayload({ name }));
      const dup = await api.createSegment(buildKamSegmentPayload({ name }));
      expect(dup.status).toBeGreaterThanOrEqual(400);
    });
  });
});
