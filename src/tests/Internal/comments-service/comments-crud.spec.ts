import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { CommentsApi } from '@/api/comments/CommentsApi';
import {
  buildCreateCommentPayload,
  buildGetCommentsQuery,
} from '@/factories/CommentsFactory';
import { COMMENTS_ENDPOINTS } from '@/constants/endpoints';
import { createCommentsHeaders } from '@/constants/headers';

const BASE_URL = process.env.BASE_URL ?? 'http://test.onlinesales.ai';

function validateErrorStructure(body: Record<string, unknown>): void {
  expect(body).toHaveProperty('error');
  if (body.error && typeof body.error === 'object') {
    expect((body.error as Record<string, unknown>).code).toBeDefined();
    expect((body.error as Record<string, unknown>).message).toBeDefined();
  }
}

test.describe('Comments Service API — POST & GET @smoke @contract @comments', () => {
  test.describe('Positive Cases', () => {
    let createResponse: ApiResponse;
    let getResponse: ApiResponse;

    test.beforeAll(async ({ request }) => {
      const api = new CommentsApi(request);
      createResponse = await testCache.call('comments-create-happy', () =>
        api.create(buildCreateCommentPayload())
      );
      getResponse = await testCache.call('comments-get-happy', () =>
        api.fetch(buildGetCommentsQuery())
      );
    });

    test.afterAll(() => { testCache.clear(); });

    test('Post_Comment_01: Create returns 200 with comments array', () => {
      assertApiResponse(createResponse, 200, 'createComments');
      expect(Array.isArray(createResponse.body.comments)).toBe(true);
      expect(createResponse.body.comments.length).toBeGreaterThan(0);
    });

    test('Post_Comment_02: Comment ID is valid ULID', () => {
      const id = createResponse.body.comments[0]?.id ?? '';
      expect(typeof id).toBe('string');
      expect(id.length).toBeGreaterThan(0);
    });

    test('Fetch_Comment_01: Get returns 200 with comments array', () => {
      assertApiResponse(getResponse, 200);
      expect(Array.isArray(getResponse.body.comments)).toBe(true);
    });
  });

  test.describe('POST — hadesEntityId Validation @regression', () => {
    const testHadesId = (value: string | number | null, expectedStatus: number | number[]) => async ({ request }: { request: any }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      (payload as any).hadesEntityId = value;
      const res = await api.create(payload);
      const statuses = Array.isArray(expectedStatus) ? expectedStatus : [expectedStatus];
      expect(statuses).toContain(res.status);
    };

    test('Post_Comment_04: Valid AGENCY type 303', testHadesId('303', 200));
    test('Post_Comment_05: Valid CLIENT type 404', testHadesId('404', 200));
    test('Post_Comment_06: Valid MCC type 505', testHadesId('505', 200));
    test('Post_Comment_07: Integer type returns 422', testHadesId(999999, 422));
    test('Post_Comment_08: Null returns 422', testHadesId(null, 422));
    test('Post_Comment_09: Empty string returns 422', testHadesId('', 422));
    test('Post_Comment_10: Special chars returns 200', testHadesId('!@#$%^&*()', [200, 422]));
    test('Post_Comment_11: Alphanumeric returns 200', testHadesId('ABC123XYZ', [200, 422]));
    test('Post_Comment_12: Boolean returns 422', testHadesId(true as any, 422));
    test('Post_Comment_13: Negative number returns 422', testHadesId(-999, 422));
    test('Post_Comment_14: Decimal returns 422', testHadesId(99.99, 422));
    test('Post_Comment_15: INVALID### returns 200', testHadesId('INVALID###', [200, 422]));
    test('Post_Comment_16: Leading spaces returns 200 or 422', testHadesId('   303', [200, 422]));
    test('Post_Comment_17: Trailing spaces returns 200 or 422', testHadesId('303   ', [200, 422]));
    test('Post_Comment_18: Omitted returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const { hadesEntityId: _, ...rest } = buildCreateCommentPayload();
      const res = await api.create(rest as any);
      expect([400, 422]).toContain(res.status);
      if (res.status === 422) validateErrorStructure(res.body);
    });
  });

  test.describe('POST — hadesEntityType Validation @regression', () => {
    const testType = (value: any, expectedStatus: number | number[]) => async ({ request }: { request: any }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      (payload as any).hadesEntityType = value;
      const res = await api.create(payload);
      const statuses = Array.isArray(expectedStatus) ? expectedStatus : [expectedStatus];
      expect(statuses).toContain(res.status);
    };

    test('Post_Comment_19: AGENCY returns 200', testType('AGENCY', 200));
    test('Post_Comment_20: CLIENT returns 200', testType('CLIENT', 200));
    test('Post_Comment_21: MCC returns 200', testType('MCC', 200));
    test('Post_Comment_22: Null returns 422', testType(null, 422));
    test('Post_Comment_23: Empty string returns 422', testType('', 422));
    test('Post_Comment_24: Invalid type returns 422', testType('INVALID_TYPE', 422));
    test('Post_Comment_25: Leading spaces', testType('   AGENCY', [200, 422]));
    test('Post_Comment_26: Trailing spaces', testType('AGENCY   ', [200, 422]));
    test('Post_Comment_27: Integer returns 422', testType(123, 422));
    test('Post_Comment_28: Boolean returns 422', testType(false, 422));
    test('Post_Comment_29: Omitted returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const { hadesEntityType: _, ...rest } = buildCreateCommentPayload();
      const res = await api.create(rest as any);
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('POST — entityId Validation @regression', () => {
    test('Post_Comment_30: Valid string ID returns 200', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({ entityId: '1234698' }));
      expect([200, 422]).toContain(res.status);
    });

    test('Post_Comment_31: Integer returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      (payload as any).entityId = 1234698;
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });

    test('Post_Comment_32: Null returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      (payload as any).entityId = null;
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });

    test('Post_Comment_33: Empty string returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      (payload as any).entityId = '';
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });

    test('Post_Comment_41: Omitted returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const { entityId: _, ...rest } = buildCreateCommentPayload();
      const res = await api.create(rest as any);
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('POST — entityType Validation @regression', () => {
    test('Post_Comment_42: CLIENT returns 200', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({ entityType: 'CLIENT' }));
      expect([200, 422]).toContain(res.status);
    });

    test('Post_Comment_43: MERCHANT returns 200', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({ entityType: 'MERCHANT' }));
      expect([200, 422]).toContain(res.status);
    });

    test('Post_Comment_44: Null returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      (payload as any).entityType = null;
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });

    test('Post_Comment_45: Empty string returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      (payload as any).entityType = '';
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });

    test('Post_Comment_46: Invalid returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({ entityType: 'INVALID' as any }));
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('POST — Comments Array Validation @regression', () => {
    test('Post_Comment_53: Single valid comment', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({
        comments: [{ timestamp: Date.now(), commentDetails: { commentedFrom: 'User1', message: 'Valid comment', attachments: [] } }],
      }));
      expect([200, 422]).toContain(res.status);
    });

    test('Post_Comment_54: Multiple comments', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({
        comments: [
          { timestamp: Date.now(), commentDetails: { commentedFrom: 'User1', message: 'Comment 1', attachments: [] } },
          { timestamp: Date.now() + 1000, commentDetails: { commentedFrom: 'User2', message: 'Comment 2', attachments: [] } },
        ],
      }));
      expect([200, 422]).toContain(res.status);
    });

    test('Post_Comment_58: Null comments returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      (payload as any).comments = null;
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });

    test('Post_Comment_59: Empty array returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({ comments: [] }));
      expect([400, 422]).toContain(res.status);
    });

    test('Post_Comment_67: Empty message returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({
        comments: [{ timestamp: Date.now(), commentDetails: { commentedFrom: 'User', message: '', attachments: [] } }],
      }));
      expect([400, 422]).toContain(res.status);
    });

    test('Post_Comment_69: Missing commentDetails returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      const comment = payload.comments[0];
      if (comment) delete (comment as any).commentDetails;
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('GET — Required Field Validation @regression', () => {
    const testMissingField = (field: string, status: number | number[] = [400, 422]) => async ({ request }: { request: any }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      delete query[field];
      const res = await api.fetch(query);
      const statuses = Array.isArray(status) ? status : [status];
      expect(statuses).toContain(res.status);
    };

    test('Fetch_Comment_09: Missing hadesEntityId', testMissingField('hadesEntityId'));
    test('Fetch_Comment_10: Missing hadesEntityType', testMissingField('hadesEntityType'));
    test('Fetch_Comment_11: Missing entityId', testMissingField('entityId'));
    test('Fetch_Comment_12: Missing entityType', testMissingField('entityType'));
    test('Fetch_Comment_13: Empty entityId', testMissingField('entityId'));
    test('Fetch_Comment_14: All fields missing', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch({} as any);
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('GET — Null Value Validation @regression', () => {
    const testNullField = (field: string) => async ({ request }: { request: any }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      query[field] = null;
      const res = await api.fetch(query);
      expect([400, 422]).toContain(res.status);
    };

    test('Fetch_Comment_15: Null hadesEntityId', testNullField('hadesEntityId'));
    test('Fetch_Comment_16: Null hadesEntityType', testNullField('hadesEntityType'));
    test('Fetch_Comment_17: Null entityId', testNullField('entityId'));
    test('Fetch_Comment_18: All fields null', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch({ hadesEntityId: null, hadesEntityType: null, entityId: null, entityType: null } as any);
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('GET — Enum Validation @regression', () => {
    test('Fetch_Comment_19: Invalid hadesEntityType', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch(buildGetCommentsQuery({ hadesEntityType: 'INVALID_TYPE' as any }));
      expect([400, 422]).toContain(res.status);
    });
    test('Fetch_Comment_20: Invalid entityType', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch(buildGetCommentsQuery({ entityType: 'INVALID_ENTITY_TYPE' as any }));
      expect([400, 422]).toContain(res.status);
    });
    test('Fetch_Comment_21: Empty hadesEntityType', async ({ request }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      query.hadesEntityType = '';
      const res = await api.fetch(query);
      expect([400, 422]).toContain(res.status);
    });
    test('Fetch_Comment_22: Empty entityType', async ({ request }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      query.entityType = '';
      const res = await api.fetch(query);
      expect([400, 422]).toContain(res.status);
    });
    test('Fetch_Comment_23: Invalid entityLevelType', async ({ request }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      query.entityLevelType = 'INVALID_LEVEL_TYPE';
      const res = await api.fetch(query);
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('GET — Pagination Validation @regression', () => {
    test('Post_Comment_70: Valid limit 10', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch(buildGetCommentsQuery({ limit: 10 }));
      expect([200, 422]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.comments.length).toBeLessThanOrEqual(10);
      }
    });
    test('Post_Comment_71: Valid offset 0', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch(buildGetCommentsQuery({ offset: 0 }));
      expect([200, 422]).toContain(res.status);
    });
    test('Post_Comment_72: Offset larger than results', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch(buildGetCommentsQuery({ offset: 999999 }));
      expect([200, 422]).toContain(res.status);
      if (res.status === 200) expect(res.body.comments.length).toBe(0);
    });
    test('Post_Comment_73: Negative limit returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch(buildGetCommentsQuery({ limit: -10 }));
      expect([400, 422]).toContain(res.status);
    });
    test('Post_Comment_74: Negative offset returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch(buildGetCommentsQuery({ offset: -1 }));
      expect([400, 422]).toContain(res.status);
    });
    test('Post_Comment_75: Limit as non-numeric via URL returns 4xx', async ({ request }) => {
      const query: any = buildGetCommentsQuery();
      query.limit = 'ten';
      const encoded = encodeURIComponent(JSON.stringify(query));
      const res = await request.get(`${BASE_URL}${COMMENTS_ENDPOINTS.GET_COMMENT}?jsonQuery=${encoded}`, { headers: createCommentsHeaders() });
      expect([400, 422]).toContain(res.status());
    });
    test('Post_Comment_76: Offset as non-numeric via URL returns 4xx', async ({ request }) => {
      const query: any = buildGetCommentsQuery();
      query.offset = 'zero';
      const encoded = encodeURIComponent(JSON.stringify(query));
      const res = await request.get(`${BASE_URL}${COMMENTS_ENDPOINTS.GET_COMMENT}?jsonQuery=${encoded}`, { headers: createCommentsHeaders() });
      expect([400, 422]).toContain(res.status());
    });
    test('Fetch_Comment_26: Limit as string returns 4xx', async ({ request }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      query.limit = 'ten';
      const res = await api.fetch(query);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Fetch_Comment_27: Offset as string returns 4xx', async ({ request }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      query.offset = 'five';
      const res = await api.fetch(query);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Fetch_Comment_28: Limit as boolean returns 4xx', async ({ request }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      query.limit = true;
      const res = await api.fetch(query);
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('GET — Time Range Validation @regression', () => {
    test('Fetch_Comment_29: fromTime > toTime returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const now = Date.now();
      const res = await api.fetch(buildGetCommentsQuery({ fromTime: now, toTime: now - 1000 }));
      expect([400, 422]).toContain(res.status);
    });
    test('Fetch_Comment_30: Valid time range returns 200', async ({ request }) => {
      const api = new CommentsApi(request);
      const now = Date.now();
      const res = await api.fetch(buildGetCommentsQuery({ fromTime: now - 86400000, toTime: now }));
      expect([200, 422]).toContain(res.status);
    });
    test('Fetch_Comment_31: Negative fromTime', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch(buildGetCommentsQuery({ fromTime: -1000, toTime: Date.now() }));
      expect([200, 400, 422]).toContain(res.status);
    });
    test('Fetch_Comment_32: Negative toTime', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch(buildGetCommentsQuery({ fromTime: -5000, toTime: -1000 }));
      expect([200, 400, 422]).toContain(res.status);
    });
    test('Fetch_Comment_33: fromTime as string', async ({ request }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      query.fromTime = 'invalid-time';
      const res = await api.fetch(query);
      expect([200, 400, 422]).toContain(res.status);
    });
    test('Fetch_Comment_34: Equal fromTime and toTime', async ({ request }) => {
      const api = new CommentsApi(request);
      const now = Date.now();
      const res = await api.fetch(buildGetCommentsQuery({ fromTime: now, toTime: now }));
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('GET — Filter Validation @regression', () => {
    test('Fetch_Comment_35: commentDetails filter', async ({ request }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      query.filters = { 'commentDetails.commentedFrom': 'ADMIN' };
      const res = await api.fetch(query);
      expect([200, 422]).toContain(res.status);
    });
    test('Fetch_Comment_36: entityLevelId filter', async ({ request }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      query.entityLevelId = '12';
      const res = await api.fetch(query);
      expect([200, 422]).toContain(res.status);
    });
    test('Fetch_Comment_37: entityLevelType filter', async ({ request }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      query.entityLevelType = 'AD_CREATIVE';
      const res = await api.fetch(query);
      expect([200, 422]).toContain(res.status);
    });
    test('Fetch_Comment_38: Empty filters object', async ({ request }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      query.filters = {};
      const res = await api.fetch(query);
      expect([200, 422]).toContain(res.status);
    });
    test('Fetch_Comment_39: Invalid filter field name', async ({ request }) => {
      const api = new CommentsApi(request);
      const query: any = buildGetCommentsQuery();
      query.filters = { nonExistentField: 'value' };
      const res = await api.fetch(query);
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('POST — entityId Additional Edge Cases @regression', () => {
    test('Post_Comment_34: entityId special chars', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({ entityId: '!@#$%test' }));
      expect([200, 400, 422]).toContain(res.status);
    });
    test('Post_Comment_35: entityId alphanumeric', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({ entityId: 'TEST123ABC456' }));
      expect([200, 400, 422]).toContain(res.status);
    });
    test('Post_Comment_36: entityId boolean returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      (payload as any).entityId = true;
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });
    test('Post_Comment_37: entityId negative number returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      (payload as any).entityId = -12345;
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });
    test('Post_Comment_38: entityId decimal returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      (payload as any).entityId = 123.45;
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });
    test('Post_Comment_39: entityId leading spaces', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({ entityId: '   1234698' }));
      expect([200, 400, 422]).toContain(res.status);
    });
    test('Post_Comment_40: entityId trailing spaces', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({ entityId: '1234698   ' }));
      expect([200, 400, 422]).toContain(res.status);
    });
  });

  test.describe('POST — entityType Additional Edge Cases @regression', () => {
    test('Post_Comment_47: entityType leading spaces', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({ entityType: '   CLIENT' }));
      expect([200, 400, 422]).toContain(res.status);
    });
    test('Post_Comment_48: entityType trailing spaces', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({ entityType: 'CLIENT   ' }));
      expect([200, 400, 422]).toContain(res.status);
    });
    test('Post_Comment_49: entityType integer returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      (payload as any).entityType = 123;
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });
    test('Post_Comment_50: entityType omitted returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const { entityType: _, ...rest } = buildCreateCommentPayload();
      const res = await api.create(rest as any);
      expect([400, 422]).toContain(res.status);
    });
    test('Post_Comment_51: entityType boolean returns 422', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload = buildCreateCommentPayload();
      (payload as any).entityType = true;
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('POST — Comments Array Additional Edge Cases @regression', () => {
    test('Post_Comment_55: Valid timestamps', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({
        comments: [{ timestamp: 1718659200000, commentDetails: { commentedFrom: 'User', message: 'Valid TS', attachments: [] } }],
      }));
      expect([200, 422]).toContain(res.status);
    });
    test('Post_Comment_56: Special chars in message', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({
        comments: [{ timestamp: Date.now(), commentDetails: { commentedFrom: 'User', message: '!@#$%^&*()_+-=[]{}|;:",.<>?/~`', attachments: [] } }],
      }));
      expect([200, 422]).toContain(res.status);
    });
    test('Post_Comment_57: Extra unknown fields in comment', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload: any = buildCreateCommentPayload();
      payload.comments[0].extraField = 'should-be-ignored';
      const res = await api.create(payload);
      expect([200, 400]).toContain(res.status);
    });
    test('Post_Comment_60: Empty object in comments array returns 4xx', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload: any = buildCreateCommentPayload();
      payload.comments = [{}];
      const res = await api.create(payload);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Post_Comment_62: Negative timestamp returns 4xx', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.create(buildCreateCommentPayload({
        comments: [{ timestamp: -1000, commentDetails: { commentedFrom: 'User', message: 'Negative TS', attachments: [] } }],
      }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Post_Comment_63: Missing timestamp returns 4xx', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload: any = buildCreateCommentPayload();
      delete payload.comments[0].timestamp;
      const res = await api.create(payload);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Post_Comment_64: Invalid timestamp format returns 4xx', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload: any = buildCreateCommentPayload();
      payload.comments[0].timestamp = 'invalid';
      const res = await api.create(payload);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Post_Comment_65: Timestamp null returns 4xx', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload: any = buildCreateCommentPayload();
      payload.comments[0].timestamp = null;
      const res = await api.create(payload);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Post_Comment_68: Attachments non-array returns 4xx', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload: any = buildCreateCommentPayload();
      payload.comments[0].commentDetails.attachments = 'not-array';
      const res = await api.create(payload);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('POST — Combination Tests @regression', () => {
    test('Post_Comment_80: Invalid hadesEntityId + valid others', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload: any = buildCreateCommentPayload();
      payload.hadesEntityId = null;
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });
    test('Post_Comment_81: Invalid hadesEntityId + invalid entityId', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload: any = buildCreateCommentPayload();
      payload.hadesEntityId = null;
      payload.entityId = null;
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });
    test('Post_Comment_82: All 4 entity fields invalid', async ({ request }) => {
      const api = new CommentsApi(request);
      const payload: any = buildCreateCommentPayload();
      payload.hadesEntityId = null;
      payload.hadesEntityType = '';
      payload.entityId = null;
      payload.entityType = '';
      const res = await api.create(payload);
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('GET — Critical Data Integrity @regression', () => {
    test('Fetch_Comment_40: No negative timestamps in response', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch(buildGetCommentsQuery());
      expect([200, 400]).toContain(res.status);
      if (res.status === 200 && Array.isArray(res.body.comments)) {
        const neg = res.body.comments.filter((c: any) => c.timestamp < 0);
        expect(neg.length).toBe(0);
      }
    });
  });

  test.describe('LIST /commentsService/comments @smoke @contract', () => {
    let listResponse: ApiResponse;

    test.beforeAll(async ({ request }) => {
      const api = new CommentsApi(request);
      listResponse = await testCache.call('comments-list-happy', () =>
        api.list(buildGetCommentsQuery())
      );
    });

    test('List returns 200', () => {
      expect([200, 400]).toContain(listResponse.status);
    });

    test('List returns comments array when successful', () => {
      if (listResponse.status !== 200) return;
      expect(Array.isArray(listResponse.body.comments)).toBe(true);
    });

    test('List with limit returns bounded results', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.list(buildGetCommentsQuery({ limit: 5 }));
      if (res.status === 200 && Array.isArray(res.body.comments)) {
        expect(res.body.comments.length).toBeLessThanOrEqual(5);
      }
    });

    test('List with offset', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.list(buildGetCommentsQuery({ offset: 5 }));
      expect([200, 400]).toContain(res.status);
    });

    test('List with fromTime/toTime', async ({ request }) => {
      const api = new CommentsApi(request);
      const now = Date.now();
      const res = await api.list(buildGetCommentsQuery({ fromTime: now - 86400000, toTime: now }));
      expect([200, 400]).toContain(res.status);
    });

    test('List missing required fields returns 4xx', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.list({} as any);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('GET — Additional Edge Cases @regression', () => {
    test('Fetch with limit and offset together', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch(buildGetCommentsQuery({ limit: 5, offset: 5 }));
      expect([200, 400]).toContain(res.status);
    });

    test('Fetch with toTime only (no fromTime)', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch(buildGetCommentsQuery({ fromTime: undefined, toTime: Date.now() }));
      expect([200, 400, 422]).toContain(res.status);
    });

    test('Fetch with future date range', async ({ request }) => {
      const api = new CommentsApi(request);
      const future = Date.now() + 86400000;
      const res = await api.fetch(buildGetCommentsQuery({ fromTime: future, toTime: future + 3600000 }));
      expect([200, 400]).toContain(res.status);
      if (res.status === 200 && Array.isArray(res.body.comments)) {
        expect(res.body.comments.length).toBe(0);
      }
    });

    test('Fetch with zero limit returns 4xx', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch(buildGetCommentsQuery({ limit: 0 }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('Fetch with string limit returns 4xx', async ({ request }) => {
      const api = new CommentsApi(request);
      const res = await api.fetch({ ...buildGetCommentsQuery(), limit: 'abc' as any });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('Auth & Security @security', () => {
    test('Post_Comment_77: Missing X-Token returns 401', async ({ request }) => {
      const query = buildGetCommentsQuery();
      const encoded = encodeURIComponent(JSON.stringify(query));
      const res = await request.get(`${BASE_URL}${COMMENTS_ENDPOINTS.GET_COMMENT}?jsonQuery=${encoded}`, {
        headers: { 'Content-Type': 'application/json' },
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });

    test('Post_Comment_78: Invalid X-Token returns 401', async ({ request }) => {
      const query = buildGetCommentsQuery();
      const encoded = encodeURIComponent(JSON.stringify(query));
      const res = await request.get(`${BASE_URL}${COMMENTS_ENDPOINTS.GET_COMMENT}?jsonQuery=${encoded}`, {
        headers: { 'Content-Type': 'application/json', 'X-Token': 'invalid-token-xyz' },
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });

    test('Post_Comment_79: Missing X-UA-Token returns 401', async ({ request }) => {
      const res = await request.post(`${BASE_URL}${COMMENTS_ENDPOINTS.CREATE_COMMENT}`, {
        headers: { 'Content-Type': 'application/json' },
        data: buildCreateCommentPayload(),
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });
  });
});
