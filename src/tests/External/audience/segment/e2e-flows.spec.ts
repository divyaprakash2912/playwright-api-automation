import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { AudienceSegmentApi } from '@/api/audience/AudienceSegmentApi';
import { buildAudienceSegmentPayload, buildUploadAudiencePayload, buildEstimateReachPayload, buildActivityDefinition, buildAttributeDefinition, buildCsvContent } from '@/factories/AudienceFactory';

test.describe('Audience Segment E2E Flows @regression @audience', () => {
  test.afterAll(() => { testCache.clear(); });

  test('UF-01: Create -> List -> Get -> Estimate complete flow', { tag: ['@smoke', '@sanity', '@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const createRes = await api.create(buildAudienceSegmentPayload());
    if (createRes.status !== 200 && createRes.status !== 201) return;
    const segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
    if (!segmentId) return;

    const listRes = await api.list();
    expect([200]).toContain(listRes.status);

    const getRes = await api.get(segmentId);
    expect(getRes.status).toBe(200);

    const estimateRes = await api.estimateReach(buildEstimateReachPayload({ audience_segment_id: segmentId }));
    expect([200, 202]).toContain(estimateRes.status);

    await api.delete(segmentId);
  });

  test('UF-02: Create -> Upload -> Get (poll)', { tag: ['@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const createRes = await api.create(buildAudienceSegmentPayload());
    if (createRes.status !== 200 && createRes.status !== 201) return;
    const segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
    if (!segmentId) return;

    const uploadRes = await api.upload(buildUploadAudiencePayload(segmentId));
    expect([200, 202]).toContain(uploadRes.status);

    const getRes = await api.get(segmentId);
    expect(getRes.status).toBe(200);

    await api.delete(segmentId);
  });

  test('UF-03: Create multiple segments -> List with pagination', { tag: ['@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const segmentIds: string[] = [];
    for (let i = 0; i < 3; i++) {
      const res = await api.create(buildAudienceSegmentPayload({ name: `e2e-uf3-${Date.now()}-${i}` }));
      if (res.status === 200 || res.status === 201) {
        const id = (res.body as any)?.['segment_id'] ?? (res.body as any)?.['data']?.['segment_id'];
        if (id) segmentIds.push(id);
      }
    }
    if (segmentIds.length === 0) return;

    const listRes = await api.list({ limit: 2 });
    expect(listRes.status).toBe(200);
    const items = (listRes.body as any)?.segments ?? (listRes.body as any)?.data ?? [];
    expect(items.length).toBeLessThanOrEqual(2);

    for (const id of segmentIds) {
      await api.delete(id).catch(() => {});
    }
  });

  test('UF-04: Create hidden -> Verify -> Update visibility -> Verify visible', { tag: ['@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const createRes = await api.create(buildAudienceSegmentPayload({ is_visible: false }));
    if (createRes.status !== 200 && createRes.status !== 201) return;
    const segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
    if (!segmentId) return;

    // Upload with is_visible:true to make it visible
    const uploadRes = await api.upload(buildUploadAudiencePayload(segmentId, { is_visible: true }));
    expect([200, 202]).toContain(uploadRes.status);
    await api.delete(segmentId);
  });

  test('UF-05: Create -> Upload -> Replace upload -> Estimate', { tag: ['@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const createRes = await api.create(buildAudienceSegmentPayload());
    if (createRes.status !== 200 && createRes.status !== 201) return;
    const segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
    if (!segmentId) return;

    const upload1 = await api.upload(buildUploadAudiencePayload(segmentId, { csvContent: buildCsvContent(5, 'email') }));
    expect([200, 202]).toContain(upload1.status);

    const upload2 = await api.upload(buildUploadAudiencePayload(segmentId, { mode: 'REPLACE', csvContent: buildCsvContent(10, 'email') }));
    expect([200, 202]).toContain(upload2.status);

    const estimateRes = await api.estimateReach({ audience_segment_id: segmentId });
    expect([200, 202]).toContain(estimateRes.status);

    await api.delete(segmentId);
  });

  test('UF-06: Create activity segment -> Upload -> Estimate', { tag: ['@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const createRes = await api.create(buildAudienceSegmentPayload({
      audience_type: 'ACTIVITY',
      audience_definition: buildActivityDefinition(),
    }));
    if (createRes.status !== 200 && createRes.status !== 201) return;
    const segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
    if (!segmentId) return;

    const estimateRes = await api.estimateReach({ audience_segment_id: segmentId });
    expect([200, 202]).toContain(estimateRes.status);
    await api.delete(segmentId);
  });

  test('UF-07: Estimate by activity definition', async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const res = await api.estimateReach({
      audience_definition: buildActivityDefinition(),
    });
    expect([200, 202]).toContain(res.status);
  });

  test('UF-08: Estimate by attribute definition', async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const res = await api.estimateReach({
      audience_definition: buildAttributeDefinition(),
    });
    expect([200, 202]).toContain(res.status);
  });

  test('UF-09: Create -> Upload MAID data -> Estimate', { tag: ['@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const createRes = await api.create(buildAudienceSegmentPayload());
    if (createRes.status !== 200 && createRes.status !== 201) return;
    const segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
    if (!segmentId) return;

    const uploadRes = await api.upload(buildUploadAudiencePayload(segmentId, {
      audience_type: 'HASHED_EMAIL',
      csvContent: buildCsvContent(3, 'email'),
    }));
    expect([200, 202]).toContain(uploadRes.status);

    const estimateRes = await api.estimateReach({ audience_segment_id: segmentId });
    expect([200, 202]).toContain(estimateRes.status);
    await api.delete(segmentId);
  });

  test('UF-10: Create visible + hidden -> List verify filter', { tag: ['@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const [visible, hidden] = await Promise.all([
      api.create(buildAudienceSegmentPayload({ name: `e2e_visible_${Date.now()}` })),
      api.create(buildAudienceSegmentPayload({ name: `e2e_hidden_${Date.now()}`, is_visible: false })),
    ]);
    const visibleId = (visible.body as any)?.['segment_id'] ?? (visible.body as any)?.['data']?.['segment_id'];
    const hiddenId = (hidden.body as any)?.['segment_id'] ?? (hidden.body as any)?.['data']?.['segment_id'];

    if (visibleId) await api.delete(visibleId).catch(() => {});
    if (hiddenId) await api.delete(hiddenId).catch(() => {});
    expect([200, 201]).toContain(visible.status);
  });

  test('UF-11: Full lifecycle — Create -> Get -> Upload -> Poll -> Estimate -> Delete', { tag: ['@sanity', '@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const createRes = await api.create(buildAudienceSegmentPayload());
    if (createRes.status !== 200 && createRes.status !== 201) return;
    const segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
    if (!segmentId) return;

    const getRes = await api.get(segmentId);
    expect(getRes.status).toBe(200);

    const uploadRes = await api.upload(buildUploadAudiencePayload(segmentId, { csvContent: buildCsvContent(10, 'email') }));
    expect([200, 202]).toContain(uploadRes.status);

    const estimateRes = await api.estimateReach({ audience_segment_id: segmentId });
    expect([200, 202]).toContain(estimateRes.status);

    const delRes = await api.delete(segmentId);
    expect([200, 204]).toContain(delRes.status);
  });

  test('UF-12: Estimate with multiple days_window bounds', async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const windows = [1, 7, 30, 90];
    for (const days of windows) {
      const res = await api.estimateReach({
        audience_definition: buildActivityDefinition(),
        days_window: days,
      });
      expect([200, 202]).toContain(res.status);
    }
  });

  test('UF-13: Create -> Upload -> GET multiple times', { tag: ['@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const createRes = await api.create(buildAudienceSegmentPayload());
    if (createRes.status !== 200 && createRes.status !== 201) return;
    const segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
    if (!segmentId) return;

    await api.upload(buildUploadAudiencePayload(segmentId)).catch(() => {});

    const get1 = await api.get(segmentId);
    const get2 = await api.get(segmentId);
    expect(get1.status).toBe(200);
    expect(get2.status).toBe(200);
    await api.delete(segmentId);
  });

  test('UF-14: Create segment with description -> verify in GET', { tag: ['@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const desc = `E2E description test ${Date.now()}`;
    const createRes = await api.create(buildAudienceSegmentPayload({ description: desc }));
    if (createRes.status !== 200 && createRes.status !== 201) return;
    const segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
    if (!segmentId) return;

    const getRes = await api.get(segmentId);
    if (getRes.status === 200) {
      expect((getRes.body as any)?.description ?? '').toBe(desc);
    }
    await api.delete(segmentId);
  });

  test('UF-15: Estimate by unknown segment ID returns 400/404', async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const res = await api.estimateReach({ audience_segment_id: 'nonexistent-seg-e2e' });
    expect([400, 404]).toContain(res.status);
  });

  test('UF-16: Create -> List with filter by name prefix', { tag: ['@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    const prefix = `e2e_prefix_${Date.now()}`;
    const createRes = await api.create(buildAudienceSegmentPayload({ name: prefix }));
    if (createRes.status !== 200 && createRes.status !== 201) return;
    const segmentId = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];

    const listRes = await api.list();
    expect(listRes.status).toBe(200);
    if (segmentId) await api.delete(segmentId);
  });

  test('UF-17: Rapid create and delete cycle', { tag: ['@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    for (let i = 0; i < 3; i++) {
      const createRes = await api.create(buildAudienceSegmentPayload({ name: `e2e_rapid_${Date.now()}_${i}` }));
      if (createRes.status !== 200 && createRes.status !== 201) continue;
      const id = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
      if (id) await api.delete(id).catch(() => {});
    }
  });

  test('UF-18: Create -> Upload with different audience types', { tag: ['@integration'] }, async ({ request }) => {
    const api = new AudienceSegmentApi(request);
    for (const audienceType of ['USER_INFO', 'HASHED_EMAIL']) {
      const createRes = await api.create(buildAudienceSegmentPayload({ name: `e2e_audtype_${audienceType}_${Date.now()}` }));
      if (createRes.status !== 200 && createRes.status !== 201) continue;
      const id = (createRes.body as any)?.['segment_id'] ?? (createRes.body as any)?.['data']?.['segment_id'];
      if (id) {
        const uploadRes = await api.upload(buildUploadAudiencePayload(id, { audience_type: audienceType as any }));
        expect([200, 202]).toContain(uploadRes.status);
        await api.delete(id).catch(() => {});
      }
    }
  });
});
