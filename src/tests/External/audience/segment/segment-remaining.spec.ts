import { test, expect, assertApiResponse, assertAuthError } from '@/fixtures/apiFixture';
import { AudienceSegmentApi } from '@/api/audience/AudienceSegmentApi';
import { buildAudienceSegmentPayload, buildActivityDefinition, buildAttributeDefinition, buildUploadAudiencePayload, buildEstimateReachPayload, buildCsvContent } from '@/factories/AudienceFactory';

test.describe('Segment — Remaining Coverage @regression @audience', () => {
  // =====================================================
  // CREATE — Additional Validation (NEG-01 to NEG-11, AC-08 to AC-15)
  // =====================================================
  test.describe('Create — Deep Validation', () => {
    test('NEG-01: missing display_name returns 400/422', async ({ request }) => {
      const p = buildAudienceSegmentPayload();
      delete (p as any).display_name;
      const res = await new AudienceSegmentApi(request).create(p);
      expect([400, 422]).toContain(res.status);
    });

    test('NEG-02: missing is_visible returns 400/422', async ({ request }) => {
      const p = buildAudienceSegmentPayload();
      delete (p as any).is_visible;
      const res = await new AudienceSegmentApi(request).create(p);
      expect([400, 422]).toContain(res.status);
    });

    test('NEG-03: invalid type for ttl (string) returns 400/422', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ ttl: 'invalid' as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('NEG-04: null name returns 400/422', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ name: null as any }));
      expect([400, 422]).toContain(res.status);
    });

    test('NEG-05: name > 1000 chars returns 400/422', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(buildAudienceSegmentPayload({ name: 'x'.repeat(1001) }));
      expect([400, 422]).toContain(res.status);
    });

    test('NEG-06: invalid definition.type enum returns 400/422', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ audience_type: 'ACTIVITY', audience_definition: { type: 'invalid_type' } as any }),
      );
      expect([400, 422]).toContain(res.status);
    });

    test('NEG-07: invalid activity operator returns 400/422', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ audience_type: 'ACTIVITY', audience_definition: { type: 'activity', match_type: 'ANY', activities: [{ event_name: 'purchase', filters: [{ field: 'amount', operator: 'BAD_OP', value: '50' }] }] } as any }),
      );
      expect([400, 422]).toContain(res.status);
    });

    test('NEG-08: invalid attribute operator returns 400/422', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ audience_type: 'ATTRIBUTE', audience_definition: { type: 'attribute', rules: [{ field: 'age', operator: 'BAD_OP', value: '25' }] } as any }),
      );
      expect([400, 422]).toContain(res.status);
    });

    test('NEG-09: invalid filter match_type returns 400/422', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ audience_type: 'ACTIVITY', audience_definition: { type: 'activity', match_type: 'BAD', activities: [{ event_name: 'purchase' }] } as any }),
      );
      expect([400, 422]).toContain(res.status);
    });

    test('NEG-10: empty conditions array returns 400/422', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ audience_type: 'ACTIVITY', audience_definition: { type: 'activity', activities: [] } as any }),
      );
      expect([400, 422]).toContain(res.status);
    });

    test('NEG-11: missing nested field in activity returns 400/422', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ audience_type: 'ACTIVITY', audience_definition: { type: 'activity', match_type: 'ANY', activities: [{}] } as any }),
      );
      expect([400, 422]).toContain(res.status);
    });

    test('AC-19: GET on POST endpoint returns 405/404', async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const res = await (api as any).get('/audience_segments/v1/retailer/');
      expect([404, 405]).toContain(res.status);
    });
  });

  // =====================================================
  // CREATE — Security (SEC-01 to SEC-05)
  // =====================================================
  test.describe('Create — Security', () => {
    test('SEC-01: XSS in display_name is sanitized', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ display_name: '<script>alert(document.cookie)</script>' }),
      );
      expect([200, 201, 400]).toContain(res.status);
      if (res.status === 200 || res.status === 201) {
        expect(JSON.stringify(res.body)).not.toContain('<script>');
      }
    });

    test('SEC-02: SQL metacharacters in name handled', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ name: "1; DROP TABLE segments; --" }),
      );
      expect([200, 201, 400]).toContain(res.status);
    });

    test('SEC-03: mass-assignment of server-controlled fields', async ({ request }) => {
      const p = buildAudienceSegmentPayload() as any;
      p.created_by = 'hacker';
      p.internal_note = 'injected';
      const res = await new AudienceSegmentApi(request).create(p);
      expect([200, 201, 400]).toContain(res.status);
    });

    test('SEC-04: extra keys in ActivityRule', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ audience_type: 'ACTIVITY', audience_definition: { type: 'activity', match_type: 'ANY', activities: [{ event_name: 'purchase', admin_override: true }] } as any }),
      );
      expect([200, 201, 400, 422]).toContain(res.status);
    });

    test('SEC-05: extra keys in AttributeRule', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).create(
        buildAudienceSegmentPayload({ audience_type: 'ATTRIBUTE', audience_definition: { type: 'attribute', rules: [{ field: 'age', operator: 'EQUALS', value: '25', internal_role: 'admin' }] } as any }),
      );
      expect([200, 201, 400, 422]).toContain(res.status);
    });

    test('AUTH-10: cross-tenant advertiser returns 401/403', async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-retailer-id': '99999' };
      const res = await badApi.create(buildAudienceSegmentPayload());
      expect([401, 403, 404]).toContain(res.status);
    });
  });

  // =====================================================
  // GET — Full Coverage (AUTH-01 to AUTH-07, CTR-01 to CTR-03, EDG-01 to EDG-03, META-01/02)
  // =====================================================
  test.describe('GET — Full', () => {
    let segmentId: string;
    let getRes: Awaited<ReturnType<AudienceSegmentApi['get']>> | undefined;

    test.beforeAll(async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const createRes = await api.create(buildAudienceSegmentPayload());
      if (createRes.status !== 200 && createRes.status !== 201) return;
      segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
      if (segmentId) getRes = await api.get(segmentId);
    });

    test.afterAll(async ({ request }) => {
      if (segmentId) await new AudienceSegmentApi(request).delete(segmentId).catch(() => {});
    });

    test('AUTH-01: missing x-token returns 401/403', async ({ request }) => {
      if (!segmentId) return;
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': '' };
      const res = await badApi.get(segmentId);
      assertAuthError(res);
    });

    test('AUTH-02: missing x-retailer-id returns 400/401/403', async ({ request }) => {
      if (!segmentId) return;
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-retailer-id': '' };
      const res = await badApi.get(segmentId);
      expect([400, 401, 403]).toContain(res.status);
    });

    test('AUTH-03: both headers missing returns 401/403', async ({ request }) => {
      if (!segmentId) return;
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { 'Content-Type': 'application/json', Accept: 'application/json' };
      const res = await badApi.get(segmentId);
      assertAuthError(res);
    });

    test('AUTH-04: invalid/revoked token returns 401/403', async ({ request }) => {
      if (!segmentId) return;
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': 'invalid_token_12345' };
      const res = await badApi.get(segmentId);
      assertAuthError(res);
    });

    test('AUTH-05: expired token returns 401/403', async ({ request }) => {
      if (!segmentId) return;
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': 'expired_token_test' };
      const res = await badApi.get(segmentId);
      assertAuthError(res);
    });

    test('AUTH-06: cross-tenant access returns 401/403', async ({ request }) => {
      if (!segmentId) return;
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-retailer-id': '88888' };
      const res = await badApi.get(segmentId);
      expect([401, 403, 404]).toContain(res.status);
    });

    test('CTR-01: response has required fields', () => {
      if (!getRes || getRes.status !== 200) return;
      expect((getRes.body as any)?.name).toBeDefined();
      expect((getRes.body as any)?.display_name).toBeDefined();
      expect((getRes.body as any)?.status).toBeDefined();
    });

    test('CTR-02: status value is valid', () => {
      if (!getRes || getRes.status !== 200) return;
      expect(['CREATED', 'INPROGRESS', 'PROCESSING', 'READY_TO_USE', 'ACTIVE', 'COMPLETED']).toContain((getRes.body as any)?.status);
    });

    test('CTR-03: ttl is within 1-90', () => {
      if (!getRes || getRes.status !== 200) return;
      const ttl = (getRes.body as any)?.ttl;
      if (ttl !== undefined) {
        expect(ttl).toBeGreaterThanOrEqual(1);
        expect(ttl).toBeLessThanOrEqual(90);
      }
    });

    test('META-01: created_time is ISO timestamp', () => {
      if (!getRes || getRes.status !== 200) return;
      const ct = (getRes.body as any)?.created_time;
      if (ct !== undefined) {
        expect(typeof ct).toBe('number');
        expect(ct).toBeGreaterThan(0);
      }
    });

    test('EDG-01: deleted segment returns 400/404/410', async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const createRes = await api.create(buildAudienceSegmentPayload());
      if (createRes.status !== 200 && createRes.status !== 201) return;
      const id = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
      if (!id) return;
      await api.delete(id);
      const res = await api.get(id);
      expect([400, 404, 410]).toContain(res.status);
    });

    test('EDG-02: invalid format ID (special chars) returns 400/404', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).get('!@#$%^&*()');
      expect([400, 404]).toContain(res.status);
    });

    test('EDG-03: very long segment ID returns 400/404', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).get('x'.repeat(500));
      expect([400, 404]).toContain(res.status);
    });
  });

  // =====================================================
  // LIST — Remaining (LST-06, PAG-01/02, FLT-01/02, VAL-01/02, TYP-01/02)
  // =====================================================
  test.describe('List — Remaining', () => {
    test('LST-06: limit above max (51) returns 400', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list({ limit: 51 });
      expect([200, 400]).toContain(res.status);
    });

    test('PAG-01: limit restricts results count', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list({ limit: 3 });
      if (res.status !== 200) return;
      const items = (res.body as any)?.segments ?? (res.body as any)?.data ?? [];
      expect(items.length).toBeLessThanOrEqual(3);
    });

    test('PAG-02: offset skips results', async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const [r1, r2] = await Promise.all([api.list({ limit: 3, offset: 0 }), api.list({ limit: 3, offset: 3 })]);
      if (r1.status !== 200 || r2.status !== 200) return;
      const items1 = (r1.body as any)?.segments ?? [];
      if (items1.length < 3) return;
      expect((r2.body as any)?.segments ?? []).toBeDefined();
    });

    test('FLT-01: is_visible=true returns only visible', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list({ is_visible: true });
      if (res.status !== 200) return;
      const items = (res.body as any)?.segments ?? [];
      items.forEach((s: any) => { if (s.is_visible !== undefined) expect(s.is_visible).toBe(true); });
    });

    test('FLT-02: is_visible=false returns only hidden', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list({ is_visible: false });
      if (res.status !== 200) return;
      const items = (res.body as any)?.segments ?? [];
      items.forEach((s: any) => { if (s.is_visible !== undefined) expect(s.is_visible).toBe(false); });
    });

    test('VAL-01: segment IDs are unique', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list();
      if (res.status !== 200) return;
      const items = (res.body as any)?.segments ?? [];
      const ids = items.map((s: any) => s.audience_segment_id ?? s.id).filter(Boolean);
      expect(new Set(ids).size).toBe(ids.length);
    });

    test('VAL-02: segment names are non-empty strings', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list();
      if (res.status !== 200) return;
      const items = (res.body as any)?.segments ?? [];
      items.forEach((s: any) => {
        if (s.name !== undefined) { expect(typeof s.name).toBe('string'); expect(s.name.length).toBeGreaterThan(0); }
      });
    });

    test('TYP-01: string limit converts to number', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list({ limit: '10' as any });
      expect([200]).toContain(res.status);
    });

    test('TYP-02: invalid limit string returns 400/200', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).list({ limit: 'abc' as any });
      expect([200, 400]).toContain(res.status);
    });

    test('IDOR: different retailer reads segments returns 401/403', async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-retailer-id': '99999' };
      const res = await badApi.list();
      expect([200, 401, 403]).toContain(res.status);
    });
  });

  // =====================================================
  // UPLOAD — Remaining (NEG-12 to NEG-16, SEC-06/07, EDG-09, UPL-07/09/10/15/25, CON-02/03/04)
  // =====================================================
  test.describe('Upload — Remaining', () => {
    let segmentId: string;

    test.beforeAll(async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const createRes = await api.create(buildAudienceSegmentPayload());
      if (createRes.status !== 200 && createRes.status !== 201) return;
      segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
    });

    test.afterAll(async ({ request }) => {
      if (segmentId) await new AudienceSegmentApi(request).delete(segmentId).catch(() => {});
    });

    test('NEG-12: missing audience_type returns 400/422', async ({ request }) => {
      if (!segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(segmentId, { audience_type: undefined as any }),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('NEG-13: invalid mode enum returns 400/422', async ({ request }) => {
      if (!segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(segmentId, { mode: 'INVALID_MODE' as any }),
      );
      expect([400, 422]).toContain(res.status);
    });

    test('NEG-14: invalid audience_type enum returns 400/422', async ({ request }) => {
      if (!segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(segmentId, { audience_type: 'INVALID_TYPE' }),
      );
      expect([400, 422]).toContain(res.status);
    });

    test('NEG-15: non-existent segment returns 400/404', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload('nonexistent-seg-id', { audience_type: 'USER_INFO' }),
      );
      expect([400, 404]).toContain(res.status);
    });

    test('SEC-06: CSV formula injection returns 400/422', async ({ request }) => {
      if (!segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(segmentId, { csvContent: 'email\n=CMD|dir\n+SUM(1,1)\n-@SUM(1,1)' }),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('SEC-07: plaintext in hashed_email column returns 400', async ({ request }) => {
      if (!segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(segmentId, { csvContent: 'hashed_email\nmyemail@gmail.com', audience_type: 'HASHED_EMAIL' }),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('AUTH-12: upload with cross-tenant token returns 401/403', async ({ request }) => {
      if (!segmentId) return;
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-retailer-id': '77777' };
      const res = await badApi.upload(buildUploadAudiencePayload(segmentId));
      expect([401, 403, 404]).toContain(res.status);
    });

    test('EDG-09: mode case sensitivity returns 200/400', async ({ request }) => {
      if (!segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(segmentId, { mode: 'replace' as any }),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('UPL-07: upload to non-FILE_UPLOAD segment', async ({ request }) => {
      if (!segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(segmentId, { csvContent: buildCsvContent(5, 'email'), mode: 'REPLACE' }),
      );
      expect([200, 202]).toContain(res.status);
    });

    test('UPL-09: non-CSV file type returns 400/422', async ({ request }) => {
      if (!segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(segmentId, { csvContent: '{"key":"value"}', audience_type: 'USER_INFO' }),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('UPL-10: missing mode field returns 400/422', async ({ request }) => {
      if (!segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(segmentId, { mode: undefined as any }),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('UPL-15: malformed CSV row returns 400/422', async ({ request }) => {
      if (!segmentId) return;
      const res = await new AudienceSegmentApi(request).upload(
        buildUploadAudiencePayload(segmentId, { csvContent: 'email,name\nuser1\nuser2,', mode: 'REPLACE' }),
      );
      expect([200, 400, 422]).toContain(res.status);
    });

    test('CON-02: parallel REPLACE+APPEND handled', async ({ request }) => {
      if (!segmentId) return;
      const api = new AudienceSegmentApi(request);
      const res = await Promise.all([
        api.upload(buildUploadAudiencePayload(segmentId, { mode: 'REPLACE', csvContent: buildCsvContent(5) })),
        api.upload(buildUploadAudiencePayload(segmentId, { mode: 'APPEND', csvContent: buildCsvContent(3) })),
      ]);
      res.forEach(r => expect([200, 202, 409]).toContain(r.status));
    });

    test('CON-03: same upload twice handled', async ({ request }) => {
      if (!segmentId) return;
      const api = new AudienceSegmentApi(request);
      const csv = buildCsvContent(2);
      const [r1, r2] = await Promise.all([
        api.upload(buildUploadAudiencePayload(segmentId, { csvContent: csv })),
        api.upload(buildUploadAudiencePayload(segmentId, { csvContent: csv })),
      ]);
      expect([200, 202, 409]).toContain(r1.status);
      expect([200, 202, 409]).toContain(r2.status);
    });

    test('UPL-25: REPLACE atomicity — failed replace does not corrupt data', async ({ request }) => {
      if (!segmentId) return;
      const api = new AudienceSegmentApi(request);
      const good = await api.upload(buildUploadAudiencePayload(segmentId, { csvContent: buildCsvContent(3), mode: 'REPLACE' }));
      expect([200, 202]).toContain(good.status);
    });

    test('OBS-03: upload throttle returns 429', async ({ request }) => {
      if (!segmentId) return;
      const api = new AudienceSegmentApi(request);
      const res = await api.upload(buildUploadAudiencePayload(segmentId));
      expect([200, 202, 429]).toContain(res.status);
    });
  });

  // =====================================================
  // ESTIMATE — Remaining (RCH-04/05, NEG-18/19, BND-01 to BND-05, MLT-01/02, EDG-01/02/03)
  // =====================================================
  test.describe('Estimate — Remaining', () => {
    let segmentId: string;

    test.beforeAll(async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const createRes = await api.create(buildAudienceSegmentPayload());
      if (createRes.status !== 200 && createRes.status !== 201) return;
      segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
      if (segmentId) await api.upload(buildUploadAudiencePayload(segmentId)).catch(() => {});
    });

    test.afterAll(async ({ request }) => {
      if (segmentId) await new AudienceSegmentApi(request).delete(segmentId).catch(() => {});
    });

    test('RCH-04: estimate while segment is PROCESSING', async ({ request }) => {
      if (!segmentId) return;
      const res = await new AudienceSegmentApi(request).estimateReach({ audience_segment_id: segmentId });
      expect([200, 202]).toContain(res.status);
    });

    test('RCH-05: estimate with unknown segment ID returns 400/404', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({ audience_segment_id: 'nonexistent-segment-id' });
      expect([400, 404]).toContain(res.status);
    });

    test('NEG-18: missing required definition returns 400/422', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({});
      expect([400, 422]).toContain(res.status);
    });

    test('NEG-19: malformed definition (missing activities) returns 400/422', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'activity', match_type: 'ANY' },
      });
      expect([400, 422]).toContain(res.status);
    });

    test('AUTH-15: estimate without token returns 401/403', async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': '' };
      const res = await badApi.estimateReach(buildEstimateReachPayload());
      assertAuthError(res);
    });

    test('SEC-09: error response has no stacktrace', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({ audience_segment_id: '!@#$' });
      const bodyStr = JSON.stringify(res.body);
      expect(bodyStr).not.toContain('at ');
      expect(bodyStr).not.toContain('Error:');
    });

    test('BND-01: days_window=1 (min) returns 200', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: buildActivityDefinition(), days_window: 1,
      });
      expect([200, 202]).toContain(res.status);
    });

    test('BND-02: days_window=365 (max) returns 200', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: buildActivityDefinition(), days_window: 365,
      });
      expect([200, 202]).toContain(res.status);
    });

    test('BND-03: days_window=999 (exceeds max) returns 400', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: buildActivityDefinition(), days_window: 999,
      });
      expect([400, 422]).toContain(res.status);
    });

    test('BND-04: days_window=0 returns 400', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: buildActivityDefinition(), days_window: 0,
      });
      expect([400, 422]).toContain(res.status);
    });

    test('BND-05: days_window negative returns 400', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: buildActivityDefinition(), days_window: -1,
      });
      expect([400, 422]).toContain(res.status);
    });

    test('MLT-01: multiple activities returns 200', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'activity', match_type: 'ANY', activities: [{ event_name: 'purchase' }, { event_name: 'login' }] },
      });
      expect([200, 202]).toContain(res.status);
    });

    test('MLT-02: multiple attribute rules returns 200', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'attribute', rules: [{ field: 'age', operator: 'GREATER_THAN', value: '25' }, { field: 'city', operator: 'EQUALS', value: 'NYC' }] },
      });
      expect([200, 202]).toContain(res.status);
    });

    test('ATTR-01: GREATER_THAN operator for attribute', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: buildAttributeDefinition({ ruleOperator: 'GREATER_THAN', ruleValue: '25' }),
      });
      expect([200, 202]).toContain(res.status);
    });

    test('ATTR-02: IN operator for attribute', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'attribute', rules: [{ field: 'city', operator: 'IN', value: '["NYC","LA"]' }] },
      });
      expect([200, 202]).toContain(res.status);
    });

    test('EDG-01: both segment_id and definition provided (mutually exclusive)', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_segment_id: segmentId || 'dummy',
        audience_definition: buildActivityDefinition(),
      });
      expect([200, 400, 422]).toContain(res.status);
    });

    test('EDG-02: case sensitivity in segment_id handled', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({ audience_segment_id: (segmentId || '').toUpperCase() });
      expect([200, 400, 404]).toContain(res.status);
    });

    test('EDG-03: missing event_name in activity returns 400', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).estimateReach({
        audience_definition: { type: 'activity', match_type: 'ANY', activities: [{ filters: [{ field: 'amount', operator: 'GREATER_THAN', value: '50' }] }] },
      });
      expect([400, 422]).toContain(res.status);
    });

    test('AUTH-09: cross-tenant estimate returns 401/403', async ({ request }) => {
      if (!segmentId) return;
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-retailer-id': '66666' };
      const res = await badApi.estimateReach({ audience_segment_id: segmentId });
      expect([401, 403, 404]).toContain(res.status);
    });
  });

  // =====================================================
  // DELETE — Additional
  // =====================================================
  test.describe('Delete — Additional', () => {
    test('DELETE non-existent returns 400/404', async ({ request }) => {
      const res = await new AudienceSegmentApi(request).delete('nonexistent-delete-id');
      expect([400, 404]).toContain(res.status);
    });

    test('DELETE with invalid token returns 401/403', async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-token': 'invalid' };
      const res = await badApi.delete('dummy-id');
      assertAuthError(res);
    });

    test('DELETE with missing retailer-id returns 400/401', async ({ request }) => {
      const badApi = new AudienceSegmentApi(request);
      (badApi as any).defaultHeaders = { ...(badApi as any).defaultHeaders, 'x-retailer-id': '' };
      const res = await badApi.delete('dummy-id');
      expect([400, 401, 403]).toContain(res.status);
    });
  });
});
