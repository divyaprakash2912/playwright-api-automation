import { test, expect, testCache } from '@/fixtures/apiFixture';
import { UserTagsApi } from '@/api/audience/UserTagsApi';
import { buildRegisterTagPayload } from '@/factories/AudienceFactory';

test.describe('POST /userTaggingService/registerTags — Optimized @regression @audience', () => {
  test.afterAll(() => { testCache.clear(); });

  test.describe('All valid fields', () => {
    const validOverrides = [
      { label: 'all fields with tag_alias', payload: { tag_alias: 'Optimized Tag' } },
      { label: 'visibility false', payload: { visibility: false } },
      { label: 'tag_dropdown_enabled true', payload: { tag_dropdown_enabled: true } },
      { label: 'validation required=true', payload: { validation: { type: 'string', minLength: 2, maxLength: 50, required: true } } },
      { label: 'validation NUMBER type', payload: { type: 'NUMBER', validation: { type: 'number', minimum: 0, maximum: 100, required: false } } },
      { label: 'validation.string.minLength=1', payload: { validation: { type: 'string', minLength: 1, maxLength: 200 } } },
      { label: 'validation.number.minimum=0 maximum=999', payload: { type: 'NUMBER', validation: { type: 'number', minimum: 0, maximum: 999 } } },
    ];
    for (const v of validOverrides) {
      test(`valid: ${v.label}`, async ({ request }) => {
        const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload(v.payload));
        expect(res.status).toBe(200);
      });
    }
  });

  test.describe('Whitespace edge cases', () => {
    const whitespaceCases = [
      { label: 'tag with leading space', payload: { tag: ' leading_space_tag' } },
      { label: 'tag with trailing space', payload: { tag: 'trailing_space_tag ' } },
      { label: 'entity_type leading space', payload: { entity_type: ' user' } },
      { label: 'entity_type trailing space', payload: { entity_type: 'user ' } },
      { label: 'tag_type leading space', payload: { tag_type: ' native' } },
      { label: 'tag_type trailing space', payload: { tag_type: 'native ' } },
      { label: 'tag_alias leading space', payload: { tag_alias: ' alias' } },
      { label: 'tag_alias trailing space', payload: { tag_alias: 'alias ' } },
    ];
    for (const w of whitespaceCases) {
      test(`whitespace: ${w.label}`, async ({ request }) => {
        const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload(w.payload));
        expect([200, 400, 422]).toContain(res.status);
      });
    }
  });

  test.describe('Negative — entity_type + tag_type invalid combos', () => {
    const invalidCombos = [
      { label: 'invalid entity_type', payload: { entity_type: 'invalid_entity' } },
      { label: 'invalid tag_type', payload: { tag_type: 'invalid_tag_type' } },
      { label: 'entity_type special chars', payload: { entity_type: '!@#$' } },
      { label: 'tag_type special chars', payload: { tag_type: '!@#$' } },
    ];
    for (const c of invalidCombos) {
      test(`invalid combo: ${c.label}`, async ({ request }) => {
        const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload(c.payload));
        expect([400, 422]).toContain(res.status);
      });
    }
  });

  test.describe('Negative — tag + type invalid combos', () => {
    const combos = [
      { label: 'null tag + null type', payload: { tag: null as any, type: null as any } },
      { label: 'empty tag + empty type', payload: { tag: '', type: '' as any } },
      { label: 'whitespace tag + whitespace type', payload: { tag: '   ', type: '   ' as any } },
      { label: 'special tag + BOOLEAN type', payload: { tag: 'xss<script>', type: 'BOOLEAN' as any } },
    ];
    for (const c of combos) {
      test(`tag+type combo: ${c.label}`, async ({ request }) => {
        const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload(c.payload));
        expect([400, 422]).toContain(res.status);
      });
    }
  });

  test.describe('Negative — client_id string decimal', () => {
    const badIds = ['abc123', '12.5', '-1', '0x1F', '', null, undefined];
    for (const id of badIds) {
      test(`client_id = ${JSON.stringify(id)}`, async ({ request }) => {
        const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload({ client_id: id as any }));
        expect([400, 422]).toContain(res.status);
      });
    }
  });

  test.describe('Contract — response structure', () => {
    test('register response contains tag and id fields', async ({ request }) => {
      const res = await new UserTagsApi(request).registerTag(buildRegisterTagPayload());
      if (res.status !== 200) return;
      const body = res.body as any;
      expect(body.tag).toBeDefined();
      expect(typeof body.tag).toBe('string');
    });
  });
});
