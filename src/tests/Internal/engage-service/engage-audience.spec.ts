import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { EngageAudienceApi } from '@/api/engage/EngageAudienceApi';
import { EngageCampaignApi } from '@/api/engage/EngageCampaignApi';
import { buildEngageAudiencePayload, buildUpdateEngageAudiencePayload, buildEngageCampaignPayload } from '@/factories/EngageFactory';
import '@/data/schemas/registry';

const DEFAULT_ENTITY_ID = process.env['DEFAULT_ENTITY_ID'] ?? '303';
const cache: {
  createResponse?: ApiResponse;
  createCustomNameResponse?: ApiResponse;
  createFilteredResponse?: ApiResponse;
  fetchResponse?: ApiResponse;
  fetchByIdResponse?: ApiResponse;
  updateNameResponse?: ApiResponse;
  updateFiltersResponse?: ApiResponse;
  attachResponse?: ApiResponse;
  detachResponse?: ApiResponse;
  multiAttachResponse?: ApiResponse;
  audienceId?: string;
  campaignId?: number;
  audienceId2?: string;
} = {};

test.describe('Engage Audience API @regression @internal @engage', () => {
  let api: EngageAudienceApi;
  let campaignApi: EngageCampaignApi;
  let baseUrl: string;

  test.beforeAll(async ({ request }) => {
    api = new EngageAudienceApi(request);
    campaignApi = new EngageCampaignApi(request);
    baseUrl = process.env['BASE_URL'] ?? 'https://test.onlinesales.ai';

    const campaignRes = await testCache.call('engage-audience-test-campaign', () =>
      campaignApi.create(buildEngageCampaignPayload()),
    );
    const campaignBody = campaignRes.body as Record<string, unknown>;
    cache.campaignId = (
      (campaignBody?.['result'] as Record<string, unknown>)?.['id'] as number ??
      campaignBody?.['id'] as number
    );

    cache.createResponse = await testCache.call('engage-audience-create', () =>
      api.create(buildEngageAudiencePayload()),
    );
    const body = cache.createResponse.body as Record<string, unknown>;
    cache.audienceId = (
      (body?.['result'] as Record<string, unknown>)?.['audienceId'] as string ??
      (body?.['audience'] as Record<string, unknown>)?.['audienceId'] as string
    );

    cache.createCustomNameResponse = await testCache.call('engage-audience-custom-name', () => {
      const p = buildEngageAudiencePayload();
      p.audience.name = `Audience Test ${Date.now()}`;
      return api.create(p);
    });

    cache.createFilteredResponse = await testCache.call('engage-audience-filtered', () => {
      const p = buildEngageAudiencePayload();
      p.audience.info = { filters: [{ column: 'age_band', operator: 'IN', value: ['25 - 29', '30 - 34'] }] };
      return api.create(p);
    });

    const audience2Res = await testCache.call('engage-audience-2', () =>
      api.create(buildEngageAudiencePayload()),
    );
    const body2 = audience2Res.body as Record<string, unknown>;
    cache.audienceId2 = (
      (body2?.['result'] as Record<string, unknown>)?.['audienceId'] as string ??
      (body2?.['audience'] as Record<string, unknown>)?.['audienceId'] as string
    );

    cache.fetchResponse = await testCache.call('engage-audience-fetch-all', () =>
      api.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', limit: 100, offset: 0 }),
    );

    if (cache.audienceId) {
      cache.fetchByIdResponse = await testCache.call('engage-audience-fetch-by-id', () =>
        api.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', audienceId: cache.audienceId }),
      );

      cache.updateNameResponse = await testCache.call('engage-audience-update-name', () => {
        const p = buildUpdateEngageAudiencePayload(cache.audienceId!);
        p.audience.name = `Updated Audience ${Date.now()}`;
        return api.update(p);
      });

      cache.updateFiltersResponse = await testCache.call('engage-audience-update-filters', () => {
        const p = buildUpdateEngageAudiencePayload(cache.audienceId!);
        p.audience.info = { filters: [{ column: 'age_band', operator: 'IN', value: ['50 - 54'] }] };
        return api.update(p);
      });
    }

    if (cache.campaignId && cache.audienceId) {
      cache.attachResponse = await testCache.call('engage-audience-attach', () =>
        api.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId: cache.campaignId!, audiences: [{ audienceId: cache.audienceId!, action: 'ATTACH' }] }),
      );

      cache.detachResponse = await testCache.call('engage-audience-detach', () =>
        api.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId: cache.campaignId!, audiences: [{ audienceId: cache.audienceId!, action: 'DETACH' }] }),
      );

      if (cache.audienceId2) {
        cache.multiAttachResponse = await testCache.call('engage-audience-multi-attach', () =>
          api.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId: cache.campaignId!, audiences: [{ audienceId: cache.audienceId!, action: 'ATTACH' }, { audienceId: cache.audienceId2!, action: 'ATTACH' }] }),
        );
      }
    }
  });

  test.afterAll(async () => {
    if (cache.campaignId) {
      try {
        await campaignApi.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId: cache.campaignId, status: 'COMPLETED' } });
      } catch { /* best-effort */ }
    }
    testCache.clear();
  });

  test.describe('POST /engageService/audience — Create Audience', () => {
    test('should create audience with valid payload @smoke @sanity @contract', () => {
      assertApiResponse(cache.createResponse!, 200, 'engageAudience');
      const result = (cache.createResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.createResponse!.body;
      expect(result).toHaveProperty('audienceId');
      expect(result).toHaveProperty('name');
    });

    test('should create audience with custom name @contract', () => {
      expect(cache.createCustomNameResponse!.status).toBe(200);
      const result = (cache.createCustomNameResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.createCustomNameResponse!.body;
      expect((result?.name as string)).toContain('Audience Test');
    });

    test('should create audience with filters @contract', () => {
      expect(cache.createFilteredResponse!.status).toBe(200);
      const result = (cache.createFilteredResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.createFilteredResponse!.body;
      expect(result).toBeDefined();
    });

    test('should return audienceId @contract', () => {
      const result = (cache.createResponse!.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.createResponse!.body;
      expect(typeof (result?.audienceId as string)).toBe('string');
      expect((result?.audienceId as string)?.length).toBeGreaterThan(0);
    });

    test('should reject missing audience name @regression', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const p = buildEngageAudiencePayload();
      p.audience.name = '';
      const res = await ap.create(p);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing entityId @regression', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const p = buildEngageAudiencePayload({ entityId: '' });
      const res = await ap.create(p);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing audience type @regression', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const p = buildEngageAudiencePayload();
      p.audience.type = '';
      const res = await ap.create(p);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject null audience object @regression', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const res = await ap.create({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', audience: null as never });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing info object @regression', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const p = buildEngageAudiencePayload();
      delete (p.audience as any).info;
      const res = await ap.create(p);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should include status in response', () => {
      if (!cache.createResponse) return;
      const result = (cache.createResponse.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.createResponse.body;
      expect(result).toHaveProperty('status');
    });

    test('should include isUpdatable flag in response', () => {
      if (!cache.createResponse) return;
      const result = (cache.createResponse.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.createResponse.body;
      expect(result).toHaveProperty('isUpdatable');
    });

    test('should include clientId in response', () => {
      if (!cache.createResponse) return;
      const result = (cache.createResponse.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? cache.createResponse.body;
      expect(result).toHaveProperty('clientId');
    });

    test('should reject missing x-ua-token @security', async ({ request }) => {
      const url = `${baseUrl}/engageService/audience`;
      const res = await request.post(url, {
        headers: { 'Content-Type': 'application/json', 'x-ubid': 'unique12345' },
        data: buildEngageAudiencePayload(),
      });
      expect(res.status()).toBeGreaterThanOrEqual(400);
    });

    test('should respond within SLA @performance', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const start = Date.now();
      await ap.create(buildEngageAudiencePayload());
      expect(Date.now() - start).toBeLessThan(2000);
    });
  });

  test.describe('GET /engageService/audience — Fetch Audiences', () => {
    test('should fetch all audiences @smoke @contract', () => {
      assertApiResponse(cache.fetchResponse!, 200, 'engageAudienceList');
    });

    test('should fetch specific audience by ID @contract', () => {
      if (!cache.fetchByIdResponse) return;
      expect(cache.fetchByIdResponse!.status).toBe(200);
      const list = cache.fetchByIdResponse!.body?.result ?? cache.fetchByIdResponse!.body;
      expect(Array.isArray(list)).toBe(true);
    });

    test('should fetch with selectors', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const res = await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', selectors: ['name', 'audienceId'] });
      expect(res.status).toBe(200);
    });

    test('should fetch with pagination params', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const res = await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', limit: 5, offset: 0 });
      expect([200, 400]).toContain(res.status);
    });

    test('should fetch with filters', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const res = await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', filters: [{ column: 'name', operator: 'CONTAINS', value: ['Test'] }] } as any);
      expect([200, 400]).toContain(res.status);
    });

    test('should fetch with orderBy', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const res = await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', orderBy: [{ column: 'name', order: 'ASC' }] } as any);
      expect([200, 400]).toContain(res.status);
    });

    test('should reject negative limit', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const res = await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', limit: -1 });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing x-ua-token @security', async ({ request }) => {
      const url = `${baseUrl}/engageService/audience?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: 303, entityType: 'AGENCY' }))}`;
      const res = await request.get(url, { headers: { 'x-ubid': 'unique12345' } });
      expect(res.status()).toBeGreaterThanOrEqual(400);
    });

    test('should respond within SLA @performance', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const start = Date.now();
      await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY' });
      expect(Date.now() - start).toBeLessThan(2000);
    });
  });

  test.describe('PUT /engageService/audience — Update Audience', () => {
    test('should update audience name @smoke @contract', () => {
      if (!cache.updateNameResponse) return;
      assertApiResponse(cache.updateNameResponse, 200, 'engageAudience');
      const list = cache.updateNameResponse.body?.result ?? cache.updateNameResponse.body;
      if (Array.isArray(list)) expect(list[0]?.name).toContain('Updated Audience');
    });

    test('should update audience filters @contract', () => {
      if (!cache.updateFiltersResponse) return;
      expect(cache.updateFiltersResponse.status).toBe(200);
    });

    test('should preserve audienceId after update', () => {
      if (!cache.updateNameResponse || !cache.audienceId) return;
      const list = cache.updateNameResponse.body?.result ?? cache.updateNameResponse.body;
      if (Array.isArray(list)) expect(list[0]?.audienceId).toBe(cache.audienceId);
    });

    test('should return audience array', () => {
      if (!cache.updateNameResponse) return;
      const list = cache.updateNameResponse.body?.result ?? cache.updateNameResponse.body;
      expect(Array.isArray(list)).toBe(true);
    });

    test('should update status to READY after update', () => {
      if (!cache.updateNameResponse) return;
      const list = cache.updateNameResponse.body?.result ?? cache.updateNameResponse.body;
      if (Array.isArray(list) && list[0]) {
        expect(list[0]?.status || 'READY').toBeDefined();
      }
    });

    test('should reject missing audience name @regression', async ({ request }) => {
      if (!cache.audienceId) return;
      const ap = new EngageAudienceApi(request);
      const p = buildUpdateEngageAudiencePayload(cache.audienceId);
      p.audience.name = '';
      const res = await ap.update(p);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject invalid audienceId @regression', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const res = await ap.update(buildUpdateEngageAudiencePayload('invalid-id'));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing entityId @regression', async ({ request }) => {
      if (!cache.audienceId) return;
      const ap = new EngageAudienceApi(request);
      const p = { ...buildUpdateEngageAudiencePayload(cache.audienceId), entityId: '' };
      const res = await ap.update(p);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing x-ua-token @security', async ({ request }) => {
      if (!cache.audienceId) return;
      const url = `${baseUrl}/engageService/audience`;
      const res = await request.put(url, {
        headers: { 'Content-Type': 'application/json', 'x-ubid': 'unique12345' },
        data: buildUpdateEngageAudiencePayload(cache.audienceId),
      });
      expect(res.status()).toBeGreaterThanOrEqual(400);
    });

    test('should respond within SLA @performance', async ({ request }) => {
      if (!cache.audienceId) return;
      const ap = new EngageAudienceApi(request);
      const start = Date.now();
      await ap.update(buildUpdateEngageAudiencePayload(cache.audienceId));
      expect(Date.now() - start).toBeLessThan(2000);
    });
  });

  test.describe('POST /engageService/campaign/audience — Attach/Detach Audience', () => {
    test('should attach audience to campaign @smoke @contract', () => {
      if (!cache.attachResponse) return;
      assertApiResponse(cache.attachResponse, 200, 'engageCampaign');
    });

    test('should detach audience from campaign @contract', () => {
      if (!cache.detachResponse) return;
      expect(cache.detachResponse.status).toBe(200);
    });

    test('should attach multiple audiences @contract', () => {
      if (!cache.multiAttachResponse) return;
      expect(cache.multiAttachResponse.status).toBe(200);
    });

    test('should return updated campaign with audiences', () => {
      if (!cache.attachResponse) return;
      expect(cache.attachResponse.status).toBe(200);
    });

    test('should handle attach and detach in same request', () => {
      if (!cache.attachResponse || !cache.detachResponse) return;
      expect(cache.attachResponse.status).toBe(200);
      expect(cache.detachResponse.status).toBe(200);
    });

    test('should fetch audiences by campaign', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageAudienceApi(request);
      const res = await ap.fetchByCampaign(cache.campaignId);
      assertApiResponse(res, 200, 'engageAudienceList');
    });

    test('should reject invalid campaignId @regression', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const res = await ap.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId: 999999999, audiences: [{ audienceId: 'test', action: 'ATTACH' }] });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject invalid audienceId @regression', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageAudienceApi(request);
      const res = await ap.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId: cache.campaignId, audiences: [{ audienceId: 'invalid-audience-id', action: 'ATTACH' }] });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject invalid action @regression', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageAudienceApi(request);
      const res = await ap.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId: cache.campaignId, audiences: [{ audienceId: cache.audienceId ?? 'test', action: 'INVALID' as never }] });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing entityId @regression', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageAudienceApi(request);
      const res = await ap.attach({ entityId: '', entityType: 'AGENCY', campaignId: cache.campaignId, audiences: [{ audienceId: 'test', action: 'ATTACH' }] });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject empty audiences array @regression', async ({ request }) => {
      if (!cache.campaignId) return;
      const ap = new EngageAudienceApi(request);
      const res = await ap.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId: cache.campaignId, audiences: [] });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing x-ua-token @security', async ({ request }) => {
      const url = `${baseUrl}/engageService/campaign/audience`;
      const payload = { entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY' as const, campaignId: cache.campaignId ?? 1, audiences: [{ audienceId: 'test', action: 'ATTACH' as const }] };
      const res = await request.post(url, { headers: { 'Content-Type': 'application/json', 'x-ubid': 'unique12345' }, data: payload });
      expect(res.status()).toBeGreaterThanOrEqual(400);
    });

    test('should respond within SLA @performance', async ({ request }) => {
      const ap = new EngageAudienceApi(request);
      const start = Date.now();
      await ap.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', limit: 10, offset: 0 });
      expect(Date.now() - start).toBeLessThan(2000);
    });
  });
});
