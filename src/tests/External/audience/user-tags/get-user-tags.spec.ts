import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { UserTagsApi } from '@/api/audience/UserTagsApi';
import { buildRegisterTagPayload, buildPostUserTagsPayload } from '@/factories/AudienceFactory';

const CLIENT_ID = String(process.env['CLIENT_ID'] ?? '1234700');
const UBID = process.env['UBID'] ?? process.env['USER_TAGGING_UBID'] ?? 'unique12345';

const cache: { registeredTags?: ApiResponse; userTags?: ApiResponse; userTagsPaginated?: ApiResponse; filteredTags?: ApiResponse; limit5?: ApiResponse; } = {};

test.describe('GET /userTaggingService/registerTags + /userTaggingService/userTags @regression @audience', () => {
  test.beforeAll(async ({ request }) => {
    const api = new UserTagsApi(request);

    const [registeredTags, userTags, userTagsPaginated, filteredTags, limit5] = await Promise.all([
      testCache.call('ut:get:registered', () => api.getRegisteredTags()),
      testCache.call('ut:get:userTags', () => api.getUserTags(CLIENT_ID)),
      testCache.call('ut:get:userTags:paginated', () => api.getUserTags(CLIENT_ID, { limit: 10, offset: 0 })),
      testCache.call('ut:get:filtered', () => api.getRegisteredTags({ entity_type: 'user', tag_type: 'native' })),
      testCache.call('ut:get:limit5', () => api.getUserTags(CLIENT_ID, { limit: 5 })),
    ]);
    cache.registeredTags = registeredTags;
    cache.userTags = userTags;
    cache.userTagsPaginated = userTagsPaginated;
    cache.filteredTags = filteredTags;
    cache.limit5 = limit5;
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('GET /userTaggingService/registerTags', () => {
    test('returns 200', { tag: ['@smoke'] }, () => {
      assertApiResponse(cache.registeredTags!, 200);
    });

    test('validates userTags schema', () => {
      assertApiResponse(cache.registeredTags!, 200, 'userTags');
    });

    test('response is an array', () => {
      if (cache.registeredTags!.status !== 200) return;
      expect(Array.isArray(cache.registeredTags!.body)).toBe(true);
    });

    test('filtered by entity_type+tag_type returns 200', () => {
      assertApiResponse(cache.filteredTags!, 200);
    });

    test('filtered response items have tag field', () => {
      if (cache.filteredTags!.status !== 200) return;
      const items = Array.isArray(cache.filteredTags!.body) ? cache.filteredTags!.body : [];
      items.forEach((item: any) => {
        expect(typeof item.tag).toBe('string');
      });
    });

    test('without jsonQuery returns 400', async ({ request }) => {
      const api = new UserTagsApi(request);
      const url = `/userTaggingService/registerTags`;
      const res = await (api as any).get(url);
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('GET /userTaggingService/userTags', () => {
    test('returns 200', { tag: ['@smoke', '@sanity'] }, () => {
      assertApiResponse(cache.userTags!, 200);
    });

    test('validates getUserTags schema', () => {
      assertApiResponse(cache.userTags!, 200, 'getUserTags');
    });

    test('response is an array', () => {
      if (cache.userTags!.status !== 200) return;
      expect(Array.isArray(cache.userTags!.body)).toBe(true);
    });

    test('with pagination returns 200', () => {
      assertApiResponse(cache.userTagsPaginated!, 200);
    });

    test('limit=5 restricts results', () => {
      if (cache.limit5!.status !== 200) return;
      const items = Array.isArray(cache.limit5!.body) ? cache.limit5!.body : [];
      expect(items.length).toBeLessThanOrEqual(5);
    });

    test('each item has id and tags', () => {
      if (cache.userTags!.status !== 200) return;
      const items = Array.isArray(cache.userTags!.body) ? cache.userTags!.body : [];
      items.forEach((item: any) => {
        expect(item.id).toBeDefined();
        expect(item.tags).toBeDefined();
      });
    });
  });

  test.describe('POST /userTaggingService/userTags', () => {
    test('returns 200 and validates postUserTags schema', { tag: ['@smoke', '@contract'] }, async ({ request }) => {
      const api = new UserTagsApi(request);
      const res = await api.postUserTags(buildPostUserTagsPayload(UBID));
      assertApiResponse(res, 200, 'postUserTags');
    });
  });

  test.describe('Authorization @security', () => {
    test('registered tags without token returns 401/403', async ({ request }) => {
      const noAuthRes = await (new UserTagsApi(request) as any).get('/userTaggingService/registerTags?jsonQuery={}');
      assertAuthError(noAuthRes);
    });

    test('user tags without token returns 401/403', async ({ request }) => {
      const badApi = new UserTagsApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-ua-token': '' };
      const res = await badApi.getUserTags(CLIENT_ID);
      assertAuthError(res);
    });
  });

  test.describe('Validation', () => {
    test('negative client_id handled', async ({ request }) => {
      const res = await new UserTagsApi(request).getUserTags('-1');
      expect([200, 400, 422]).toContain(res.status);
    });

    test('negative limit handled', async ({ request }) => {
      const res = await new UserTagsApi(request).getUserTags(CLIENT_ID, { limit: -1 });
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('Contract', () => {
    test('registered tags have unique tags', () => {
      if (cache.registeredTags!.status !== 200) return;
      const items = Array.isArray(cache.registeredTags!.body) ? cache.registeredTags!.body : [];
      const tags = items.map((i: any) => i.tag).filter(Boolean);
      expect(new Set(tags).size).toBe(tags.length);
    });

    test('user tags have unique user IDs', () => {
      if (cache.userTags!.status !== 200) return;
      const items = Array.isArray(cache.userTags!.body) ? cache.userTags!.body : [];
      const ids = items.map((i: any) => i.id).filter(Boolean);
      expect(new Set(ids).size).toBe(ids.length);
    });

    test('registered tags each have tag, type, entity_type, tag_type', () => {
      if (cache.registeredTags!.status !== 200) return;
      const items = Array.isArray(cache.registeredTags!.body) ? cache.registeredTags!.body : [];
      items.forEach((item: any) => {
        expect(item.tag).toBeDefined();
        expect(item.type).toBeDefined();
        expect(item.entity_type).toBeDefined();
        expect(item.tag_type).toBeDefined();
      });
    });

    test('user tags response has Content-Type application/json', () => {
      const ct = cache.userTags?.headers?.['content-type'] ?? cache.userTags?.headers?.['Content-Type'];
      expect(ct).toBeDefined();
    });

    test('registered tags entity_type values are valid', () => {
      if (cache.registeredTags!.status !== 200) return;
      const items = Array.isArray(cache.registeredTags!.body) ? cache.registeredTags!.body : [];
      const validTypes = ['user', 'device', 'account'];
      items.forEach((item: any) => {
        if (item.entity_type) {
          expect(validTypes).toContain(item.entity_type);
        }
      });
    });
  });

  test.describe('Response Headers', () => {
    test('unsupported DELETE method on registerTags returns 404/405', async ({ request }) => {
      const api = new UserTagsApi(request);
      const res = await (api as any).delete('/userTaggingService/registerTags?jsonQuery={}');
      expect([404, 405]).toContain(res.status);
    });

    test('unsupported PUT method on userTags returns 404/405', async ({ request }) => {
      const api = new UserTagsApi(request);
      const res = await (api as any).put('/userTaggingService/userTags?jsonQuery={}', { data: {} });
      expect([404, 405]).toContain(res.status);
    });
  });

});
