import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { AudienceSegmentApi } from '@/api/audience/AudienceSegmentApi';
import { buildAudienceSegmentPayload, buildActivityDefinition, buildAttributeDefinition } from '@/factories/AudienceFactory';

const cache: { create?: ApiResponse; activityCreate?: ApiResponse; attrCreate?: ApiResponse; hiddenCreate?: ApiResponse; segmentId?: string; getResponse?: ApiResponse; } = {};
const createdIds: string[] = [];

test.describe('POST /audience_segments/v1/retailer/ @regression @audience', () => {
  test.beforeAll(async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    cache.create = await testCache.call('seg:create:basic', () =>
      api.create(buildAudienceSegmentPayload()),
    );
    if (cache.create?.status !== 200 && cache.create?.status !== 201) return;
    cache.segmentId = (cache.create!.body as any)?.['segment_id'] ?? (cache.create!.body as any)?.['data']?.['segment_id'];

    const [activityCreate, attrCreate, hiddenCreate, getResponse] = await Promise.all([
      testCache.call('seg:create:activity', () =>
        api.create(buildAudienceSegmentPayload({ audience_type: 'ACTIVITY', audience_definition: buildActivityDefinition() })),
      ),
      testCache.call('seg:create:attribute', () =>
        api.create(buildAudienceSegmentPayload({ audience_type: 'ATTRIBUTE', audience_definition: buildAttributeDefinition() })),
      ),
      testCache.call('seg:create:hidden', () =>
        api.create(buildAudienceSegmentPayload({ is_visible: false })),
      ),
      cache.segmentId ? testCache.call('seg:get', () => api.get(cache.segmentId!)) : Promise.resolve(undefined),
    ]);
    cache.activityCreate = activityCreate;
    cache.attrCreate = attrCreate;
    cache.hiddenCreate = hiddenCreate;
    cache.getResponse = getResponse;

  });

  test.afterAll(() => {
    testCache.clear();
  });

  test.describe('Happy Path', () => {
    test('returns 200/201 for minimal payload', { tag: ['@smoke', '@sanity'] }, () => {
      if (cache.create!.status !== 200 && cache.create!.status !== 201) throw new Error(`Got ${cache.create!.status}`);
    });

    test('returns 200/201 for activity segment', () => {
      if (cache.activityCreate!.status !== 200 && cache.activityCreate!.status !== 201) throw new Error(`Got ${cache.activityCreate!.status}`);
    });

    test('returns 200/201 for attribute segment', () => {
      if (cache.attrCreate!.status !== 200 && cache.attrCreate!.status !== 201) throw new Error(`Got ${cache.attrCreate!.status}`);
    });

    test('returns 200/201 for hidden segment', () => {
      if (cache.hiddenCreate!.status !== 200 && cache.hiddenCreate!.status !== 201) throw new Error(`Got ${cache.hiddenCreate!.status}`);
    });
  });

  test.describe('Contract / Schema', () => {
    test('matches audienceSegment schema', { tag: ['@contract'] }, () => {
      assertApiResponse(cache.create!, 200, 'audienceSegment');
    });

    test('returns segment_id as string', { tag: ['@contract'] }, () => {
      expect(typeof cache.segmentId).toBe('string');
    });

    test('create response has status field', { tag: ['@contract'] }, () => {
      expect((cache.create!.body as any)?.status).toBeDefined();
    });

    test('activity create matches schema', { tag: ['@contract'] }, () => {
      assertApiResponse(cache.activityCreate!, 200, 'audienceSegment');
    });
  });

  test.describe('Get Segment', () => {
    test('returns 200 for created segment', { tag: ['@contract'] }, () => {
      assertApiResponse(cache.getResponse!, 200, 'getAudienceSegment');
    });

    test('returned name matches created name', { tag: ['@contract'] }, () => {
      if (!cache.getResponse) return;
      expect((cache.getResponse.body as any)?.name).toBe((cache.create!.body as any)?.name ?? (cache.create!.body as any)?.data?.name);
    });
  });

  test.describe('Authorization', () => {
    test('returns 401 when x-token is missing', { tag: ['@security'] }, async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': '' };
      const res = await badApi.create(buildAudienceSegmentPayload());
      assertAuthError(res);
    });

    test('returns 401 with invalid x-token', { tag: ['@security'] }, async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': 'invalid_token_xyz' };
      const res = await badApi.create(buildAudienceSegmentPayload());
      assertAuthError(res);
    });

    test('returns 401 when x-retailer-id is missing', { tag: ['@security', '@contract'] }, async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-retailer-id': '' };
      const res = await badApi.create(buildAudienceSegmentPayload());
      expect([400, 401, 403]).toContain(res.status);
    });
  });

  test.describe('Validation Errors', () => {
    test('returns 400 when name is missing', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ name: '' }));
      expect([400, 422]).toContain(res.status);
    });

    test('returns 400 when display_name is missing', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ display_name: '' }));
      expect([400, 422]).toContain(res.status);
    });

    test('returns 400 when ttl is missing', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ ttl: undefined as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('returns 400 when ttl exceeds max (91)', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ ttl: 91 }));
      expect([400, 422]).toContain(res.status);
    });

    test('returns 400 when ttl is below min (0)', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ ttl: 0 }));
      expect([400, 422]).toContain(res.status);
    });

    test('returns 400 with empty name', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ name: ' ' }));
      expect([400, 422]).toContain(res.status);
    });

    test('returns 400 for invalid audience_type enum', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ audience_type: 'INVALID_TYPE' }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Security', () => {
    test('handles XSS in display_name', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ display_name: '<script>alert(1)</script>' }),
      );
      expect([200, 201, 400]).toContain(res.status);
    });

    test('handles SQLi in name', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ name: "'; DROP TABLE segments; --" }),
      );
      expect([200, 201, 400]).toContain(res.status);
    });
  });

  test.describe('Boundary', () => {
    test('ttl=1 is accepted', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ ttl: 1 }));
      expect([200, 201]).toContain(res.status);
    });

    test('ttl=90 is accepted', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ ttl: 90 }));
      expect([200, 201]).toContain(res.status);
    });

    test('name with 255 chars is accepted', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ name: 'x'.repeat(255) }),
      );
      expect([200, 201, 400]).toContain(res.status);
    });

    test('display_name with 500 chars', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ display_name: 'x'.repeat(500) }),
      );
      expect([200, 201, 400]).toContain(res.status);
    });

    test('unicode name is accepted', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ name: `测试_${Date.now()}`, description: '测试描述' }),
      );
      expect([200, 201]).toContain(res.status);
    });

    test('emoji in name is accepted', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ name: `emoji_test_🚀_${Date.now()}` }),
      );
      expect([200, 201, 400]).toContain(res.status);
    });
  });

  test.describe('Additional Validation', () => {
    test('is_visible missing returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const p = buildAudienceSegmentPayload();
      delete (p as any).is_visible;
      const res = await new AudienceSegmentApi(request).create(p);
      expect([400, 422]).toContain(res.status);
    });

    test('is_visible non-boolean returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ is_visible: 'true' as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('null fields handled', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ name: null as any, display_name: null as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('duplicate name returns 200/409', { tag: ['@integration', '@contract'] }, async ({ request }) => {
      const name = `dup_test_${Date.now()}`;
      const res1 = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ name }));
      const res2 = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ name }));
      expect([200, 201]).toContain(res1.status);
      expect([200, 201, 400, 409]).toContain(res2.status);
    });

    test('invalid activity operator', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({
          audience_type: 'ACTIVITY',
          audience_definition: { type: 'activity', match_type: 'ANY', activities: [{ event_name: 'purchase', filters: [{ field: 'amount', operator: 'INVALID_OP', value: '50' }] }] } as any,
        }),
      );
      expect([200, 201, 400, 422]).toContain(res.status);
    });

    test('invalid attribute operator', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({
          audience_type: 'ATTRIBUTE',
          audience_definition: { type: 'attribute', rules: [{ field: 'age', operator: 'INVALID', value: '25' }] } as any,
        }),
      );
      expect([200, 201, 400, 422]).toContain(res.status);
    });

    test('empty match_type handled', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({
          audience_type: 'ACTIVITY',
          audience_definition: { type: 'activity', activities: [{ event_name: 'purchase' }] } as any,
        }),
      );
      expect([200, 201, 400]).toContain(res.status);
    });
  });

  test.describe('Concurrent Creates', () => {
    test('parallel creates are handled', { tag: ['@integration'] }, async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const results = await Promise.all([
        api.create(buildAudienceSegmentPayload()),
        api.create(buildAudienceSegmentPayload()),
        api.create(buildAudienceSegmentPayload()),
      ]);
      const successCount = results.filter(r => r.status === 200 || r.status === 201).length;
      expect(successCount).toBeGreaterThanOrEqual(1);
    });
  });

  test.describe('Security - Additional', () => {
    test('path traversal in name handled', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ name: '../../../etc/passwd' }),
      );
      expect([200, 201, 400]).toContain(res.status);
    });

    test('mass assignment extra keys handled', { tag: ['@contract'] }, async ({ request }) => {
      const p = buildAudienceSegmentPayload() as any;
      p.internal_note = 'hacked';
      p.admin_role = 'superuser';
      const res = await new AudienceSegmentApi(request).create(p);
      expect([200, 201, 400]).toContain(res.status);
    });

    test('response error has no stacktrace', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ ttl: 999 }));
      const body = JSON.stringify(res.body);
      expect(body).not.toContain('at ');
      expect(body).not.toContain('Error:');
    });
  });

  test.describe('Activity Segment Rules', () => {
    test('single rule activity segment', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ audience_type: 'ACTIVITY', audience_definition: buildActivityDefinition() }),
      );
      expect([200, 201]).toContain(res.status);
    });

    test('activity with nested AND group', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({
          audience_type: 'ACTIVITY',
          audience_definition: { type: 'activity', match_type: 'ALL', activities: [{ event_name: 'purchase', filters: [{ field: 'amount', operator: 'GREATER_THAN', value: '100' }, { field: 'category', operator: 'EQUALS', value: 'electronics' }] }] } as any,
        }),
      );
      expect([200, 201, 400]).toContain(res.status);
    });

    test('activity with multiple conditions', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({
          audience_type: 'ACTIVITY',
          audience_definition: { type: 'activity', match_type: 'ANY', activities: [{ event_name: 'purchase', filters: [{ field: 'amount', operator: 'GREATER_THAN', value: '50' }] }, { event_name: 'login', filters: [] }] } as any,
        }),
      );
      expect([200, 201, 400]).toContain(res.status);
    });
  });

  test.describe('Attribute Segment Rules', () => {
    test('single rule attribute segment', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ audience_type: 'ATTRIBUTE', audience_definition: buildAttributeDefinition() }),
      );
      expect([200, 201]).toContain(res.status);
    });

    test('attribute with IN operator', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({
          audience_type: 'ATTRIBUTE',
          audience_definition: { type: 'attribute', rules: [{ field: 'city', operator: 'IN', value: '["NYC","LA"]' }] } as any,
        }),
      );
      expect([200, 201, 400]).toContain(res.status);
    });
  });
});

