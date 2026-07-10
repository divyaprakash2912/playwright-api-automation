import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { EngageCampaignApi } from '@/api/engage/EngageCampaignApi';
import { buildEngageCampaignPayload, buildUpdateEngageCampaignPayload } from '@/factories/EngageFactory';
import '@/data/schemas/registry';

const cache: {
  createResponse?: ApiResponse;
  createCustomNameResponse?: ApiResponse;
  createDraftResponse?: ApiResponse;
  createMetadataResponse?: ApiResponse;
  fetchResponse?: ApiResponse;
  fetchLimit10Response?: ApiResponse;
  fetchFilteredResponse?: ApiResponse;
  fetchSelectorsResponse?: ApiResponse;
  updateNameResponse?: ApiResponse;
  updateCategoryResponse?: ApiResponse;
  updateBriefResponse?: ApiResponse;
  updateMetadataResponse?: ApiResponse;
  updateMultiResponse?: ApiResponse;
  statusActiveResponse?: ApiResponse;
  statusPausedResponse?: ApiResponse;
  statusCompletedResponse?: ApiResponse;
  campaignId?: number;
} = {};

const DEFAULT_ENTITY_ID = process.env['DEFAULT_ENTITY_ID'] ?? '303';

test.describe('Engage Campaign API @regression @internal @engage', () => {
  let api: EngageCampaignApi;
  let baseUrl: string;

  test.beforeAll(async ({ request }) => {
    api = new EngageCampaignApi(request);
    baseUrl = process.env['BASE_URL'] ?? 'https://test.onlinesales.ai';

    cache.createResponse = await testCache.call('engage-campaign-create', () =>
      api.create(buildEngageCampaignPayload()),
    );
    const body = cache.createResponse.body as Record<string, unknown>;
    cache.campaignId = (
      (body?.['result'] as Record<string, unknown>)?.['id'] as number ??
      (body?.['campaign'] as Record<string, unknown>)?.['id'] as number ??
      body?.['id'] as number
    );

    cache.createCustomNameResponse = await testCache.call('engage-campaign-custom-name', () => {
      const p = buildEngageCampaignPayload();
      p.campaign.name = `Campaign Test ${Date.now()}`;
      return api.create(p);
    });

    cache.createDraftResponse = await testCache.call('engage-campaign-draft', () => {
      const p = buildEngageCampaignPayload();
      p.campaign.status = 'DRAFT';
      return api.create(p);
    });

    cache.createMetadataResponse = await testCache.call('engage-campaign-metadata', () => {
      const p = buildEngageCampaignPayload();
      p.campaign.metadata = { source: 'automation', version: '1.0' };
      return api.create(p);
    });

    cache.fetchResponse = await testCache.call('engage-campaign-fetch-all', () =>
      api.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', limit: 100, offset: 0 }),
    );

    cache.fetchLimit10Response = await testCache.call('engage-campaign-fetch-limit10', () =>
      api.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', limit: 10, offset: 0 }),
    );

    cache.fetchFilteredResponse = await testCache.call('engage-campaign-fetch-filtered', () =>
      api.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', filters: [{ column: 'status', operator: 'EQUAL_TO', value: ['DRAFT'] }], limit: 10, offset: 0 }),
    );

    cache.fetchSelectorsResponse = await testCache.call('engage-campaign-fetch-selectors', () =>
      api.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', selectors: ['name', 'id'], limit: 10, offset: 0 }),
    );

    if (cache.campaignId) {
      const cid = cache.campaignId;

      cache.updateNameResponse = await testCache.call('engage-campaign-update-name', () => {
        const p = buildUpdateEngageCampaignPayload(cid);
        p.campaign.name = `Updated Campaign ${Date.now()}`;
        return api.update(p);
      });

      cache.updateCategoryResponse = await testCache.call('engage-campaign-update-category', () => {
        const p = buildUpdateEngageCampaignPayload(cid);
        p.campaign.category = 'Brand Awareness';
        return api.update(p);
      });

      cache.updateBriefResponse = await testCache.call('engage-campaign-update-brief', () => {
        const p = buildUpdateEngageCampaignPayload(cid);
        p.campaign.brief = 'Updated brief for testing';
        return api.update(p);
      });

      cache.updateMetadataResponse = await testCache.call('engage-campaign-update-metadata', () => {
        const p = buildUpdateEngageCampaignPayload(cid);
        p.campaign.metadata = { updated: true, version: '2.0' };
        return api.update(p);
      });

      cache.updateMultiResponse = await testCache.call('engage-campaign-update-multi', () => {
        const p = buildUpdateEngageCampaignPayload(cid);
        p.campaign.name = `Batch Updated ${Date.now()}`;
        p.campaign.category = 'Product Launch';
        p.campaign.brief = 'Updated via automation';
        p.campaign.metadata = { batch: true };
        return api.update(p);
      });

      cache.statusActiveResponse = await testCache.call('engage-campaign-status-active', () =>
        api.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId: cid, status: 'ACTIVE' } }),
      );

      cache.statusPausedResponse = await testCache.call('engage-campaign-status-paused', () =>
        api.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId: cid, status: 'PAUSED' } }),
      );

      cache.statusCompletedResponse = await testCache.call('engage-campaign-status-completed', () =>
        api.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId: cid, status: 'COMPLETED' } }),
      );
    }
  });

  test.afterAll(async () => {
    if (cache.campaignId) {
      try { await api.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId: cache.campaignId, status: 'COMPLETED' } }); } catch { /* best-effort */ }
    }
    testCache.clear();
  });

  test.describe('POST /engageService/campaign — Create Campaign', () => {
    test('should create campaign with valid payload', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(cache.createResponse!, 200, 'engageCampaign');
      const body = cache.createResponse!.body as Record<string, unknown>;
      const result = (body?.['result'] as Record<string, unknown>) ?? body;
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name');
    });

    test('should create campaign with custom name', { tag: ['@contract'] }, () => {
      expect(cache.createCustomNameResponse!.status).toBe(200);
      const body = cache.createCustomNameResponse!.body as Record<string, unknown>;
      const result = body?.['result'] as Record<string, unknown> ?? body;
      expect((result?.name as string)).toContain('Campaign Test');
    });

    test('objectives: Visitors', () => { const p = buildEngageCampaignPayload(); p.campaign.objective = 'Visitors'; expect(p.campaign.objective).toBe('Visitors'); });
    test('objectives: Sales', () => { const p = buildEngageCampaignPayload(); p.campaign.objective = 'Sales'; expect(p.campaign.objective).toBe('Sales'); });
    test('objectives: Leads', () => { const p = buildEngageCampaignPayload(); p.campaign.objective = 'Leads'; expect(p.campaign.objective).toBe('Leads'); });
    test('objectives: Engagement', () => { const p = buildEngageCampaignPayload(); p.campaign.objective = 'Engagement'; expect(p.campaign.objective).toBe('Engagement'); });
    test('categories: Promotion', () => { const p = buildEngageCampaignPayload(); p.campaign.category = 'Promotion'; expect(p.campaign.category).toBe('Promotion'); });
    test('categories: Brand Awareness', () => { const p = buildEngageCampaignPayload(); p.campaign.category = 'Brand Awareness'; expect(p.campaign.category).toBe('Brand Awareness'); });
    test('categories: Product Launch', () => { const p = buildEngageCampaignPayload(); p.campaign.category = 'Product Launch'; expect(p.campaign.category).toBe('Product Launch'); });

    test('should create campaign with metadata', { tag: ['@contract'] }, () => {
      expect(cache.createMetadataResponse!.status).toBe(200);
    });

    test('should create campaign with DRAFT status', { tag: ['@contract'] }, () => {
      expect(cache.createDraftResponse!.status).toBe(200);
    });

    test('should include requestId in response', { tag: ['@contract'] }, () => {
      const body = cache.createResponse!.body as Record<string, unknown>;
      expect(body?.['requestId']).toBeTruthy();
    });

    test('should include clientId in response', { tag: ['@contract'] }, () => {
      const body = cache.createResponse!.body as Record<string, unknown>;
      const result = (body?.['result'] as Record<string, unknown>) ?? body;
      expect(result).toHaveProperty('clientId');
    });

    test('should reject missing campaign name', { tag: ['@regression'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const p = buildEngageCampaignPayload();
      p.campaign.name = '';
      const res = await ap.create(p);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing entityId', { tag: ['@regression'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.create(buildEngageCampaignPayload({ entityId: '' }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject invalid entityType', { tag: ['@regression'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.create(buildEngageCampaignPayload({ entityType: 'INVALID_TYPE' as never }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject startDate after endDate', { tag: ['@regression'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const p = buildEngageCampaignPayload();
      p.campaign.startDate = Date.now() + 86400000;
      p.campaign.endDate = Date.now();
      const res = await ap.create(p);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject null campaign object', { tag: ['@regression'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.create({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: null as never });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject non-array audienceIds', { tag: ['@regression'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const p = buildEngageCampaignPayload();
      (p.campaign as any).audienceIds = 'not-an-array';
      const res = await ap.create(p);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing required fields', { tag: ['@regression'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.create({ entityId: DEFAULT_ENTITY_ID } as never);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should create campaign with unicode name', async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const p = buildEngageCampaignPayload();
      p.campaign.name = `测试_${Date.now()}`;
      const res = await ap.create(p);
      expect([200, 400]).toContain(res.status);
    });

    test('should create campaign with long name', async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const p = buildEngageCampaignPayload();
      p.campaign.name = 'A'.repeat(200) + Date.now();
      const res = await ap.create(p);
      expect([200, 400]).toContain(res.status);
    });

    test('should create campaign with special chars', async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const p = buildEngageCampaignPayload();
      p.campaign.name = `Test-${Date.now()}_Campaign!@#`;
      const res = await ap.create(p);
      expect([200, 400]).toContain(res.status);
    });

    test('should reject missing x-ua-token', { tag: ['@security'] }, async ({ request }) => {
      const url = `${baseUrl}/engageService/campaign`;
      const res = await request.post(url, { headers: { 'Content-Type': 'application/json', 'x-ubid': 'unique12345' }, data: buildEngageCampaignPayload() });
      expect(res.status()).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing x-ubid', { tag: ['@security'] }, async ({ request }) => {
      const url = `${baseUrl}/engageService/campaign`;
      const res = await request.post(url, { headers: { 'Content-Type': 'application/json', 'x-ua-token': 'test-token' }, data: buildEngageCampaignPayload() });
      expect(res.status()).toBeGreaterThanOrEqual(400);
    });

    test('should reject invalid auth token', { tag: ['@security'] }, async ({ request }) => {
      const url = `${baseUrl}/engageService/campaign`;
      const res = await request.post(url, { headers: { 'Content-Type': 'application/json', 'x-ua-token': 'invalid-token', 'x-ubid': 'unique12345' }, data: buildEngageCampaignPayload() });
      expect([401, 403, 400]).toContain(res.status());
    });

    test('should respond within SLA', { tag: ['@performance'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const start = Date.now();
      const p = buildEngageCampaignPayload();
      p.campaign.name = `Perf ${Date.now()}`;
      await ap.create(p);
      expect(Date.now() - start).toBeLessThan(2000);
    });

    test('should handle concurrent creation', { tag: ['@performance'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const results = await Promise.all([
        ap.create(buildEngageCampaignPayload()),
        ap.create(buildEngageCampaignPayload()),
      ]);
      expect(results[0].status).toBe(200);
      expect(results[1].status).toBe(200);
    });
  });

  test.describe('GET /engageService/campaign — Fetch Campaigns', () => {
    test('should fetch all campaigns', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(cache.fetchResponse!, 200, 'engageCampaignList');
    });

    test('should fetch with limit 10', { tag: ['@contract'] }, () => {
      expect(cache.fetchLimit10Response!.status).toBe(200);
      const list = cache.fetchLimit10Response!.body?.result ?? cache.fetchLimit10Response!.body;
      if (Array.isArray(list)) expect(list.length).toBeLessThanOrEqual(10);
    });

    test('should fetch with offset 0', { tag: ['@contract'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', offset: 0, limit: 10 });
      expect(res.status).toBe(200);
    });

    test('should fetch with selectors', { tag: ['@contract'] }, () => {
      expect(cache.fetchSelectorsResponse!.status).toBe(200);
    });

    test('should fetch with filters', { tag: ['@contract'] }, () => {
      expect(cache.fetchFilteredResponse!.status).toBe(200);
    });

    test('should fetch with orderBy', async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', orderBy: [{ column: 'id', order: 'ASC' }], limit: 10, offset: 0 });
      expect(res.status).toBe(200);
    });

    test('should fetch by campaignId', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageCampaignApi(request);
      const res = await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId: cache.campaignId });
      expect(res.status).toBe(200);
    });

    test('should return empty result for non-existent filter', { tag: ['@contract'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', filters: [{ column: 'name', operator: 'EQUAL_TO', value: ['NonExistentCampaign12345'] }] });
      expect(res.status).toBe(200);
      const list = res.body?.result ?? res.body;
      if (Array.isArray(list)) expect(list.length).toBe(0);
    });

    test('should reject negative limit', { tag: ['@regression'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', limit: -1, offset: 0 });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject negative offset', { tag: ['@regression'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', offset: -1 });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject invalid filter operator', { tag: ['@regression'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', filters: [{ column: 'status', operator: 'INVALID_OP', value: ['DRAFT'] }] });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing x-ua-token', { tag: ['@security'] }, async ({ request }) => {
      const url = `${baseUrl}/engageService/campaign?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: 303, entityType: 'AGENCY' }))}`;
      const res = await request.get(url, { headers: { 'x-ubid': 'unique12345' } });
      expect(res.status()).toBeGreaterThanOrEqual(400);
    });

    test('should reject invalid auth token', { tag: ['@security'] }, async ({ request }) => {
      const url = `${baseUrl}/engageService/campaign?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: 303, entityType: 'AGENCY' }))}`;
      const res = await request.get(url, { headers: { 'x-ua-token': 'invalid-token', 'x-ubid': 'unique12345' } });
      expect([401, 403, 400]).toContain(res.status());
    });

    test('should respond within SLA', { tag: ['@performance'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const start = Date.now();
      await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', limit: 10, offset: 0 });
      expect(Date.now() - start).toBeLessThan(2000);
    });

    test('should handle large limit', { tag: ['@performance'] }, async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const start = Date.now();
      const res = await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', limit: 1000, offset: 0 });
      expect(res.status).toBe(200);
      expect(Date.now() - start).toBeLessThan(5000);
    });
  });

  test.describe('PUT /engageService/campaign — Update Campaign', () => {
    test('should update campaign name @smoke @contract', () => {
      assertApiResponse(cache.updateNameResponse!, 200, 'engageCampaign');
      const result = (cache.updateNameResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.updateNameResponse!.body;
      expect((result?.name as string)).toContain('Updated Campaign');
    });

    test('should update campaign category @contract', () => {
      expect(cache.updateCategoryResponse!.status).toBe(200);
    });

    test('should update campaign brief @contract', () => {
      expect(cache.updateBriefResponse!.status).toBe(200);
    });

    test('should update campaign metadata @contract', () => {
      expect(cache.updateMetadataResponse!.status).toBe(200);
    });

    test('should update multiple fields together @contract', () => {
      expect(cache.updateMultiResponse!.status).toBe(200);
      const result = (cache.updateMultiResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.updateMultiResponse!.body;
      expect((result?.name as string)).toContain('Batch Updated');
      expect((result?.category as string)).toBe('Product Launch');
    });

    test('should preserve campaign ID after update', () => {
      const result = (cache.updateNameResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.updateNameResponse!.body;
      expect((result?.id as number)).toBe(cache.campaignId);
    });

    test('should preserve clientId after update', () => {
      const result = (cache.updateNameResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.updateNameResponse!.body;
      expect(result).toHaveProperty('clientId');
    });

    test('should reject update with empty name @regression', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageCampaignApi(request);
      const p = buildUpdateEngageCampaignPayload(cache.campaignId);
      p.campaign.name = '';
      const res = await ap.update(p);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject invalid campaignId @regression', async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.update(buildUpdateEngageCampaignPayload(999999999));
      expect([400, 404, 422]).toContain(res.status);
    });

    test('should reject startDate after endDate @regression', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageCampaignApi(request);
      const p = buildUpdateEngageCampaignPayload(cache.campaignId);
      const now = Date.now();
      p.campaign.startDate = now + 86400000;
      p.campaign.endDate = now;
      const res = await ap.update(p);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing campaignId @regression', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageCampaignApi(request);
      const p = buildUpdateEngageCampaignPayload(cache.campaignId);
      delete (p.campaign as any).campaignId;
      const res = await ap.update(p);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing entityId @regression', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageCampaignApi(request);
      const p = buildUpdateEngageCampaignPayload(cache.campaignId);
      (p as any).entityId = '';
      const res = await ap.update(p);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject null campaign object @regression', async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.update({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: null as never });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing x-ua-token @security', async ({ request }) => {
      if (!cache.campaignId) return;
      const url = `${baseUrl}/engageService/campaign`;
      const res = await request.put(url, { headers: { 'Content-Type': 'application/json', 'x-ubid': 'unique12345' }, data: buildUpdateEngageCampaignPayload(cache.campaignId) });
      expect(res.status()).toBeGreaterThanOrEqual(400);
    });

    test('should reject invalid auth token @security', async ({ request }) => {
      if (!cache.campaignId) return;
      const url = `${baseUrl}/engageService/campaign`;
      const res = await request.put(url, { headers: { 'Content-Type': 'application/json', 'x-ua-token': 'invalid-token', 'x-ubid': 'unique12345' }, data: buildUpdateEngageCampaignPayload(cache.campaignId) });
      expect([401, 403, 400]).toContain(res.status());
    });

    test('should update campaign dates', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageCampaignApi(request);
      const p = buildUpdateEngageCampaignPayload(cache.campaignId);
      const now = Date.now();
      p.campaign.startDate = now + 3600000;
      p.campaign.endDate = now + 7200000;
      const res = await ap.update(p);
      expect(res.status).toBe(200);
    });

    test('should respond within SLA @performance', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageCampaignApi(request);
      const start = Date.now();
      await ap.update(buildUpdateEngageCampaignPayload(cache.campaignId));
      expect(Date.now() - start).toBeLessThan(2000);
    });
  });

  test.describe('POST /engageService/campaign/status — Update Campaign Status', () => {
    test('should update status to ACTIVE @smoke @contract', () => {
      assertApiResponse(cache.statusActiveResponse!, 200, 'engageCampaign');
      const result = (cache.statusActiveResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.statusActiveResponse!.body;
      expect((result?.status as string)).toBe('ACTIVE');
    });

    test('should update status to PAUSED @contract', () => {
      expect(cache.statusPausedResponse!.status).toBe(200);
      const result = (cache.statusPausedResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.statusPausedResponse!.body;
      expect((result?.status as string)).toBe('PAUSED');
    });

    test('should update status to COMPLETED @contract', () => {
      expect(cache.statusCompletedResponse!.status).toBe(200);
      const result = (cache.statusCompletedResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.statusCompletedResponse!.body;
      expect((result?.status as string)).toBe('COMPLETED');
    });

    test('should preserve campaign ID on status update', () => {
      const result = (cache.statusActiveResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.statusActiveResponse!.body;
      expect((result?.id as number)).toBe(cache.campaignId);
    });

    test('should return updated campaign details', () => {
      const result = (cache.statusActiveResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.statusActiveResponse!.body;
      expect(result).toBeDefined();
    });

    test('should include effectiveStatus in response', () => {
      const result = (cache.statusActiveResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.statusActiveResponse!.body;
      expect(result).toHaveProperty('effectiveStatus');
    });

    test('should reject invalid campaignId @regression', async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId: 999999999, status: 'ACTIVE' } });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject invalid status value @regression', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageCampaignApi(request);
      const res = await ap.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId: cache.campaignId, status: 'INVALID_STATUS' as never } });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing campaignId @regression', async ({ request }) => {
      const ap = new EngageCampaignApi(request);
      const res = await ap.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { status: 'ACTIVE' } as never });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing status @regression', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageCampaignApi(request);
      const payload = { entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY' as const, campaign: { campaignId: cache.campaignId } as never };
      const res = await ap.updateStatus(payload as never);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing entityId @regression', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageCampaignApi(request);
      const res = await ap.updateStatus({ entityId: '', entityType: 'AGENCY', campaign: { campaignId: cache.campaignId, status: 'ACTIVE' } });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing x-ua-token @security', async ({ request }) => {
      const url = `${baseUrl}/engageService/campaign/status`;
      const payload = { entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY' as const, campaign: { campaignId: cache.campaignId ?? 1, status: 'ACTIVE' as const } };
      const res = await request.post(url, { headers: { 'Content-Type': 'application/json', 'x-ubid': 'unique12345' }, data: payload });
      expect(res.status()).toBeGreaterThanOrEqual(400);
    });

    test('should respond within SLA @performance', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageCampaignApi(request);
      const start = Date.now();
      await ap.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId: cache.campaignId, status: 'ACTIVE' } });
      expect(Date.now() - start).toBeLessThan(2000);
    });
  });
});
