import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { UserTagsApi } from '@/api/audience/UserTagsApi';
import { buildRegisterTagPayload } from '@/factories/AudienceFactory';

const cache: { defaultReg?: ApiResponse; numberReg?: ApiResponse; noAuth?: ApiResponse; } = {};

test.describe('POST /userTaggingService/registerTags @regression @audience', () => {
  test.beforeAll(async ({ request }) => {
    const api = new UserTagsApi(request);
    const [defaultReg, numberReg, noAuth] = await Promise.all([
      testCache.call('ut:reg:default', () => api.registerTag(buildRegisterTagPayload())),
      testCache.call('ut:reg:number', () =>
        api.registerTag(buildRegisterTagPayload({ type: 'NUMBER', validation: { type: 'number', minimum: 0, maximum: 10000, required: false } })),
      ),
      testCache.call('ut:reg:noauth', () =>
        api.registerTag(buildRegisterTagPayload(), { 'x-ua-token': '', 'Content-Type': 'application/json', Accept: 'application/json' }),
      ),
    ]);
    cache.defaultReg = defaultReg;
    cache.numberReg = numberReg;
    cache.noAuth = noAuth;
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Positive - Critical', () => {
    test('returns 200 for complete payload', { tag: ['@smoke', '@sanity'] }, () => {
      assertApiResponse(cache.defaultReg!, 200);
    });

    test('validates userTags schema', { tag: ['@sanity', '@contract'] }, () => {
      assertApiResponse(cache.defaultReg!, 200, 'userTags');
    });

    test('returns 200 for NUMBER type', { tag: ['@contract'] }, () => {
      assertApiResponse(cache.numberReg!, 200);
    });

    test('with tag_alias returns 200', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_alias: 'Test Alias' }));
      expect(res.status).toBe(200);
    });

    test('with visibility=true returns 200', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ visibility: true }));
      expect(res.status).toBe(200);
    });

    test('with tag_dropdown_enabled=true returns 200', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_dropdown_enabled: true }));
      expect(res.status).toBe(200);
    });

    test('with validation type string returns 200', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(
        buildRegisterTagPayload({ validation: { type: 'string', minLength: 1, maxLength: 50, required: true } }),
      );
      expect(res.status).toBe(200);
    });

    test('with validation type number returns 200', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(
        buildRegisterTagPayload({ validation: { type: 'number', minimum: 0, maximum: 9999, required: false } }),
      );
      expect(res.status).toBe(200);
    });
  });

  test.describe('Negative - client_id', () => {
    test('negative client_id returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ client_id: -1 }));
      expect([400, 422]).toContain(res.status);
    });

    test('string client_id returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ client_id: 'abc' as any }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative - tag', () => {
    test('empty tag returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag: '' }));
      expect([400, 422]).toContain(res.status);
    });

    test('null tag returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag: null as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('special chars in tag returns 400/200', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag: 'tag@#$%^&*' }));
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative - type', () => {
    test('empty type returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ type: '' as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('invalid type enum returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ type: 'BOOLEAN' as any }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative - entity_type', () => {
    test('empty entity_type returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ entity_type: '' }));
      expect([400, 422]).toContain(res.status);
    });

    test('invalid entity_type returns 400/422', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ entity_type: 'invalid_type' }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative - tag_type', () => {
    test('empty tag_type returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_type: '' }));
      expect([400, 422]).toContain(res.status);
    });

    test('invalid tag_type returns 400/422', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_type: 'invalid_type' }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative - tag_alias', () => {
    test('special chars in tag_alias handled', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_alias: '<script>alert(1)</script>' }));
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative - visibility', () => {
    test('non-boolean visibility returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ visibility: 'true' as any }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative - tag_dropdown_enabled', () => {
    test('non-boolean dropdown returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_dropdown_enabled: 'yes' as any }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative - validation object', () => {
    test('empty validation object handled', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ validation: {} as any }));
      expect([200, 400, 422]).toContain(res.status);
    });

    test('validation without type handled', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ validation: { required: true } as any }));
      expect([200, 400, 422]).toContain(res.status);
    });

    test('minLength > maxLength handled', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ validation: { type: 'string', minLength: 100, maxLength: 1 } as any }));
      expect([200, 400, 422]).toContain(res.status);
    });

    test('negative minLength handled', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ validation: { type: 'string', minLength: -1 } as any }));
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('Validation - missing fields', () => {
    test('missing required fields returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag({} as any);
      expect([400, 422]).toContain(res.status);
    });

    test('missing tag field returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const p = buildRegisterTagPayload();
      delete (p as any).tag;
      const res = await new UserTagsApi(request).registerTag(p);
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Authorization', () => {
    test('without auth token returns 401/403', { tag: ['@security', '@contract'] }, () => {
      assertAuthError(cache.noAuth!);
    });

    test('with invalid token returns 401/403', { tag: ['@security', '@contract'] }, async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload(), { 'x-ua-token': 'invalid', 'Content-Type': 'application/json', Accept: 'application/json' });
      assertAuthError(res);
    });
  });
});
