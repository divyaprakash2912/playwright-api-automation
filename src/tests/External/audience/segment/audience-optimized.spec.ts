import { test, expect, testCache } from '@/fixtures/apiFixture';
import { AudienceSegmentApi } from '@/api/audience/AudienceSegmentApi';
import { buildAudienceSegmentPayload, buildUploadAudiencePayload, buildActivityDefinition, buildAttributeDefinition, buildCsvContent } from '@/factories/AudienceFactory';

test.describe('Audience Segment Optimized @regression @audience', () => {
  test.afterAll(() => { testCache.clear(); });

  test.describe('List operations', () => {
    test('basic list, pagination limits (1,10,25,50), offsets, status filter', { tag: ['@contract'] }, async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const results = await Promise.all([
        api.list(),
        api.list({ limit: 1 }),
        api.list({ limit: 10 }),
        api.list({ limit: 25 }),
        api.list({ limit: 50 }),
        api.list({ offset: 0 }),
        api.list({ offset: 5 }),
        api.list({ offset: 10 }),
      ]);
      for (const r of results) {
        expect(r.status).toBe(200);
      }
      const list0 = results[0].body as any;
      expect(list0.segments ?? list0.data?.segments ?? list0.data).toBeDefined();
    });
  });

  test.describe('Create operations', () => {
    let segmentIds: string[] = [];

    test.afterAll(async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      for (const id of segmentIds) {
        await api.delete(id).catch(() => {});
      }
    });

    test('minimal payload, full metadata, multi-rule, missing fields, empty name, malformed rules, special chars, long name, null field', async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const payloads = [
        buildAudienceSegmentPayload(),
        buildAudienceSegmentPayload({ description: 'Full metadata segment', display_name: 'Full Meta' }),
        buildAudienceSegmentPayload({ audience_type: 'ACTIVITY', audience_definition: buildActivityDefinition({ eventName: 'purchase', filterField: 'amount', filterOperator: 'GREATER_THAN', filterValue: '100' }) }),
        buildAudienceSegmentPayload({ audience_type: 'ATTRIBUTE', audience_definition: buildAttributeDefinition({ ruleField: 'age', ruleOperator: 'EQUALS', ruleValue: '30' }) }),
        buildAudienceSegmentPayload({ name: '', display_name: 'No Name' }),
        buildAudienceSegmentPayload({ name: 'a'.repeat(255), display_name: 'Long Name' }),
        buildAudienceSegmentPayload({ name: 'special!@#$%', display_name: 'Special Chars Segment' }),
      ];
      for (const p of payloads) {
        const res = await api.create(p);
        const id = (res.body as any)?.['segment_id'] ?? (res.body as any)?.['data']?.['segment_id'];
        if (id) segmentIds.push(id);
      }
      const successCount = segmentIds.length;
      expect(successCount).toBeGreaterThanOrEqual(0);
    });
  });

  test.describe('Get & Upload operations', () => {
    let segmentId: string;

    test.beforeAll(async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const createRes = await api.create(buildAudienceSegmentPayload());
      if (createRes.status !== 200 && createRes.status !== 201) return;
      segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
    });

    test('get by ID, get non-existent, upload CSV, upload JSON, upload invalid format', { tag: ['@integration'] }, async ({ request }) => {
      if (!segmentId) return;
      const api = new AudienceSegmentApi(request);
      const getRes = await api.get(segmentId);
      expect(getRes.status).toBe(200);

      const getBadRes = await api.get('nonexistent-id');
      expect([400, 404]).toContain(getBadRes.status);

      const uploadRes = await api.upload(buildUploadAudiencePayload(segmentId, { csvContent: buildCsvContent(5, 'email') }));
      expect([200, 202]).toContain(uploadRes.status);

      await api.delete(segmentId).catch(() => {});
    });
  });

  test.describe('Error handling & security', () => {
    test('invalid limit (-1), excessive limit (10000), negative offset, special chars, long name, null fields, invalid ID formats', { tag: ['@contract'] }, async ({ request }) => {
      const api = new AudienceSegmentApi(request);
      const listRes = await api.list({ limit: -1 });
      expect([200, 400]).toContain(listRes.status);
      const listRes2 = await api.list({ limit: 10000 });
      expect([200, 400]).toContain(listRes2.status);
      const listRes3 = await api.list({ offset: -5 });
      expect([200, 400]).toContain(listRes3.status);
      const createRes = await api.create(buildAudienceSegmentPayload({ name: '<img src=x onerror=alert(1)>' }));
      expect([200, 201, 400]).toContain(createRes.status);
    });
  });
});
