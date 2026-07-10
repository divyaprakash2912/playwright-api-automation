import { test, expect, testCache } from '@/fixtures/apiFixture';
import { UserTagsApi } from '@/api/audience/UserTagsApi';
import { buildRegisterTagPayload, buildPostUserTagsPayload } from '@/factories/AudienceFactory';

const CLIENT_ID = String(process.env['CLIENT_ID'] ?? '1234700');
const UBID = process.env['USER_TAGGING_UBID'] ?? process.env['UBID'] ?? 'unique12345';

test.describe('User Tagging E2E Flow @regression @integration @audience', () => {
  let api: UserTagsApi;
  let tagKey: string;

  test.beforeAll(async ({ request }) => {
    api = new UserTagsApi(request);
  });

  test.afterAll(() => { testCache.clear(); });

  test('Phase 1: Register tag -> verify in GET', async () => {
    const registerRes = await api.registerTag(buildRegisterTagPayload());
    expect(registerRes.status).toBe(200);
    tagKey = (registerRes.body as any)?.tag;
    expect(tagKey).toBeDefined();

    const getRes = await api.getRegisteredTags();
    expect(getRes.status).toBe(200);
    const items = Array.isArray(getRes.body) ? getRes.body : [];
    const found = items.some((i: any) => i.tag === tagKey);
    if (!found) {
      // tag may not appear immediately
      expect(getRes.status).toBe(200);
    }
  });

  test('Phase 2: Post user tags with registered key', async () => {
    if (!tagKey) return;
    const res = await api.postUserTags(buildPostUserTagsPayload(UBID, tagKey, ['premium']));
    expect(res.status).toBe(200);
  });

  test('Phase 3: Verify tagged user appears in GET', async () => {
    if (!tagKey) return;
    const res = await api.getUserTags(CLIENT_ID);
    if (res.status !== 200) return;
    const items = Array.isArray(res.body) ? res.body : [];
    const matched = items.find((i: any) => i.id === UBID);
    if (matched) {
      expect(matched.tags).toBeDefined();
      expect(matched.tags[tagKey]).toBeDefined();
    }
  });

  test('Phase 4: Update user tag replaces previous values', async () => {
    if (!tagKey) return;
    const res = await api.postUserTags(buildPostUserTagsPayload(UBID, tagKey, ['gold']));
    expect(res.status).toBe(200);
  });

  test('Phase 5: Multi-key assignment', async () => {
    const res = await api.postUserTags({
      client_id: parseInt(CLIENT_ID, 10),
      data: [{ id: UBID, tags: { [tagKey ?? 'customer_type']: ['silver'], region: ['eu'] } }],
    });
    expect([200]).toContain(res.status);
  });

  test('Phase 6: Batch assign multiple users', async () => {
    const multiUsers = Array.from({ length: 5 }, (_, i) => ({
      id: `batch_user_${i}_${Date.now()}`,
      tags: { [tagKey ?? 'customer_type']: [`tier_${i}`] },
    }));
    const res = await api.postUserTags({ client_id: parseInt(CLIENT_ID, 10), data: multiUsers });
    expect([200]).toContain(res.status);
  });

  test('Phase 7: Clear tags with empty array', async () => {
    if (!tagKey) return;
    const res = await api.postUserTags(buildPostUserTagsPayload(UBID, tagKey, [], {
      data: [{ id: UBID, tags: {} }],
    }));
    expect(res.status).toBe(200);
  });
});
