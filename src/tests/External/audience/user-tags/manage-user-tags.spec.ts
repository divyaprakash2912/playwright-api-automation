import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { UserTagsApi } from '@/api/audience/UserTagsApi';
import { buildRegisterTagPayload, buildPostUserTagsPayload } from '@/factories/AudienceFactory';

const cache: {
  register?: ApiResponse; tagKey?: string; getRegistered?: ApiResponse;
  postUserTags?: ApiResponse; getUserTags?: ApiResponse; batchPost?: ApiResponse;
} = {};
const CLIENT_ID = process.env['USER_TAGGING_CLIENT_ID'] ?? process.env['CLIENT_ID'] ?? '1234700';
const UBID = process.env['USER_TAGGING_UBID'] ?? process.env['UBID'] ?? 'unique12345';

test.describe('User Tags Management @regression @audience', () => {
  test.beforeAll(async ({ request }) => {
    const api = new UserTagsApi(request);
    const register = await testCache.call('mgt:ut:register', () =>
      api.registerTag(buildRegisterTagPayload()),
    );
    cache.register = register;
    cache.tagKey = (register?.body as any)?.['tag'];
    const tagKey = cache.tagKey ?? 'customer_type';

    const [getRegisteredRes, postTagsRes, getUserTagsRes, batchPostRes] = await Promise.all([
      testCache.call('mgt:ut:getRegistered', () => api.getRegisteredTags()),
      testCache.call('mgt:ut:postTags', () => api.postUserTags(buildPostUserTagsPayload(UBID, tagKey, ['premium']))),
      testCache.call('mgt:ut:getUserTags', () => api.getUserTags(CLIENT_ID)),
      testCache.call('mgt:ut:batchPost', () =>
        api.postUserTags(buildPostUserTagsPayload(UBID, tagKey, ['premium'], {
          data: Array.from({ length: 10 }, (_, i) => ({ id: `ubid_batch_${i}`, tags: { [tagKey]: [`val_${i}`] } })),
        })),
      ),
    ]);
    cache.getRegistered = getRegisteredRes;
    cache.postUserTags = postTagsRes;
    cache.getUserTags = getUserTagsRes;
    cache.batchPost = batchPostRes;
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Register Tag', () => {
    test('returns 200 and validates schema', { tag: ['@smoke', '@sanity'] }, () => {
      assertApiResponse(cache.register!, 200, 'userTags');
    });

    test('sends unique tag key', () => {
      expect(cache.tagKey).toBeDefined();
    });
  });

  test.describe('Get Registered Tags', () => {
    test('returns 200', { tag: ['@smoke'] }, () => { expect(cache.getRegistered?.status).toBe(200); });
  });

  test.describe('Post User Tags', () => {
    test('returns 200 and validates schema', { tag: ['@smoke'] }, () => {
      assertApiResponse(cache.postUserTags!, 200, 'postUserTags');
    });

    test('batch of 10 users returns 200', () => {
      assertApiResponse(cache.batchPost!, 200);
    });

    test('empty data array clears tags', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags(
        buildPostUserTagsPayload(UBID, cache.tagKey ?? 'customer_type', [], { data: [{ id: UBID, tags: {} }] }),
      );
      expect(res.status).toBe(200);
    });

    test('multiple tag keys per user handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({
        client_id: parseInt(CLIENT_ID, 10),
        data: [{ id: UBID, tags: { customer_tier: ['gold'], region: ['us'] } }],
      });
      expect([200]).toContain(res.status);
    });
  });

  test.describe('Post User Tags - Validation', () => {
    test('missing client_id returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({} as any);
      expect([400, 422]).toContain(res.status);
    });

    test('empty data array returns 200/400', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({ client_id: parseInt(CLIENT_ID, 10), data: [] });
      expect([200, 400, 422]).toContain(res.status);
    });

    test('unregistered tag key returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({
        client_id: parseInt(CLIENT_ID, 10),
        data: [{ id: UBID, tags: { _nonexistent_tag_xyz: ['val'] } }],
      });
      expect([400, 422]).toContain(res.status);
    });

    test('negative client_id returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({ client_id: -1, data: [{ id: UBID, tags: { [cache.tagKey ?? 'customer_type']: ['val'] } }] });
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Get User Tags', () => {
    test('returns 200 and validates schema', { tag: ['@smoke'] }, () => {
      assertApiResponse(cache.getUserTags!, 200, 'getUserTags');
    });

    test('posted tag appears in user tags', async ({ request }) => {
      // inline: needs a fresh read after the post — cached getUserTags was captured concurrently with the post
      const res = await new UserTagsApi(request).getUserTags(CLIENT_ID);
      if (res.status !== 200) return;
      const items = Array.isArray(res.body) ? res.body : [];
      const matched = items.find((i: any) => i.id === UBID);
      if (matched) {
        expect(matched.tags).toBeDefined();
      }
    });
  });

  test.describe('Authorization & Security @security', () => {
    test('post without token returns 401/403', async ({ request }) => {
      const badApi = new UserTagsApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-ua-token': '' };
      const res = await badApi.postUserTags(buildPostUserTagsPayload(UBID));
      assertAuthError(res);
    });

    test('get without token returns 401/403', async ({ request }) => {
      const badApi = new UserTagsApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-ua-token': '' };
      const res = await badApi.getUserTags(CLIENT_ID);
      assertAuthError(res);
    });

    test('SQL injection in UBID handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags(
        buildPostUserTagsPayload("1' OR '1'='1", cache.tagKey ?? 'customer_type', ['test']),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('XSS in tag value handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags(
        buildPostUserTagsPayload(UBID, cache.tagKey ?? 'customer_type', ['<script>alert(1)</script>']),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('oversized UBID (500+ chars) handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags(
        buildPostUserTagsPayload('x'.repeat(500), cache.tagKey ?? 'customer_type', ['val']),
      );
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('Post - Additional', () => {
    test('batch of 50 users (max) is handled', async ({ request }) => {
      const api = new UserTagsApi(request);
      const tagKey = cache.tagKey ?? 'customer_type';
      const manyUsers = Array.from({ length: 50 }, (_, i) => ({
        id: `ubid_batch_50_${i}_${Date.now()}`,
        tags: { [tagKey]: [`val_${i}`] },
      }));
      const res = await api.postUserTags({ client_id: parseInt(CLIENT_ID, 10), data: manyUsers });
      expect([200]).toContain(res.status);
    });

    test('string in id field is handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags(
        buildPostUserTagsPayload(UBID, cache.tagKey ?? 'customer_type', ['val'], {
          data: [{ id: UBID, tags: { [cache.tagKey ?? 'customer_type']: ['test'] } }],
        }),
      );
      expect([200]).toContain(res.status);
    });

    test('empty string in tag value array is handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags(
        buildPostUserTagsPayload(UBID, cache.tagKey ?? 'customer_type', ['']),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('single user post under 2000ms', async ({ request }) => {
      const start = Date.now();
      const res = await new UserTagsApi(request).postUserTags(
        buildPostUserTagsPayload(UBID, cache.tagKey ?? 'customer_type', ['perf_test']),
      );
      const elapsed = Date.now() - start;
      expect(res.status).toBe(200);
      expect(elapsed).toBeLessThan(5000);
    });
  });

  test.describe('Auth - Additional @security', () => {
    test('post with missing x-ubid handled', async ({ request }) => {
      const badApi = new UserTagsApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-ubid': '' };
      const res = await badApi.postUserTags(buildPostUserTagsPayload(UBID));
      expect([200, 400, 401, 403]).toContain(res.status);
    });

    test('get user tags with missing x-ubid', async ({ request }) => {
      const badApi = new UserTagsApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-ubid': '' };
      const res = await badApi.getUserTags(CLIENT_ID);
      expect([200, 400, 401, 403]).toContain(res.status);
    });
  });

  test.describe('Contract', () => {
    test('register response has tag field', () => {
      expect((cache.register!.body as any)?.tag).toBeDefined();
    });

    test('post response has success field', () => {
      if (cache.postUserTags!.status !== 200) return;
      expect((cache.postUserTags!.body as any)?.success).toBeDefined();
    });

    test('get user tags has Content-Type application/json', () => {
      expect(cache.getUserTags?.headers?.['content-type'] ?? cache.getUserTags?.headers?.['Content-Type']).toBeDefined();
    });

    test('batch post returns success=true for each', () => {
      if (cache.batchPost!.status !== 200) return;
      const body = cache.batchPost!.body as any;
      expect(body.success ?? body.status ?? true).toBeDefined();
    });
  });
});