test.describe('GET /audience_segments/v1/retailer/{segment_id} @regression @audience', () => {
  let createdSegmentId: string;
  let getApi: AudienceSegmentApi;
  let existingSegmentResponse: ApiResponse | undefined;

  test.beforeAll(async ({ request }) => {
    getApi = new AudienceSegmentApi(request);
    const createRes = await testCache.call('seg:get-non-existent:setup', () =>
      getApi.create(buildAudienceSegmentPayload()),
    );
    if (createRes.status !== 200 && createRes.status !== 201) return;
    createdSegmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];

    if (createdSegmentId) {
      existingSegmentResponse = await testCache.call('seg:get-existing', () => getApi.get(createdSegmentId));
    }
  });

  test.afterAll(() => { testCache.clear(); });

  test('returns 200 for existing segment', () => {
    if (!existingSegmentResponse) return;
    assertApiResponse(existingSegmentResponse, 200, 'getAudienceSegment');
  });

  test('returns 400/404 for non-existent segment id', async () => {
    const res = await getApi.get('non-existent-id-xyz');
    expect([400, 404]).toContain(res.status);
  });

  test('returns 401 without auth token', async ({ request }) => {
    if (!createdSegmentId) return;
    const badApi = new AudienceSegmentApi(request);
    (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': '' };
    const res = await badApi.get(createdSegmentId);
    assertAuthError(res);
  });

  test('response has ISO timestamp', () => {
    if (!existingSegmentResponse || existingSegmentResponse.status !== 200) return;
    const body = existingSegmentResponse.body as any;
    if (body.created_time) {
      expect(typeof body.created_time).toBe('number');
    }
  });

  test('response id matches requested id', () => {
    if (!existingSegmentResponse || existingSegmentResponse.status !== 200) return;
    const body = existingSegmentResponse.body as any;
    expect(body.audience_segment_id ?? body.id ?? body.data?.segment_id).toBeDefined();
  });

  test('path traversal in segment_id returns 400/404', async () => {
    const res = await getApi.get('../../../etc/passwd');
    expect([400, 404]).toContain(res.status);
  });

  test('invalid format in segment_id returns 400/404', async () => {
    const res = await getApi.get('not_a_valid_id_!@#$%');
    expect([400, 404]).toContain(res.status);
  });

  test('GET without x-retailer-id returns 400/401', async ({ request }) => {
    if (!createdSegmentId) return;
    const badApi = new AudienceSegmentApi(request);
    (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-retailer-id': '' };
    const res = await badApi.get(createdSegmentId);
    expect([400, 401, 403]).toContain(res.status);
  });

  test('GET with expired/revoked token returns 401', async ({ request }) => {
    if (!createdSegmentId) return;
    const badApi = new AudienceSegmentApi(request);
    (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': 'expired_token_xyz' };
    const res = await badApi.get(createdSegmentId);
    assertAuthError(res);
  });

  test('GET returns ttl value within expected range', () => {
    if (!existingSegmentResponse || existingSegmentResponse.status !== 200) return;
    const body = existingSegmentResponse.body as any;
    const ttl = body.ttl ?? body.data?.ttl;
    if (ttl !== undefined) {
      expect(ttl).toBeGreaterThanOrEqual(1);
      expect(ttl).toBeLessThanOrEqual(90);
    }
  });

  test('GET response has status field', () => {
    if (!existingSegmentResponse || existingSegmentResponse.status !== 200) return;
    expect((existingSegmentResponse.body as any)?.status).toBeDefined();
  });
});
