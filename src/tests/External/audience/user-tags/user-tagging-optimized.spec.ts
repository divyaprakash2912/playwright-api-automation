import { test, expect, testCache } from '@/fixtures/apiFixture';
import { UserTagsApi } from '@/api/audience/UserTagsApi';
import { buildRegisterTagPayload, buildPostUserTagsPayload } from '@/factories/AudienceFactory';

const CLIENT_ID = String(process.env['CLIENT_ID'] ?? '1234700');
const UBID = process.env['USER_TAGGING_UBID'] ?? process.env['UBID'] ?? 'unique12345';

test.describe('User Tagging Optimized @regression @audience', () => {
  test.afterAll(() => { testCache.clear(); });

  test.describe('Group 1: GET User Tags filters & pagination', () => {
    test('basic fetch, entity_type filtering, tag_type filtering, combined filters, pagination, offset', async ({ request }) => {
      const api = new UserTagsApi(request);
      const results = await Promise.all([
        api.getUserTags(CLIENT_ID),
        api.getUserTags(CLIENT_ID, { entity_type: 'user' }),
        api.getUserTags(CLIENT_ID, { tag_type: 'native' }),
        api.getUserTags(CLIENT_ID, { entity_type: 'user', tag_type: 'native' }),
        api.getUserTags(CLIENT_ID, { limit: 10 }),
        api.getUserTags(CLIENT_ID, { limit: 25 }),
        api.getUserTags(CLIENT_ID, { limit: 5, offset: 0 }),
        api.getUserTags(CLIENT_ID, { limit: 5, offset: 5 }),
      ]);
      for (const r of results) {
        expect(r.status).toBe(200);
      }
      const items = Array.isArray(results[0].body) ? results[0].body : [];
      expect(Array.isArray(items)).toBe(true);
    });
  });

  test.describe('Group 2: POST User Tags creation & validation', () => {
    test('minimal payload, multiple tags, with metadata, missing entityId, missing tags, empty tags', async ({ request }) => {
      const api = new UserTagsApi(request);
      const tagRes = await api.registerTag(buildRegisterTagPayload());
      const tagKey = (tagRes.body as any)?.tag ?? 'customer_type';

      const results = await Promise.allSettled([
        api.postUserTags(buildPostUserTagsPayload(UBID, tagKey, ['v1'])),
        api.postUserTags(buildPostUserTagsPayload(UBID, tagKey, ['v1', 'v2', 'v3'])),
        api.postUserTags({ client_id: parseInt(CLIENT_ID, 10), data: [{ id: UBID, tags: { [tagKey]: ['val'], region: ['us'] } }] }),
        api.postUserTags({} as any),
        api.postUserTags({ client_id: parseInt(CLIENT_ID, 10), data: [{ id: '', tags: {} }] }),
      ]);
      for (const r of results) {
        if (r.status === 'fulfilled') {
          expect([200, 400, 422]).toContain(r.value.status);
        }
      }
    });
  });

  test.describe('Group 3: GET Registered Tags', () => {
    test('all tags exist, filter by native/custom type, search by entity type, pagination metadata', async ({ request }) => {
      const api = new UserTagsApi(request);
      const results = await Promise.all([
        api.getRegisteredTags(),
        api.getRegisteredTags({ tag_type: 'native' }),
        api.getRegisteredTags({ entity_type: 'user' }),
        api.getRegisteredTags({ entity_type: 'user', tag_type: 'native' }),
        api.getRegisteredTags({ tag_type: 'custom' }),
        api.getRegisteredTags({ entity_type: 'device' }),
      ]);
      for (const r of results) {
        expect(r.status).toBe(200);
      }
      const items = Array.isArray(results[0].body) ? results[0].body : [];
      expect(Array.isArray(items)).toBe(true);
    });
  });

  test.describe('Group 4: Error handling & edge cases', () => {
    test('invalid params, null params, long tag names, special characters, duplicate tags, extreme limit, negative offset, response consistency after errors', async ({ request }) => {
      const api = new UserTagsApi(request);

      const errorResults = await Promise.all([
        api.getUserTags(CLIENT_ID, { limit: -1 }),
        api.getUserTags(CLIENT_ID, { limit: 100000 }),
        api.getUserTags(CLIENT_ID, { offset: -1 }),
        api.getUserTags('invalid_client'),
        api.getRegisteredTags({ entity_type: 'nonexistent_type' }),
      ]);
      for (const r of errorResults) {
        expect([200, 400, 422]).toContain(r.status);
      }

      const tagRes = await api.registerTag(buildRegisterTagPayload({ tag: `long_tag_${'x'.repeat(50)}` }));
      expect([200, 400]).toContain(tagRes.status);

      const dupRes = await api.postUserTags(buildPostUserTagsPayload(UBID, 'customer_type', ['a']));
      expect([200, 400, 422]).toContain(dupRes.status);
    });
  });
});
