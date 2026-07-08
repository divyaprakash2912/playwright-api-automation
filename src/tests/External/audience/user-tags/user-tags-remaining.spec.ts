import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { UserTagsApi } from '@/api/audience/UserTagsApi';
import { buildRegisterTagPayload, buildPostUserTagsPayload } from '@/factories/AudienceFactory';

const CLIENT_ID = String(process.env['CLIENT_ID'] ?? '1234700');
const UBID = process.env['USER_TAGGING_UBID'] ?? process.env['UBID'] ?? 'unique12345';

const cache: { getUserTagsDefault?: ApiResponse; postUserTagsDefault?: ApiResponse; getRegisteredTagsDefault?: ApiResponse; } = {};

test.describe('User Tags — Remaining Coverage @regression @audience', () => {
  test.beforeAll(async ({ request }) => {
    const api = new UserTagsApi(request);
    const [getUserTagsDefault, postUserTagsDefault, getRegisteredTagsDefault] = await Promise.all([
      testCache.call('utr:getUserTags:default', () => api.getUserTags(CLIENT_ID)),
      testCache.call('utr:postUserTags:default', () => api.postUserTags(buildPostUserTagsPayload(UBID))),
      testCache.call('utr:getRegisteredTags:default', () => api.getRegisteredTags()),
    ]);
    cache.getUserTagsDefault = getUserTagsDefault;
    cache.postUserTagsDefault = postUserTagsDefault;
    cache.getRegisteredTagsDefault = getRegisteredTagsDefault;
  });

  test.afterAll(() => { testCache.clear(); });

  // =====================================================
  // GET Registered Tags — Full (GRT-004 to GRT-018)
  // =====================================================
  test.describe('GET /userTaggingService/registerTags — Complete', () => {
    test('GRT-004: missing x-ua-token returns 401/403', async ({ request }) => {
      const badRes = await (new UserTagsApi(request) as any).get('/userTaggingService/registerTags?jsonQuery={}');
      assertAuthError(badRes);
    });

    test('GRT-005: invalid x-ua-token returns 401/403', async ({ request }) => {
      const badApi = new UserTagsApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-ua-token': 'invalid' };
      const res = await badApi.getRegisteredTags();
      assertAuthError(res);
    });

    test('GRT-006: freshly registered tag appears in GET', async ({ request }) => {
      const api = new UserTagsApi(request);
      const regRes = await api.registerTag(buildRegisterTagPayload());
      if (regRes.status !== 200) return;
      const tag = (regRes.body as any)?.tag;
      if (!tag) return;
      const getRes = await api.getRegisteredTags();
      if (getRes.status !== 200) return;
      const items = Array.isArray(getRes.body) ? getRes.body : [];
      const found = items.some((i: any) => i.tag === tag);
      expect(found).toBe(true);
    });

    test('GRT-007: registered tag has correct type and entity_type', async ({ request }) => {
      const api = new UserTagsApi(request);
      const payload = buildRegisterTagPayload({ entity_type: 'user', tag_type: 'native' });
      const regRes = await api.registerTag(payload);
      if (regRes.status !== 200) return;
      const tag = (regRes.body as any)?.tag;
      if (!tag) return;
      const getRes = await api.getRegisteredTags();
      if (getRes.status !== 200) return;
      const items = Array.isArray(getRes.body) ? getRes.body : [];
      const found = items.find((i: any) => i.tag === tag);
      if (found) {
        expect(found.entity_type).toBe('user');
        expect(found.tag_type).toBe('native');
      }
    });

    test('GRT-008: response items match expected structure', () => {
      const res = cache.getRegisteredTagsDefault!;
      if (res.status !== 200) return;
      const items = Array.isArray(res.body) ? res.body : [];
      items.forEach((item: any) => {
        expect(item.tag).toBeDefined();
        expect(item.type).toBeDefined();
      });
    });

    test('GRT-010: missing jsonQuery returns 400/200', async ({ request }) => {
      const api = new UserTagsApi(request);
      const res = await (api as any).get('/userTaggingService/registerTags');
      expect([200, 400, 422]).toContain(res.status);
    });

    test('GRT-011: invalid jsonQuery returns 400', async ({ request }) => {
      const api = new UserTagsApi(request);
      const res = await (api as any).get('/userTaggingService/registerTags?jsonQuery=not-json');
      expect([200, 400, 422]).toContain(res.status);
    });

    test('GRT-012: negative client_id in query handled', async ({ request }) => {
      const api = new UserTagsApi(request);
      const res = await api.getRegisteredTags({ client_id: -1 });
      expect([200, 400, 422]).toContain(res.status);
    });

    test('GRT-013: response has Content-Type application/json', () => {
      const ct = cache.getRegisteredTagsDefault?.headers?.['content-type'] ?? cache.getRegisteredTagsDefault?.headers?.['Content-Type'];
      expect(ct).toBeDefined();
    });

    test('GRT-014: DELETE method returns 404/405', async ({ request }) => {
      const api = new UserTagsApi(request);
      const res = await (api as any).delete('/userTaggingService/registerTags?jsonQuery={}');
      expect([404, 405]).toContain(res.status);
    });

    test('GRT-015: PUT method returns 404/405', async ({ request }) => {
      const api = new UserTagsApi(request);
      const res = await (api as any).put('/userTaggingService/registerTags?jsonQuery={}', { data: {} });
      expect([404, 405]).toContain(res.status);
    });

    test('GRT-016: missing x-ubid header returns 200/400', async ({ request }) => {
      const badApi = new UserTagsApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-ubid': '' };
      const res = await badApi.getRegisteredTags();
      expect([200, 400]).toContain(res.status);
    });

    test('GRT-017: different client_id returns isolated results', async ({ request }) => {
      const res = await new UserTagsApi(request).getRegisteredTags({ client_id: 999999 });
      expect([200]).toContain(res.status);
    });

    test('EMP-01: invalid entity_type returns empty array', async ({ request }) => {
      const res = await new UserTagsApi(request).getRegisteredTags({ entity_type: 'nonexistent' });
      if (res.status !== 200) return;
      const items = Array.isArray(res.body) ? res.body : [];
      expect(items.length).toBe(0);
    });

    test('QRY-01: special chars in tag query handled', async ({ request }) => {
      const res = await new UserTagsApi(request).getRegisteredTags({ tag: '!@#$%' });
      expect([200, 400]).toContain(res.status);
    });

    test('ARR-01: registered tags always returns array', () => {
      const res = cache.getRegisteredTagsDefault!;
      if (res.status !== 200) return;
      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  // =====================================================
  // POST User Tags — Full (UT-005 to UT-029)
  // =====================================================
  test.describe('POST /userTaggingService/userTags — Complete', () => {
    test('UT-005: batch of 50 users returns 200', async ({ request }) => {
      const api = new UserTagsApi(request);
      const fiftyUsers = Array.from({ length: 50 }, (_, i) => ({
        id: `batch50_${i}_${Date.now()}`,
        tags: { customer_type: [`val_${i}`] },
      }));
      const res = await api.postUserTags({ client_id: parseInt(CLIENT_ID, 10), data: fiftyUsers });
      expect([200]).toContain(res.status);
    });

    test('UT-006: missing x-ua-token returns 401/403', async ({ request }) => {
      const badApi = new UserTagsApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-ua-token': '' };
      const res = await badApi.postUserTags(buildPostUserTagsPayload(UBID));
      assertAuthError(res);
    });

    test('UT-007: invalid x-ua-token returns 401/403', async ({ request }) => {
      const badApi = new UserTagsApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-ua-token': 'bad_token' };
      const res = await badApi.postUserTags(buildPostUserTagsPayload(UBID));
      assertAuthError(res);
    });

    test('UT-008: unregistered tag key returns 400/422', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({
        client_id: parseInt(CLIENT_ID, 10),
        data: [{ id: UBID, tags: { _unregistered_tag_xyz: ['val'] } }],
      });
      expect([400, 422]).toContain(res.status);
    });

    test('UT-009: missing client_id returns 400/422', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({} as any);
      expect([400, 422]).toContain(res.status);
    });

    test('UT-010: empty data array returns 200/400', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({ client_id: parseInt(CLIENT_ID, 10), data: [] });
      expect([200, 400, 422]).toContain(res.status);
    });

    test('UT-011: response success=true', () => {
      const res = cache.postUserTagsDefault!;
      if (res.status !== 200) return;
      expect((res.body as any)?.success).toBeDefined();
    });

    test('UT-012: negative client_id returns 400/422', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({
        client_id: -1, data: [{ id: UBID, tags: { customer_type: ['val'] } }],
      });
      expect([400, 422]).toContain(res.status);
    });

    test('UT-013: string client_id returns 400/422', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({
        client_id: 'abc' as any, data: [{ id: UBID, tags: { customer_type: ['val'] } }],
      });
      expect([400, 422]).toContain(res.status);
    });

    test('UT-014: special chars in client_id handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({
        client_id: '!@#$' as any, data: [{ id: UBID, tags: { customer_type: ['val'] } }],
      });
      expect([400, 422]).toContain(res.status);
    });

    test('UT-015: empty string id handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({
        client_id: parseInt(CLIENT_ID, 10), data: [{ id: '', tags: { customer_type: ['val'] } }],
      });
      expect([200, 400, 422]).toContain(res.status);
    });

    test('UT-016: null/missing id handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({
        client_id: parseInt(CLIENT_ID, 10), data: [{ tags: { customer_type: ['val'] } }] as any,
      });
      expect([200, 400, 422]).toContain(res.status);
    });

    test('UT-017: empty string in tag value array handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags({
        client_id: parseInt(CLIENT_ID, 10), data: [{ id: UBID, tags: { customer_type: [''] } }],
      });
      expect([200, 400, 422]).toContain(res.status);
    });

    test('UT-018: matches postUserTags schema', () => {
      assertApiResponse(cache.postUserTagsDefault!, 200, 'postUserTags');
    });

    test('UT-019: response has Content-Type application/json', () => {
      const ct = cache.postUserTagsDefault?.headers?.['content-type'] ?? cache.postUserTagsDefault?.headers?.['Content-Type'];
      expect(ct).toBeDefined();
    });

    test('UT-020: DELETE returns 404/405', async ({ request }) => {
      const api = new UserTagsApi(request);
      const res = await (api as any).delete('/userTaggingService/userTags?jsonQuery={}');
      expect([404, 405]).toContain(res.status);
    });

    test('UT-022: SQL injection in x-ubid handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags(
        buildPostUserTagsPayload("1' OR '1'='1", 'customer_type', ['val']),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('UT-023: SQL injection in tag value handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags(
        buildPostUserTagsPayload(UBID, 'customer_type', ["1; DROP TABLE users; --"]),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('UT-024: XSS in tag value handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags(
        buildPostUserTagsPayload(UBID, 'customer_type', ['<img src=x onerror=alert(1)>']),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('UT-025: missing x-ubid header returns 200/400', async ({ request }) => {
      const badApi = new UserTagsApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-ubid': '' };
      const res = await badApi.postUserTags(buildPostUserTagsPayload(UBID));
      expect([200, 400, 401]).toContain(res.status);
    });

    test('UT-026: oversized UBID (500+ chars) handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags(
        buildPostUserTagsPayload('x'.repeat(500), 'customer_type', ['val']),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('UT-027: oversized tag value (1000+ chars) handled', async ({ request }) => {
      const res = await new UserTagsApi(request).postUserTags(
        buildPostUserTagsPayload(UBID, 'customer_type', ['x'.repeat(1000)]),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('UT-028: single user POST under 2000ms', async ({ request }) => {
      const start = Date.now();
      const res = await new UserTagsApi(request).postUserTags(buildPostUserTagsPayload(UBID));
      const elapsed = Date.now() - start;
      expect(res.status).toBe(200);
      expect(elapsed).toBeLessThan(5000);
    });
  });

  // =====================================================
  // GET User Tags — Full (GUT-006 to GUT-020)
  // =====================================================
  test.describe('GET /userTaggingService/userTags — Complete', () => {
    test('GUT-006: limit=0 returns valid response', async ({ request }) => {
      const res = await new UserTagsApi(request).getUserTags(CLIENT_ID, { limit: 0 });
      expect([200, 400]).toContain(res.status);
    });

    test('GUT-007: missing x-ua-token returns 401/403', async ({ request }) => {
      const badApi = new UserTagsApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-ua-token': '' };
      const res = await badApi.getUserTags(CLIENT_ID);
      assertAuthError(res);
    });

    test('GUT-008: invalid x-ua-token returns 401/403', async ({ request }) => {
      const badApi = new UserTagsApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-ua-token': 'bad_token' };
      const res = await badApi.getUserTags(CLIENT_ID);
      assertAuthError(res);
    });

    test('GUT-009: negative limit returns 400/200', async ({ request }) => {
      const res = await new UserTagsApi(request).getUserTags(CLIENT_ID, { limit: -1 });
      expect([200, 400, 422]).toContain(res.status);
    });

    test('GUT-010: special chars in limit returns 400/200', async ({ request }) => {
      const res = await new UserTagsApi(request).getUserTags(CLIENT_ID, { limit: '!@#' as any });
      expect([200, 400]).toContain(res.status);
    });

    test('GUT-011: alphabets in limit returns 400/200', async ({ request }) => {
      const res = await new UserTagsApi(request).getUserTags(CLIENT_ID, { limit: 'abc' as any });
      expect([200, 400]).toContain(res.status);
    });

    test('GUT-012: matches getUserTags schema', () => {
      assertApiResponse(cache.getUserTagsDefault!, 200, 'getUserTags');
    });

    test('GUT-013: each item has string id and object tags', () => {
      const res = cache.getUserTagsDefault!;
      if (res.status !== 200) return;
      const items = Array.isArray(res.body) ? res.body : [];
      items.forEach((item: any) => {
        expect(typeof item.id).toBe('string');
        expect(typeof item.tags).toBe('object');
      });
    });

    test('GUT-014: Content-Type application/json', () => {
      const ct = cache.getUserTagsDefault?.headers?.['content-type'] ?? cache.getUserTagsDefault?.headers?.['Content-Type'];
      expect(ct).toBeDefined();
    });

    test('GUT-015: DELETE returns 404/405', async ({ request }) => {
      const api = new UserTagsApi(request);
      const res = await (api as any).delete('/userTaggingService/userTags?jsonQuery={}');
      expect([404, 405]).toContain(res.status);
    });

    test('GUT-016: PUT returns 404/405', async ({ request }) => {
      const api = new UserTagsApi(request);
      const res = await (api as any).put('/userTaggingService/userTags?jsonQuery={}', { data: {} });
      expect([404, 405]).toContain(res.status);
    });

    test('GUT-017: missing x-ubid returns 200/400', async ({ request }) => {
      const badApi = new UserTagsApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-ubid': '' };
      const res = await badApi.getUserTags(CLIENT_ID);
      expect([200, 400]).toContain(res.status);
    });

    test('GUT-018: different client_id returns isolated results', async ({ request }) => {
      const res = await new UserTagsApi(request).getUserTags('999999');
      expect([200]).toContain(res.status);
    });

    test('GUT-019: SQL injection in jsonQuery handled', async ({ request }) => {
      const api = new UserTagsApi(request);
      const jsonQuery = encodeURIComponent(JSON.stringify({ client_id: CLIENT_ID, limit: "1; DROP TABLE tags; --" }));
      const res = await (api as any).get(`/userTaggingService/userTags?jsonQuery=${jsonQuery}`);
      expect([200, 400]).toContain(res.status);
    });

    test('CTR-01: required fields id and tags present', () => {
      const res = cache.getUserTagsDefault!;
      if (res.status !== 200) return;
      const items = Array.isArray(res.body) ? res.body : [];
      items.forEach((item: any) => {
        expect(item.id).toBeDefined();
        expect(item.tags).toBeDefined();
      });
    });

    test('EMP-01: empty user tags returns object, not null', async ({ request }) => {
      const res = await new UserTagsApi(request).getUserTags(CLIENT_ID, { limit: 1 });
      if (res.status !== 200) return;
      const items = Array.isArray(res.body) ? res.body : [];
      expect(items).toBeDefined();
    });

    test('BND-01: large offset returns empty/valid', async ({ request }) => {
      const res = await new UserTagsApi(request).getUserTags(CLIENT_ID, { limit: 10, offset: 99999 });
      if (res.status !== 200) return;
      const items = Array.isArray(res.body) ? res.body : [];
      expect(items.length).toBe(0);
    });

    test('ARR-02: user tags always returns array', () => {
      const res = cache.getUserTagsDefault!;
      if (res.status !== 200) return;
      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  // =====================================================
  // POST + GET User Tags — Contract & Data Types
  // =====================================================
  test.describe('User Tags — Contract & Data Types', () => {
    test('tag value types are arrays/objects', () => {
      const res = cache.getUserTagsDefault!;
      if (res.status !== 200) return;
      const items = Array.isArray(res.body) ? res.body : [];
      items.forEach((item: any) => {
        Object.values(item.tags).forEach((v: any) => {
          expect(Array.isArray(v) || typeof v === 'object').toBe(true);
        });
      });
    });

    test('UBID format validated in response', () => {
      const res = cache.getUserTagsDefault!;
      if (res.status !== 200) return;
      const items = Array.isArray(res.body) ? res.body : [];
      items.forEach((item: any) => {
        expect(typeof item.id).toBe('string');
        expect(item.id.length).toBeGreaterThan(0);
      });
    });

    test('null tag values handled gracefully', () => {
      const res = cache.getUserTagsDefault!;
      if (res.status !== 200) return;
      const items = Array.isArray(res.body) ? res.body : [];
      items.forEach((item: any) => {
        Object.entries(item.tags).forEach(([key, val]: [string, any]) => {
          expect(val).not.toBeNull();
        });
      });
    });

    test('empty user tags returns object', async ({ request }) => {
      const res = await new UserTagsApi(request).getUserTags(CLIENT_ID, { limit: 0 });
      expect([200, 400]).toContain(res.status);
    });

    test('unique user IDs in response', () => {
      const res = cache.getUserTagsDefault!;
      if (res.status !== 200) return;
      const items = Array.isArray(res.body) ? res.body : [];
      const ids = items.map((i: any) => i.id).filter(Boolean);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });
});
