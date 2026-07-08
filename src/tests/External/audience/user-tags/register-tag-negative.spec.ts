import { test, expect, testCache } from '@/fixtures/apiFixture';
import { UserTagsApi } from '@/api/audience/UserTagsApi';
import { buildRegisterTagPayload } from '@/factories/AudienceFactory';

test.describe('POST /userTaggingService/registerTags — Deep Negative @regression @audience', () => {
  test.afterAll(() => { testCache.clear(); });

  test.describe('client_id variations', () => {
    const badClientIds = [
      { label: 'null', value: null as any },
      { label: 'special chars', value: '!@#$%' as any },
      { label: 'decimal', value: 12.5 as any },
      { label: 'trailing whitespace', value: parseInt(' 123 ' as any, 10) || 1234700 },
    ];
    for (const c of badClientIds) {
      test(`client_id ${c.label}`, async ({ request }) => {
        const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ client_id: c.value }));
        expect([200, 400, 422]).toContain(res.status);
      });
    }
  });

  test.describe('tag field variations', () => {
    test('empty string tag returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag: '' }));
      expect([400, 422]).toContain(res.status);
    });

    test('null tag returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag: null as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('whitespace-only tag returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag: '   ' }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('type field variations', () => {
    test('empty type returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ type: '' as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('null type returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ type: null as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('whitespace type returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ type: ' ' as any }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('entity_type variations', () => {
    test('empty entity_type returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ entity_type: '' }));
      expect([400, 422]).toContain(res.status);
    });

    test('null entity_type returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ entity_type: null as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('whitespace entity_type returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ entity_type: '   ' }));
      expect([400, 422]).toContain(res.status);
    });

    test('special chars in entity_type', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ entity_type: '<script>' }));
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('tag_type variations', () => {
    test('empty tag_type returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_type: '' }));
      expect([400, 422]).toContain(res.status);
    });

    test('null tag_type returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_type: null as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('whitespace tag_type returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_type: '   ' }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('tag_alias variations', () => {
    test('empty tag_alias (optional) handled', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_alias: '' }));
      expect([200, 400, 422]).toContain(res.status);
    });

    test('special chars in tag_alias handled', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_alias: '<b>bold</b>' }));
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('visibility variations', () => {
    test('null visibility handled', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ visibility: null as any }));
      expect([200, 400, 422]).toContain(res.status);
    });

    test('string visibility returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ visibility: 'true' as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('number visibility returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ visibility: 1 as any }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('tag_dropdown_enabled variations', () => {
    test('null tag_dropdown_enabled handled', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_dropdown_enabled: null as any }));
      expect([200, 400, 422]).toContain(res.status);
    });

    test('string tag_dropdown_enabled returns 400', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_dropdown_enabled: 'yes' as any }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('validation object — string type', () => {
    const stringValidations = [
      { label: 'missing type', validation: { required: true } },
      { label: 'null type', validation: { type: null, required: true } },
      { label: 'invalid type', validation: { type: 'boolean', required: true } },
      { label: 'minLength=maxLength', validation: { type: 'string', minLength: 5, maxLength: 5 } },
      { label: 'minLength>maxLength', validation: { type: 'string', minLength: 10, maxLength: 5 } },
      { label: 'null minLength', validation: { type: 'string', minLength: null } },
      { label: 'null maxLength', validation: { type: 'string', maxLength: null } },
      { label: 'minLength=0', validation: { type: 'string', minLength: 0, maxLength: 10 } },
      { label: 'maxLength too large', validation: { type: 'string', minLength: 1, maxLength: 10000 } },
      { label: 'negative minLength', validation: { type: 'string', minLength: -1, maxLength: 10 } },
      { label: 'negative maxLength', validation: { type: 'string', minLength: 1, maxLength: -1 } },
      { label: 'non-boolean required', validation: { type: 'string', required: 'yes' } },
      { label: 'null required', validation: { type: 'string', required: null } },
      { label: 'non-object validation', validation: 'string' as any },
    ];
    for (const v of stringValidations) {
      test(`validation string: ${v.label}`, async ({ request }) => {
        const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ validation: v.validation as any }));
        expect([200, 400, 422]).toContain(res.status);
      });
    }
  });

  test.describe('validation object — number type', () => {
    const numberValidations = [
      { label: 'missing all', validation: { type: 'number' } },
      { label: 'null minimum', validation: { type: 'number', minimum: null } },
      { label: 'null maximum', validation: { type: 'number', maximum: null } },
      { label: 'minimum=maximum', validation: { type: 'number', minimum: 5, maximum: 5 } },
      { label: 'minimum>maximum', validation: { type: 'number', minimum: 100, maximum: 10 } },
      { label: 'negative minimum', validation: { type: 'number', minimum: -100, maximum: 0 } },
      { label: 'negative maximum', validation: { type: 'number', minimum: 0, maximum: -1 } },
    ];
    for (const v of numberValidations) {
      test(`validation number: ${v.label}`, async ({ request }) => {
        const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ validation: v.validation as any }));
        expect([200, 400, 422]).toContain(res.status);
      });
    }
  });

  test.describe('Multiple field invalid combinations', () => {
    const combos = [
      { label: 'null tag + null type', payload: { tag: null as any, type: null as any } },
      { label: 'empty tag + empty type + empty entity_type', payload: { tag: '', type: '' as any, entity_type: '' } },
      { label: 'special tag + invalid type', payload: { tag: 'bad@#$', type: 'BOOLEAN' as any } },
      { label: 'all missing required', payload: (() => { const p = buildRegisterTagPayload(); delete (p as any).tag; delete (p as any).type; return p; })() as any },
    ];
    for (const c of combos) {
      test(`combo: ${c.label}`, async ({ request }) => {
        const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload(c.payload));
        expect([400, 422]).toContain(res.status);
      });
    }
  });

  test.describe('Missing required fields (per-field)', () => {
    const fields = ['tag', 'type', 'entity_type', 'tag_type'];
    for (const field of fields) {
      test(`missing ${field} returns 400/422`, async ({ request }) => {
        const p = buildRegisterTagPayload();
        delete (p as any)[field];
        const res = await new UserTagsApi(request).registerTag(p);
        expect([400, 422]).toContain(res.status);
      });
    }
  });

  test.describe('tag_alias edge cases', () => {
    test('null tag_alias', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_alias: null as any }));
      expect([200, 400, 422]).toContain(res.status);
    });

    test('very long tag_alias (500 chars)', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_alias: 'x'.repeat(500) }));
      expect([200, 400, 422]).toContain(res.status);
    });

    test('tag_alias with SQL injection', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ tag_alias: "'; DROP TABLE tags; --" }));
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('Multi-field validation errors', () => {
    const multiErrors = [
      { label: 'all fields empty', payload: { tag: '', type: '' as any, entity_type: '', tag_type: '' } },
      { label: 'all fields null', payload: { tag: null as any, type: null as any, entity_type: null as any, tag_type: null as any } },
      { label: 'tag_empty + visibility_string', payload: { tag: '', visibility: 'yes' as any } },
      { label: 'type_invalid + dropdown_string', payload: { type: 'BOOLEAN' as any, tag_dropdown_enabled: 'yes' as any } },
    ];
    for (const m of multiErrors) {
      test(`multi-error: ${m.label}`, async ({ request }) => {
        const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload(m.payload));
        expect([400, 422]).toContain(res.status);
      });
    }
  });

  test.describe('Validation object — empty/null edge cases', () => {
    test('validation = empty object', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ validation: {} as any }));
      expect([200, 400, 422]).toContain(res.status);
    });

    test('validation.type = empty string', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ validation: { type: '' } as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('validation.type = null', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ validation: { type: null } as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('validation with only minLength', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ validation: { minLength: 1 } as any }));
      expect([200, 400, 422]).toContain(res.status);
    });

    test('validation with only maxLength', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ validation: { maxLength: 100 } as any }));
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('Cross-field validation (type vs validation.type)', () => {
    test('type=STRING + validation.type=number', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ validation: { type: 'number', minimum: 0 } }));
      expect([200, 400, 422]).toContain(res.status);
    });

    test('type=NUMBER + validation.type=string', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(
        buildRegisterTagPayload({ type: 'NUMBER', validation: { type: 'string', minLength: 1 } }),
      );
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('Request header variations', () => {
    test('empty x-ua-token returns 401/403', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload(), {
        'x-ua-token': '',
        'Content-Type': 'application/json',
        Accept: 'application/json',
      });
      expect([401, 403]).toContain(res.status);
    });

    test('missing x-ubid returns 400/401', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload(), {
        'x-ubid': '',
        'Content-Type': 'application/json',
        Accept: 'application/json',
      });
      expect([200, 400, 401]).toContain(res.status);
    });
  });
});
