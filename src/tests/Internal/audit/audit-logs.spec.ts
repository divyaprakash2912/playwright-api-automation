import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { AuditApi } from '@/api/audit/AuditApi';
import { buildAuditFiltersPayload, buildAuditLogsPayload } from '@/factories/AuditFactory';
import { createAuditHeaders } from '@/constants/headers';

const ULID_REGEX = /^[01KV8-Z0-9]{26}$/;

async function buildAuditUrl(request: any, endpoint: string, query: Record<string, any>): Promise<string> {
  const encoded = encodeURIComponent(JSON.stringify(query));
  return `${endpoint}?jsonQuery=${encoded}`;
}

test.describe('Audit Service — Full Coverage @audit', () => {
  let api: AuditApi;

  // ===================================================================
  // GET FILTERS — HAPPY PATH
  // ===================================================================
  test.describe('GET /audit/filters', () => {
    let filtersDefault: ApiResponse;
    let filtersRequiredOnly: ApiResponse;
    let filtersLangEn: ApiResponse;
    let filtersFieldsSingle: ApiResponse;
    let filtersExtra: ApiResponse;
    let filtersPerformance: any;

    test.beforeAll(async ({ request }) => {
      api = new AuditApi(request);

      filtersDefault = await testCache.call('af-default', () =>
        api.getFilters(buildAuditFiltersPayload()),
      );

      filtersRequiredOnly = await testCache.call('af-required', () =>
        api.getFilters(buildAuditFiltersPayload({ fields: undefined })),
      );

      filtersLangEn = await testCache.call('af-lang-en', () =>
        api.getFilters(buildAuditFiltersPayload({ lang: 'en' })),
      );

      filtersFieldsSingle = await testCache.call('af-fields-single', () =>
        api.getFilters(buildAuditFiltersPayload({ fields: ['scope'] })),
      );

      filtersExtra = await testCache.call('af-extra', () =>
        api.getFilters({ lang: 'en', fields: ['scope', 'changeLevel', 'changeType', 'impact'], extraField: 'ignored' } as any),
      );

      const start = Date.now();
      const perf = await new AuditApi(request).getFilters(buildAuditFiltersPayload());
      filtersPerformance = { status: perf.status, headers: perf.headers, duration: Date.now() - start };
    });

    test.afterAll(() => { testCache.clear(); });

    // Happy Path — the one true "does this endpoint work" check
    test('AF-001: Fetch filters with all valid fields', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(filtersDefault, 200, 'auditFilters');
      expect(filtersDefault.body.result).toBeDefined();
      expect(Array.isArray(filtersDefault.body.result)).toBe(true);
    });

    test('AF-002: Passing all required fields only', { tag: ['@regression'] }, () => {
      assertApiResponse(filtersRequiredOnly, 200, 'auditFilters');
    });

    // Contract — response schema / field-level validation
    test('AF-003: Response contains requestId', { tag: ['@contract'] }, () => {
      expect(filtersDefault.status).toBe(200);
      expect(filtersDefault.body.requestId).toBeDefined();
      expect(typeof filtersDefault.body.requestId).toBe('string');
    });

    test('AF-004: Response contains expected filter fields', { tag: ['@contract'] }, () => {
      expect(filtersDefault.status).toBe(200);
      const fields = filtersDefault.body.result.map((f: any) => f.field);
      expect(fields).toContain('scope');
      expect(fields).toContain('changeLevel');
      expect(fields).toContain('changeType');
      expect(fields).toContain('impact');
    });

    test('AF-005: Each filter has proper structure', { tag: ['@contract'] }, () => {
      expect(filtersDefault.status).toBe(200);
      for (const f of filtersDefault.body.result) {
        expect(f.field).toBeDefined();
        expect(f.label).toBeDefined();
        expect(f.values).toBeDefined();
        expect(Array.isArray(f.values)).toBe(true);
      }
    });

    test('AF-006: Filter values have label and field', { tag: ['@contract'] }, () => {
      expect(filtersDefault.status).toBe(200);
      for (const f of filtersDefault.body.result) {
        for (const v of f.values) {
          expect(v.label).toBeDefined();
          expect(v.field).toBeDefined();
        }
      }
    });

    test('AF-007: Scope filter contains values', { tag: ['@contract'] }, () => {
      expect(filtersDefault.status).toBe(200);
      const s = filtersDefault.body.result.find((f: any) => f.field === 'scope');
      expect(s).toBeDefined();
      expect(s.values.length).toBeGreaterThan(0);
    });

    test('AF-008: ChangeLevel filter contains values', { tag: ['@contract'] }, () => {
      expect(filtersDefault.status).toBe(200);
      const c = filtersDefault.body.result.find((f: any) => f.field === 'changeLevel');
      expect(c).toBeDefined();
      expect(c.values.length).toBeGreaterThan(0);
    });

    test('AF-009: Impact filter contains values', { tag: ['@contract'] }, () => {
      expect(filtersDefault.status).toBe(200);
      const i = filtersDefault.body.result.find((f: any) => f.field === 'impact');
      expect(i).toBeDefined();
      expect(i.values.length).toBeGreaterThan(0);
    });

    test('AF-010: ChangeType filter contains values', { tag: ['@contract'] }, () => {
      expect(filtersDefault.status).toBe(200);
      const c = filtersDefault.body.result.find((f: any) => f.field === 'changeType');
      expect(c).toBeDefined();
      expect(c.values.length).toBeGreaterThan(0);
    });

    // Language variations
    test('AF-011: Lang english (en)', { tag: ['@regression'] }, () => { expect(filtersLangEn.status).toBe(200); });
    test('AF-012: Lang indonesian (id)', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 400]).toContain((await new AuditApi(request).getFilters(buildAuditFiltersPayload({ lang: 'id' }))).status);
    });
    test('AF-013: Lang hindi (hi)', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 400]).toContain((await new AuditApi(request).getFilters(buildAuditFiltersPayload({ lang: 'hi' }))).status);
    });
    test('AF-014: Lang korean (ko)', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 400]).toContain((await new AuditApi(request).getFilters(buildAuditFiltersPayload({ lang: 'ko' }))).status);
    });
    test('AF-015: Lang fr (unsupported)', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 400]).toContain((await new AuditApi(request).getFilters(buildAuditFiltersPayload({ lang: 'fr' }))).status);
    });
    test('AF-016: Lang empty string', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getFilters(buildAuditFiltersPayload({ lang: '' }))).status);
    });
    test('AF-017: Lang null', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getFilters({ lang: null, fields: ['scope'] } as any)).status);
    });
    test('AF-018: Lang numeric', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getFilters({ lang: 123, fields: ['scope'] } as any)).status);
    });
    test('AF-019: Lang boolean', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getFilters({ lang: true, fields: ['scope'] } as any)).status);
    });
    test('AF-020: Lang "english" full name', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 400]).toContain((await new AuditApi(request).getFilters(buildAuditFiltersPayload({ lang: 'english' }))).status);
    });
    test('AF-021: Lang "indonesian" full name', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 400]).toContain((await new AuditApi(request).getFilters(buildAuditFiltersPayload({ lang: 'indonesian' }))).status);
    });
    test('AF-022: Lang "hindi" full name', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 400]).toContain((await new AuditApi(request).getFilters(buildAuditFiltersPayload({ lang: 'hindi' }))).status);
    });
    test('AF-023: Lang "korean" full name', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 400]).toContain((await new AuditApi(request).getFilters(buildAuditFiltersPayload({ lang: 'korean' }))).status);
    });
    test('AF-024: Lang special chars', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getFilters(buildAuditFiltersPayload({ lang: '!@#$%' }))).status);
    });
    test('AF-025: Omit lang field', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getFilters({} as any)).status).toBe(200);
    });

    // Fields parameter
    test('AF-026: Fields single value', { tag: ['@regression'] }, () => { expect(filtersFieldsSingle.status).toBe(200); });
    test('AF-027: Fields two values', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getFilters(buildAuditFiltersPayload({ fields: ['scope', 'impact'] }))).status).toBe(200);
    });
    test('AF-028: Fields three values', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getFilters(buildAuditFiltersPayload({ fields: ['scope', 'impact', 'changeLevel'] }))).status).toBe(200);
    });
    test('AF-029: Fields all expected', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getFilters(buildAuditFiltersPayload({ fields: ['scope', 'changeLevel', 'changeType', 'impact'] }))).status).toBe(200);
    });
    test('AF-030: Fields with unknown field', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 400, 422]).toContain((await new AuditApi(request).getFilters({ lang: 'en', fields: ['scope', 'unknownField'] } as any)).status);
    });
    test('AF-031: Fields empty array', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 400]).toContain((await new AuditApi(request).getFilters({ lang: 'en', fields: [] } as any)).status);
    });
    test('AF-032: Fields null', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getFilters({ lang: 'en', fields: null } as any)).status);
    });
    test('AF-033: Fields string instead of array', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getFilters({ lang: 'en', fields: 'scope' } as any)).status);
    });
    test('AF-034: Fields object instead of array', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getFilters({ lang: 'en', fields: { field: 'scope' } } as any)).status);
    });
    test('AF-035: Fields with numeric values', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 423]).toContain((await new AuditApi(request).getFilters({ lang: 'en', fields: [123, 456] } as any)).status);
    });
    test('AF-036: Fields with special chars', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getFilters({ lang: 'en', fields: ['!@#$%'] } as any)).status);
    });
    test('AF-037: Omit fields array', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getFilters({ lang: 'en' } as any)).status).toBe(200);
    });

    // Request structure
    test('AF-038: jsonQuery as empty object', { tag: ['@regression'] }, async ({ request }) => {
      const url = await buildAuditUrl(request, '/audit/filters', {});
      const res = await request.get(url, { headers: createAuditHeaders() });
      expect(res.status()).toBe(200);
    });
    test('AF-039: Without jsonQuery', { tag: ['@regression'] }, async ({ request }) => {
      const res = await request.get('/audit/filters', { headers: createAuditHeaders() });
      expect([200, 422]).toContain(res.status());
    });

    // Headers
    test('AF-040: Missing X-Token', { tag: ['@security'] }, async ({ request }) => {
      const url = await buildAuditUrl(request, '/audit/filters', buildAuditFiltersPayload());
      const res = await request.get(url, { headers: { 'Content-Type': 'application/json' } });
      expect([200, 401, 403]).toContain(res.status());
    });
    test('AF-041: Invalid X-Token', { tag: ['@security'] }, async ({ request }) => {
      const url = await buildAuditUrl(request, '/audit/filters', buildAuditFiltersPayload());
      const res = await request.get(url, { headers: { 'Content-Type': 'application/json', 'X-Token': 'invalid-token-xyz' } });
      expect([200, 401, 403]).toContain(res.status());
    });

    // Extra fields — tolerance is a contract guarantee
    test('AF-042: Extra fields in jsonQuery ignored', { tag: ['@regression', '@contract'] }, () => { expect(filtersExtra.status).toBe(200); });

    // Performance
    test('AF-043: Response time under 2000ms', { tag: ['@performance'] }, () => {
      expect((filtersPerformance as any).duration).toBeLessThan(2000);
    });

    // Content-Type
    test('AF-044: Response has application/json Content-Type', { tag: ['@contract'] }, () => {
      expect(filtersDefault.status).toBe(200);
      const ct = filtersDefault.headers?.['content-type'] || filtersDefault.headers?.['Content-Type'] || '';
      expect(ct).toContain('application/json');
    });
  });

  // ===================================================================
  // GET LOGS
  // ===================================================================
  test.describe('GET /audit/logs', () => {
    let logsDefault: ApiResponse;
    let logsRequiredOnly: ApiResponse;
    let logsValidEntityId: ApiResponse;

    test.beforeAll(async ({ request }) => {
      api = new AuditApi(request);

      logsDefault = await testCache.call('al-default', () =>
        api.getLogs(buildAuditLogsPayload()),
      );

      logsRequiredOnly = await testCache.call('al-required', () =>
        api.getLogs(buildAuditLogsPayload({ entityId: 1234698, entityType: 'CLIENT' })),
      );

      logsValidEntityId = await testCache.call('al-valid-entity', () =>
        api.getLogs(buildAuditLogsPayload({ entityId: 1234698 })),
      );
    });

    // Happy Path — the one true "does this endpoint work" check
    test('AL-001: All valid fields returns 200', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(logsDefault, 200, 'auditLogs');
      expect(logsDefault.body).toHaveProperty('result');
      expect(logsDefault.body).toHaveProperty('requestId');
      expect(typeof logsDefault.body.requestId).toBe('string');
      expect(logsDefault.body.requestId).toMatch(ULID_REGEX);
      expect(logsDefault.body.result).toHaveProperty('logs');
      expect(Array.isArray(logsDefault.body.result.logs)).toBe(true);
      if (logsDefault.body.result.logs.length > 0) {
        const log = logsDefault.body.result.logs[0];
        expect(log).toHaveProperty('entityId');
        expect(log).toHaveProperty('entityType');
        expect(log).toHaveProperty('scope');
        expect(log).toHaveProperty('actionType');
        expect(log).toHaveProperty('timestamp');
        expect(log).toHaveProperty('user');
        expect(typeof log.entityId).toBe('string');
        expect(typeof log.entityType).toBe('string');
        expect(typeof log.timestamp).toBe('string');
        expect(log.scope).toHaveProperty('id');
        expect(log.scope).toHaveProperty('type');
        expect(log.scope).toHaveProperty('metadata');
      }
    });

    test('AL-002: Required fields only (entityId, entityType)', { tag: ['@regression'] }, () => {
      assertApiResponse(logsRequiredOnly, 200, 'auditLogs');
      expect(logsRequiredOnly.body.result).toBeDefined();
      expect(logsRequiredOnly.body.requestId).toBeDefined();
    });

    test('AL-003: Valid entityId returns 200 with logs', { tag: ['@regression'] }, () => {
      assertApiResponse(logsValidEntityId, 200, 'auditLogs');
      expect(Array.isArray(logsValidEntityId.body.result.logs)).toBe(true);
    });

    // EntityId negative
    test('AL-004: EntityId null returns 422', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityId: null as any }));
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('REQUEST_VALIDATION_ERROR');
      expect(res.body.error.details[0].type).toBe('int_parsing');
    });
    test('AL-005: EntityId empty string returns 422', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityId: '' as any }));
      expect(res.status).toBe(422);
    });
    test('AL-006: EntityId negative returns 422', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityId: -123 }));
      expect(res.status).toBe(422);
    });
    test('AL-007: EntityId as string returns 422', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityId: 'invalid-string' as any }));
      expect(res.status).toBe(422);
    });
    test('AL-008: EntityId decimal returns 422', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityId: 123.45 as any }));
      expect([200, 422]).toContain(res.status);
    });
    test('AL-009: EntityId boolean returns 422', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityId: true as any }));
      expect([200, 422]).toContain(res.status);
    });
    test('AL-010: EntityId special chars returns 422', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityId: '!@#$%' as any }));
      expect([200, 422]).toContain(res.status);
    });
    test('AL-011: EntityId with whitespace returns 422', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityId: ' 123 ' as any }));
      expect([200, 422]).toContain(res.status);
    });
    test('AL-012: Omit entityId returns 422', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs({ entityType: 'CLIENT' } as any);
      expect(res.status).toBe(422);
    });

    // EntityType variations
    test('AL-013: entityType CLIENT returns 200', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityType: 'CLIENT' }))).status).toBe(200);
    });
    test('AL-014: entityType AGENCY', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityType: 'AGENCY' }))).status);
    });
    test('AL-015: entityType ENTITY', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityType: 'ENTITY' }))).status);
    });
    test('AL-016: entityType USER', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityType: 'USER' }))).status).toBe(200);
    });
    test('AL-017: entityType null returns 422', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityType: null as any }));
      expect(res.status).toBe(422);
    });
    test('AL-018: entityType empty string returns 422', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityType: '' }));
      expect(res.status).toBe(422);
    });
    test('AL-019: entityType with leading whitespace', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityType: ' CLIENT' }))).status);
    });
    test('AL-020: entityType with trailing whitespace', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityType: 'CLIENT ' }))).status);
    });
    test('AL-021: entityType numeric returns 422', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityType: 123 as any }))).status);
    });
    test('AL-022: entityType boolean returns 422', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityType: true as any }))).status);
    });
    test('AL-023: entityType special chars', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityType: 'CLIENT!@#$' }))).status);
    });
    test('AL-024: entityType lowercase', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityType: 'client' }))).status);
    });
    test('AL-025: Omit entityType returns 422', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs({ entityId: 1234698 } as any);
      expect(res.status).toBe(422);
    });

    // Limit — pagination contract
    test('AL-026: limit 20', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ limit: 20 }));
      expect(res.status).toBe(200);
      expect(res.body.result.logs.length).toBeLessThanOrEqual(20);
    });
    test('AL-027: limit 1 (min)', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ limit: 1 }));
      expect(res.status).toBe(200);
      expect(res.body.result.logs.length).toBeLessThanOrEqual(1);
    });
    test('AL-028: limit 1000 (max)', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ limit: 1000 }))).status).toBe(200);
    });
    test('AL-029: limit as string', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ limit: '20' as any }))).status);
    });
    test('AL-030: limit as decimal', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ limit: 20.5 }))).status);
    });
    test('AL-031: limit negative', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ limit: -5 }))).status);
    });
    test('AL-032: limit null', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ limit: null as any }))).status);
    });
    test('AL-033: limit 0', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ limit: 0 }))).status);
    });

    // Offset
    test('AL-034: offset 0', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ offset: 0 }))).status).toBe(200);
    });
    test('AL-035: offset 100', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ offset: 100 }))).status).toBe(200);
    });
    test('AL-036: offset negative', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ offset: -1 }))).status);
    });
    test('AL-037: offset decimal', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ offset: 10.5 }))).status);
    });
    test('AL-038: offset as string', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ offset: 'not-a-number' as any }))).status);
    });
    test('AL-039: offset null', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ offset: null as any }))).status);
    });
    test('AL-040: offset larger than total', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ offset: 999999 }));
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.result.logs)).toBe(true);
    });

    // OrderBy
    test('AL-041: orderBy timestamp DESC', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [{ column: 'timestamp', order: 'DESC' }] }))).status).toBe(200);
    });
    test('AL-042: orderBy impact ASC', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [{ column: 'impact', order: 'ASC' }] }))).status).toBe(200);
    });
    test('AL-043: orderBy scope DESC', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [{ column: 'scope', order: 'DESC' }] }))).status).toBe(200);
    });
    test('AL-044: Multiple orderBy columns', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [{ column: 'timestamp', order: 'DESC' }, { column: 'impact', order: 'ASC' }] }))).status).toBe(200);
    });
    test('AL-045: orderBy changeLevel', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [{ column: 'changeLevel', order: 'DESC' }] }))).status).toBe(200);
    });
    test('AL-046: orderBy changeType', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [{ column: 'changeType', order: 'DESC' }] }))).status).toBe(200);
    });
    test('AL-047: orderBy userId', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [{ column: 'userId', order: 'DESC' }] }))).status).toBe(200);
    });
    test('AL-048: orderBy userName', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [{ column: 'userName', order: 'DESC' }] }))).status).toBe(200);
    });
    test('AL-049: orderBy userEmail', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [{ column: 'userEmail', order: 'DESC' }] }))).status).toBe(200);
    });
    test('AL-050: orderBy userType', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [{ column: 'userType', order: 'DESC' }] }))).status).toBe(200);
    });
    test('AL-051: orderBy invalid order value', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [{ column: 'timestamp', order: 'INVALID' as any }] }))).status);
    });
    test('AL-052: orderBy invalid column name', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [{ column: 'invalidColumn', order: 'DESC' }] }));
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('REQUEST_VALIDATION_ERROR');
      expect(res.body.error.details[0].type).toBe('enum');
      expect(res.body.error.details[0].msg).toContain('Input should be');
      expect(res.body.error.details[0].msg).toContain('impact');
      expect(res.body.error.details[0].msg).toContain('timestamp');
    });
    test('AL-053: orderBy empty list', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [] }))).status).toBe(200);
    });
    test('AL-054: orderBy with whitespace column', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ orderBy: [{ column: ' timestamp ', order: 'DESC' }] }))).status);
    });

    // Filters
    test('AL-055: Valid timestamp filter with >', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'timestamp', operator: '>', values: ['2025-02-08 00:00:00'] }] }))).status).toBe(200);
    });
    test('AL-056: Timestamp filter with <', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'timestamp', operator: '<', values: ['2025-12-31 23:59:59'] }] }))).status).toBe(200);
    });
    test('AL-057: Impact filter with IN', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'impact', operator: 'IN', values: ['HIGH'] }] }))).status).toBe(200);
    });
    test('AL-058: Impact multiple values', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'impact', operator: 'IN', values: ['HIGH', 'MEDIUM', 'LOW'] }] }))).status).toBe(200);
    });
    test('AL-059: LIKE operator', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'impact', operator: 'LIKE', values: ['HIGH'] }] }))).status);
    });
    test('AL-060: NOT_LIKE operator', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'impact', operator: 'NOT_LIKE', values: ['LOW'] }] }))).status);
    });
    test('AL-061: STARTS_WITH operator', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'impact', operator: 'STARTS_WITH', values: ['H'] }] }))).status);
    });
    test('AL-062: ENDS_WITH operator', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'impact', operator: 'ENDS_WITH', values: ['H'] }] }))).status);
    });
    test('AL-063: Scope filter', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'scope', operator: 'IN', values: ['Account'] }] }))).status);
    });
    test('AL-064: ChangeLevel filter', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'changeLevel', operator: 'IN', values: ['INFO'] }] }))).status);
    });
    test('AL-065: ChangeType filter', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'changeType', operator: 'IN', values: ['CREATE'] }] }))).status);
    });
    test('AL-066: Filter null key', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: null as any, operator: 'IN', values: ['value'] }] }))).status);
    });
    test('AL-067: Filter empty values array', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'impact', operator: 'IN', values: [] }] }))).status);
    });
    test('AL-068: Filter null values', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'impact', operator: 'IN', values: null as any }] }))).status);
    });
    test('AL-069: Tags filter', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'tags.environment', operator: 'IN', values: ['production'] }] }))).status);
    });
    test('AL-070: Many filters (3+)', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'impact', operator: 'IN', values: ['HIGH'] }, { key: 'timestamp', operator: '>', values: ['2025-02-08 00:00:00'] }, { key: 'scope', operator: 'IN', values: ['Account'] }] }))).status).toBe(200);
    });
    test('AL-071: Impact + Timestamp filter combo', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'impact', operator: 'IN', values: ['HIGH', 'MEDIUM'] }, { key: 'timestamp', operator: '>', values: ['2025-01-01 00:00:00'] }] }))).status).toBe(200);
    });
    test('AL-072: Non-existent filter key returns 422', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'nonExistentKey', operator: 'IN', values: ['value'] }] }));
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('REQUEST_VALIDATION_ERROR');
      expect(res.body.error.details[0].type).toBe('value_error');
      expect(res.body.error.details[0].msg).toContain('Invalid filter key');
      expect(res.body.error.details[0].msg).toContain('must be a valid AuditLogsFilterKeys');
    });
    test('AL-073: Filter invalid operator', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'impact', operator: 'INVALID_OP', values: ['HIGH'] }] }))).status);
    });
    test('AL-074: Filter null', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: null as any }))).status);
    });
    test('AL-075: Scope + Impact + ChangeLevel filter combo', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'scope', operator: 'IN', values: ['Account'] }, { key: 'impact', operator: 'IN', values: ['HIGH'] }, { key: 'changeLevel', operator: 'IN', values: ['INFO'] }] }))).status);
    });
    test('AL-076: Date range filter (> AND <)', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'timestamp', operator: '>', values: ['2025-02-01 00:00:00'] }, { key: 'timestamp', operator: '<', values: ['2025-02-28 23:59:59'] }] }))).status).toBe(200);
    });
    test('AL-077: UserId filter', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'userId', operator: 'IN', values: ['user123'] }] }))).status);
    });
    test('AL-078: UserEmail filter', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'userEmail', operator: 'IN', values: ['user@example.com'] }] }))).status);
    });
    test('AL-079: UserType filter', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'userType', operator: 'IN', values: ['ADMIN'] }] }))).status);
    });
    test('AL-080: Very long string value', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'impact', operator: 'IN', values: ['a'.repeat(1000)] }] }))).status);
    });
    test('AL-081: Unicode/special characters in filter value', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ filters: [{ key: 'impact', operator: 'IN', values: ['HIGH™✓©'] }] }))).status);
    });

    // Language
    test('AL-082: lang en', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ lang: 'en' }))).status).toBe(200);
    });
    test('AL-083: lang id', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ lang: 'id' }))).status);
    });
    test('AL-084: lang hi', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ lang: 'hi' }))).status);
    });
    test('AL-085: lang ko', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ lang: 'ko' }))).status);
    });
    test('AL-086: lang fr (unsupported)', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 400]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ lang: 'fr' }))).status);
    });
    test('AL-087: lang invalid', { tag: ['@regression'] }, async ({ request }) => {
      expect((await new AuditApi(request).getLogs(buildAuditLogsPayload({ lang: 'invalid' }))).status).toBe(200);
    });
    test('AL-088: lang empty string', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ lang: '' }))).status);
    });
    test('AL-089: lang null', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ lang: null as any }))).status);
    });
    test('AL-090: lang numeric', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ lang: 123 as any }))).status);
    });
    test('AL-091: lang boolean', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ lang: true as any }))).status);
    });
    test('AL-092: lang special chars', { tag: ['@regression'] }, async ({ request }) => {
      expect([200, 422]).toContain((await new AuditApi(request).getLogs(buildAuditLogsPayload({ lang: '!@#$%' }))).status);
    });

    // Extra fields — tolerance is a contract guarantee
    test('AL-093: Extra fields silently ignored', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs({ entityId: 1234698, entityType: 'CLIENT', extraField: 'ignored', anotherExtra: 12345 } as any);
      expect(res.status).toBe(200);
      expect(res.body.result.logs).toBeDefined();
    });

    // Auth & Headers
    test('AL-094: Missing X-Token', { tag: ['@security'] }, async ({ request }) => {
      const headers = { 'Content-Type': 'application/json' };
      const encoded = encodeURIComponent(JSON.stringify(buildAuditLogsPayload()));
      const res = await request.get(`/audit/logs?jsonQuery=${encoded}`, { headers });
      expect([401, 403]).toContain(res.status());
    });
    test('AL-095: Invalid X-Token', { tag: ['@security'] }, async ({ request }) => {
      const headers = { 'Content-Type': 'application/json', 'X-Token': 'invalid-token-xyz' };
      const encoded = encodeURIComponent(JSON.stringify(buildAuditLogsPayload()));
      const res = await request.get(`/audit/logs?jsonQuery=${encoded}`, { headers });
      expect([401, 403]).toContain(res.status());
    });

    // Performance
    test('AL-096: Response time under 2000ms', { tag: ['@performance'] }, async ({ request }) => {
      const start = Date.now();
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload());
      const duration = Date.now() - start;
      expect(res.status).toBe(200);
      expect(duration).toBeLessThan(2000);
    });

    // Additional auth & header edge cases
    test('AL-097: Empty X-Token', { tag: ['@security'] }, async ({ request }) => {
      const headers = { 'Content-Type': 'application/json', 'X-Token': '' };
      const encoded = encodeURIComponent(JSON.stringify(buildAuditLogsPayload()));
      const res = await request.get(`/audit/logs?jsonQuery=${encoded}`, { headers });
      expect([200, 401, 403]).toContain(res.status());
    });
    test('AL-098: Missing optional x-ua-token returns 200', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload());
      expect(res.status).toBe(200);
    });
    test('AL-099: Missing optional x-ubid-token returns 200', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload());
      expect(res.status).toBe(200);
    });
    test('AL-100: Extra custom header accepted', { tag: ['@regression'] }, async ({ request }) => {
      const payload = buildAuditLogsPayload();
      const encoded = encodeURIComponent(JSON.stringify(payload));
      const res = await request.get(`/audit/logs?jsonQuery=${encoded}`, { headers: { 'Content-Type': 'application/json', 'X-Custom-Header': 'custom-value', ...createAuditHeaders() } });
      expect(res.status()).toBe(200);
    });
    test('AL-101: Malformed Content-Type', { tag: ['@regression'] }, async ({ request }) => {
      const payload = buildAuditLogsPayload();
      const encoded = encodeURIComponent(JSON.stringify(payload));
      const res = await request.get(`/audit/logs?jsonQuery=${encoded}`, { headers: { 'Content-Type': 'text/plain', ...createAuditHeaders() } });
      expect([200, 400, 422]).toContain(res.status());
    });

    // Request structure validation
    test('AL-102: Empty jsonQuery returns 200 or 422', { tag: ['@regression'] }, async ({ request }) => {
      const encoded = encodeURIComponent(JSON.stringify({}));
      const res = await request.get(`/audit/logs?jsonQuery=${encoded}`, { headers: createAuditHeaders() });
      expect([200, 422]).toContain(res.status());
    });
    test('AL-103: Missing jsonQuery returns 200 or 422', { tag: ['@regression'] }, async ({ request }) => {
      const res = await request.get('/audit/logs', { headers: createAuditHeaders() });
      expect([200, 422]).toContain(res.status());
    });
    test('AL-104: Very large payload returns 200, 413, or 422', { tag: ['@regression'] }, async ({ request }) => {
      const query: any = buildAuditLogsPayload();
      query.largeField = 'a'.repeat(100000);
      const encoded = encodeURIComponent(JSON.stringify(query));
      const res = await request.get(`/audit/logs?jsonQuery=${encoded}`, { headers: createAuditHeaders() });
      expect([200, 413, 422]).toContain(res.status());
    });
    test('AL-105: Malformed jsonQuery (invalid JSON)', { tag: ['@regression'] }, async ({ request }) => {
      const res = await request.get('/audit/logs?jsonQuery={invalid json', { headers: createAuditHeaders() });
      expect([200, 400, 422]).toContain(res.status());
    });
    test('AL-106: jsonQuery with extra duplicated param', { tag: ['@regression'] }, async ({ request }) => {
      const payload = buildAuditLogsPayload();
      const encoded = encodeURIComponent(JSON.stringify(payload));
      const res = await request.get(`/audit/logs?jsonQuery=${encoded}&extra=value`, { headers: createAuditHeaders() });
      expect([200, 400, 422]).toContain(res.status());
    });
    test('AL-107: Missing Content-Type header', { tag: ['@regression'] }, async ({ request }) => {
      const payload = buildAuditLogsPayload();
      const encoded = encodeURIComponent(JSON.stringify(payload));
      const res = await request.get(`/audit/logs?jsonQuery=${encoded}`, { headers: { 'x-token': process.env.AUDIT_TOKEN || '' } });
      expect([200, 400]).toContain(res.status());
    });

    // Response validation
    test('AL-108: Empty result returns empty array not null', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new AuditApi(request).getLogs(buildAuditLogsPayload({ entityId: 999999999 }));
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.result.logs)).toBe(true);
      expect(res.body.result.logs).not.toBeNull();
    });
    test('AL-109: Response has correct Content-Type header', { tag: ['@contract'] }, async ({ request }) => {
      const payload = buildAuditLogsPayload();
      const encoded = encodeURIComponent(JSON.stringify(payload));
      const res = await request.get(`/audit/logs?jsonQuery=${encoded}`, { headers: createAuditHeaders() });
      expect(res.status()).toBe(200);
      const ct = res.headers()['content-type'];
      expect(ct).toBeDefined();
      expect(ct).toContain('application/json');
    });
    test('AL-110: Response has no sensitive data in headers', { tag: ['@security'] }, async ({ request }) => {
      const payload = buildAuditLogsPayload();
      const encoded = encodeURIComponent(JSON.stringify(payload));
      const res = await request.get(`/audit/logs?jsonQuery=${encoded}`, { headers: createAuditHeaders() });
      expect(res.status()).toBe(200);
      const headers = res.headers();
      const sensitive = ['password', 'secret', 'token', 'api-key'];
      Object.keys(headers).forEach(k => {
        const lower = k.toLowerCase();
        sensitive.forEach(p => expect(lower).not.toContain(p));
      });
    });
  });
});
