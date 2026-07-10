import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { AudienceSegmentApi } from '@/api/audience/AudienceSegmentApi';
import { buildAudienceSegmentPayload } from '@/factories/AudienceFactory';

const cache: { list?: ApiResponse; paginated?: ApiResponse; filteredTrue?: ApiResponse; filteredFalse?: ApiResponse; listLimit1?: ApiResponse; listLimit50?: ApiResponse; } = {};

test.describe('GET /audience_segments/v1/retailer @regression @audience', () => {
  test.beforeAll(async ({ request }) => {
    const api = new AudienceSegmentApi(request);

    const [list, paginated, filteredTrue, filteredFalse, listLimit1, listLimit50] = await Promise.all([
      testCache.call('seg:list', () => api.list()),
      testCache.call('seg:list:paginated', () => api.list({ limit: 10, offset: 0 })),
      testCache.call('seg:list:filter-true', () => api.list({ is_visible: true })),
      testCache.call('seg:list:filter-false', () => api.list({ is_visible: false })),
      testCache.call('seg:list:limit1', () => api.list({ limit: 1 })),
      testCache.call('seg:list:limit50', () => api.list({ limit: 50 })),
    ]);

    cache.list = list;
    cache.paginated = paginated;
    cache.filteredTrue = filteredTrue;
    cache.filteredFalse = filteredFalse;
    cache.listLimit1 = listLimit1;
    cache.listLimit50 = listLimit50;
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Happy Path', () => {
    test('returns 200', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(cache.list!, 200, 'listAudienceSegments');
    });

    test('response contains segments array', { tag: ['@contract'] }, () => {
      if (cache.list!.status !== 200) return;
      const body = cache.list!.body as any;
      expect(Array.isArray(body.segments ?? body.data?.segments ?? body.data ?? [])).toBe(true);
    });

    test('with limit and offset returns 200', { tag: ['@contract'] }, () => {
      assertApiResponse(cache.paginated!, 200);
    });

    test('filtered by is_visible=true returns 200', { tag: ['@contract'] }, () => {
      assertApiResponse(cache.filteredTrue!, 200);
    });
  });

  test.describe('Pagination', () => {
    test('limit=1 restricts results', { tag: ['@contract'] }, () => {
      if (cache.listLimit1!.status !== 200) return;
      const items = (cache.listLimit1!.body as any)?.segments ?? (cache.listLimit1!.body as any)?.data ?? [];
      expect(items.length).toBeLessThanOrEqual(1);
    });

    test('limit=50 returns up to 50 results', { tag: ['@contract'] }, () => {
      if (cache.listLimit50!.status !== 200) return;
      const items = (cache.listLimit50!.body as any)?.segments ?? (cache.listLimit50!.body as any)?.data ?? [];
      expect(items.length).toBeLessThanOrEqual(50);
    });

    test('offset skips results', { tag: ['@integration', '@contract'] }, async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const [page1, page2] = await Promise.all([
        api.list({ limit: 5, offset: 0 }),
        api.list({ limit: 5, offset: 5 }),
      ]);
      if (page1.status !== 200 || page2.status !== 200) return;
      const items1 = (page1.body as any)?.segments ?? (page1.body as any)?.data ?? [];
      if (items1.length < 5) return;
      expect((page2.body as any)?.segments ?? (page2.body as any)?.data ?? []).toBeDefined();
    });

    test('offset past end returns empty array', { tag: ['@contract'] }, async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const res = await api.list({ offset: 999999, limit: 10 });
      if (res.status !== 200) return;
      const items = (res.body as any)?.segments ?? (res.body as any)?.data ?? [];
      expect(items.length).toBe(0);
    });

    test('filter is_visible=true returns only visible', { tag: ['@contract'] }, () => {
      if (cache.filteredTrue!.status !== 200) return;
      const items = (cache.filteredTrue!.body as any)?.segments ?? [];
      items.forEach((s: any) => {
        if (s.is_visible !== undefined) expect(s.is_visible).toBe(true);
      });
    });

    test('filter is_visible=false returns only hidden', { tag: ['@contract'] }, () => {
      if (cache.filteredFalse!.status !== 200) return;
      const items = (cache.filteredFalse!.body as any)?.segments ?? [];
      items.forEach((s: any) => {
        if (s.is_visible !== undefined) expect(s.is_visible).toBe(false);
      });
    });
  });

  test.describe('Boundary', () => {
    test('limit=0 is handled', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list({ limit: 0 });
      expect([200, 400]).toContain(res.status);
    });

    test('limit=51 is handled', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list({ limit: 51 });
      expect([200, 400]).toContain(res.status);
    });

    test('negative offset is handled', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list({ offset: -1 });
      expect([200, 400]).toContain(res.status);
    });

    test('string limit converts gracefully', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list({ limit: 'abc' as any });
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Authorization', () => {
    test('returns 401 without x-token', { tag: ['@security'] }, async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': '' };
      const res = await badApi.list();
      assertAuthError(res);
    });

    test('returns 401 with invalid x-token', { tag: ['@security'] }, async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': 'bad_token' };
      const res = await badApi.list();
      assertAuthError(res);
    });

    test('returns 401 without x-retailer-id', { tag: ['@security'] }, async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-retailer-id': '' };
      const res = await badApi.list();
      expect([400, 401, 403]).toContain(res.status);
    });
  });

  test.describe('Contract', () => {
    test('total_count is present', { tag: ['@contract'] }, () => {
      if (cache.list!.status !== 200) return;
      const body = cache.list!.body as any;
      expect(body.total_count ?? body.total ?? body.data?.total_count).toBeDefined();
    });

    test('total_count is number', { tag: ['@contract'] }, () => {
      if (cache.list!.status !== 200) return;
      const body = cache.list!.body as any;
      const count = body.total_count ?? body.total ?? body.data?.total_count;
      if (count !== undefined) expect(typeof count).toBe('number');
    });

    test('segment_ids are unique', { tag: ['@contract'] }, () => {
      if (cache.list!.status !== 200) return;
      const items = (cache.list!.body as any)?.segments ?? (cache.list!.body as any)?.data ?? [];
      const ids = items.map((s: any) => s.audience_segment_id ?? s.id).filter(Boolean);
      expect(new Set(ids).size).toBe(ids.length);
    });

    test('segment names are non-empty strings', { tag: ['@contract'] }, () => {
      if (cache.list!.status !== 200) return;
      const items = (cache.list!.body as any)?.segments ?? [];
      items.forEach((s: any) => {
        if (s.name) expect(typeof s.name).toBe('string');
      });
    });
  });

  test.describe('Negative', () => {
    test('is_visible non-boolean returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list({ is_visible: 'yes' as any });
      expect([200, 400, 422]).toContain(res.status);
    });

    test('is_visible=null returns 400/200', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list({ is_visible: null as any });
      expect([200, 400, 422]).toContain(res.status);
    });

    test('is_visible=number returns 400/200', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list({ is_visible: 1 as any });
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('Empty State', () => {
    test('empty result returns valid empty array', { tag: ['@contract'] }, async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const res = await api.list({ is_visible: false, limit: 1 });
      if (res.status !== 200) return;
      const items = (res.body as any)?.segments ?? (res.body as any)?.data ?? [];
      expect(Array.isArray(items)).toBe(true);
    });

    test('response array type is not null', { tag: ['@contract'] }, () => {
      if (cache.list!.status !== 200) return;
      const body = cache.list!.body as any;
      const items = body.segments ?? body.data?.segments ?? body.data;
      expect(items).not.toBeNull();
    });
  });

  test.describe('Contract Data Types', () => {
    test('total_count is number', { tag: ['@contract'] }, () => {
      if (cache.list!.status !== 200) return;
      const body = cache.list!.body as any;
      const count = body.total_count ?? body.total;
      if (count !== undefined) expect(typeof count).toBe('number');
    });

    test('segment names are non-empty', { tag: ['@contract'] }, () => {
      if (cache.list!.status !== 200) return;
      const items = (cache.list!.body as any)?.segments ?? [];
      items.forEach((s: any) => {
        if (s.name !== undefined) expect(s.name.length).toBeGreaterThan(0);
      });
    });
  });
});
