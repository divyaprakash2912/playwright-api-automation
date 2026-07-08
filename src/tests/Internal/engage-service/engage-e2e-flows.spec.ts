import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { EngageCampaignApi } from '@/api/engage/EngageCampaignApi';
import { EngageAudienceApi } from '@/api/engage/EngageAudienceApi';
import { buildEngageCampaignPayload, buildEngageAudiencePayload } from '@/factories/EngageFactory';
import '@/data/schemas/registry';

const DEFAULT_ENTITY_ID = process.env['DEFAULT_ENTITY_ID'] ?? '303';

test.describe('Engage Service E2E Flows @e2e @regression @internal @engage', () => {
  let campaignApi: EngageCampaignApi;
  let audienceApi: EngageAudienceApi;
  const cleanupCampaigns: number[] = [];

  test.beforeAll(async ({ request }) => {
    campaignApi = new EngageCampaignApi(request);
    audienceApi = new EngageAudienceApi(request);
  });

  test.afterAll(async () => {
    for (const cid of cleanupCampaigns) {
      try {
        await campaignApi.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId: cid, status: 'COMPLETED' } });
      } catch { /* best-effort */ }
    }
    testCache.clear();
  });

  test('should complete full campaign creation and activation workflow', async () => {
    const campaignRes = await testCache.call('e2e-campaign-create', () =>
      campaignApi.create(buildEngageCampaignPayload()),
    );
    assertApiResponse(campaignRes, 200, 'engageCampaign');
    const campaignId = ((campaignRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['id'] as number;
    cleanupCampaigns.push(campaignId);

    const audienceRes = await testCache.call('e2e-audience-create', () =>
      audienceApi.create(buildEngageAudiencePayload()),
    );
    assertApiResponse(audienceRes, 200, 'engageAudience');
    const audienceId = ((audienceRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['audienceId'] as string;

    const attachRes = await testCache.call(`e2e-attach-${campaignId}`, () =>
      audienceApi.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId, audiences: [{ audienceId, action: 'ATTACH' }] }),
    );
    assertApiResponse(attachRes, 200, 'engageCampaign');
    const attachResult = (attachRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? attachRes.body;
    const audiences = attachResult?.audiences as unknown[];
    expect(audiences?.length).toBeGreaterThan(0);

    const statusRes = await testCache.call(`e2e-status-active-${campaignId}`, () =>
      campaignApi.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId, status: 'ACTIVE' } }),
    );
    assertApiResponse(statusRes, 200, 'engageCampaign');
    const statusResult = (statusRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? statusRes.body;
    expect((statusResult?.status as string)).toBe('ACTIVE');
  });

  test('should create multiple audiences and attach to campaign', async () => {
    const campaignRes = await testCache.call('e2e-multi-audience-campaign', () =>
      campaignApi.create(buildEngageCampaignPayload()),
    );
    assertApiResponse(campaignRes, 200, 'engageCampaign');
    const campaignId = ((campaignRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['id'] as number;
    cleanupCampaigns.push(campaignId);

    const audienceIds: string[] = [];
    for (let i = 0; i < 3; i++) {
      const res = await testCache.call(`e2e-audience-${campaignId}-${i}`, () =>
        (() => { const p = buildEngageAudiencePayload(); p.audience.name = `Audience ${i} ${Date.now()}`; return audienceApi.create(p); })(),
      );
      assertApiResponse(res, 200, 'engageAudience');
      const aid = ((res.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['audienceId'] as string;
      audienceIds.push(aid);
    }

    const attachRes = await testCache.call(`e2e-attach-multi-${campaignId}`, () =>
      audienceApi.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId, audiences: audienceIds.map(id => ({ audienceId: id, action: 'ATTACH' })) }),
    );
    assertApiResponse(attachRes, 200, 'engageCampaign');
    const attachResult = (attachRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? attachRes.body;
    expect((attachResult?.audiences as unknown[])?.length).toBeGreaterThanOrEqual(3);
  });

  test('should handle campaign state transitions correctly', async () => {
    const campaignRes = await testCache.call('e2e-state-transition-campaign', () =>
      campaignApi.create(buildEngageCampaignPayload()),
    );
    assertApiResponse(campaignRes, 200, 'engageCampaign');
    const campaignId = ((campaignRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['id'] as number;
    cleanupCampaigns.push(campaignId);

    const activateRes = await testCache.call(`e2e-transition-active-${campaignId}`, () =>
      campaignApi.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId, status: 'ACTIVE' } }),
    );
    assertApiResponse(activateRes, 200, 'engageCampaign');
    expect(((activateRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['status'] as string).toBe('ACTIVE');

    const pauseRes = await testCache.call(`e2e-transition-paused-${campaignId}`, () =>
      campaignApi.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId, status: 'PAUSED' } }),
    );
    assertApiResponse(pauseRes, 200, 'engageCampaign');
    expect(((pauseRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['status'] as string).toBe('PAUSED');

    const resumeRes = await testCache.call(`e2e-transition-resume-${campaignId}`, () =>
      campaignApi.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId, status: 'ACTIVE' } }),
    );
    assertApiResponse(resumeRes, 200, 'engageCampaign');
    expect(((resumeRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['status'] as string).toBe('ACTIVE');

    const completeRes = await testCache.call(`e2e-transition-complete-${campaignId}`, () =>
      campaignApi.updateStatus({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaign: { campaignId, status: 'COMPLETED' } }),
    );
    assertApiResponse(completeRes, 200, 'engageCampaign');
    expect(((completeRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['status'] as string).toBe('COMPLETED');
  });

  test('should support audience attach and detach operations', async () => {
    const campaignRes = await testCache.call('e2e-attach-detach-campaign', () =>
      campaignApi.create(buildEngageCampaignPayload()),
    );
    const campaignId = ((campaignRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['id'] as number;
    cleanupCampaigns.push(campaignId);

    const audience1Res = await testCache.call(`e2e-ad-aud1-${campaignId}`, () =>
      audienceApi.create(buildEngageAudiencePayload()),
    );
    const audienceId1 = ((audience1Res.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['audienceId'] as string;

    const audience2Res = await testCache.call(`e2e-ad-aud2-${campaignId}`, () =>
      audienceApi.create(buildEngageAudiencePayload()),
    );
    const audienceId2 = ((audience2Res.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['audienceId'] as string;

    const attach1Res = await testCache.call(`e2e-ad-attach1-${campaignId}`, () =>
      audienceApi.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId, audiences: [{ audienceId: audienceId1, action: 'ATTACH' }] }),
    );
    assertApiResponse(attach1Res, 200, 'engageCampaign');

    const attach2Res = await testCache.call(`e2e-ad-attach2-${campaignId}`, () =>
      audienceApi.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId, audiences: [{ audienceId: audienceId2, action: 'ATTACH' }] }),
    );
    assertApiResponse(attach2Res, 200, 'engageCampaign');
    const attach2Result = (attach2Res.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? attach2Res.body;
    expect((attach2Result?.audiences as unknown[])?.length).toBeGreaterThan(1);

    const detachRes = await testCache.call(`e2e-ad-detach-${campaignId}`, () =>
      audienceApi.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId, audiences: [{ audienceId: audienceId1, action: 'DETACH' }] }),
    );
    assertApiResponse(detachRes, 200, 'engageCampaign');
  });

  test('should verify campaign data retrieval after creation', async () => {
    const campaignRes = await testCache.call('e2e-verify-campaign', () =>
      (() => { const p = buildEngageCampaignPayload(); p.campaign.name = `Search Test ${Date.now()}`; return campaignApi.create(p); })(),
    );
    assertApiResponse(campaignRes, 200, 'engageCampaign');
    const campaignId = ((campaignRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['id'] as number;
    cleanupCampaigns.push(campaignId);

    const fetchRes = await testCache.call('e2e-verify-fetch', () =>
      campaignApi.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId }),
    );
    assertApiResponse(fetchRes, 200, 'engageCampaignList');
    const list = fetchRes.body?.result ?? fetchRes.body;
    if (Array.isArray(list)) {
      const found = list.find((c: Record<string, unknown>) => c.id === campaignId);
      expect(found).toBeDefined();
      expect((found?.name as string)).toContain('Search Test');
    }
  });

  test('should handle concurrent campaign operations safely @performance', async () => {
    const results = await testCache.call('e2e-concurrent', () =>
      Promise.all([
        campaignApi.create(buildEngageCampaignPayload()),
        campaignApi.create(buildEngageCampaignPayload()),
        campaignApi.create(buildEngageCampaignPayload()),
      ]),
    );
    assertApiResponse(results[0], 200, 'engageCampaign');
    assertApiResponse(results[1], 200, 'engageCampaign');
    assertApiResponse(results[2], 200, 'engageCampaign');
    const ids = results.map(r => ((r.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['id'] as number);
    expect(new Set(ids).size).toBe(3);
    ids.forEach(id => cleanupCampaigns.push(id));
  });

  test('should maintain data consistency across operations', async () => {
    const campaignRes = await testCache.call('e2e-consistency-campaign', () =>
      campaignApi.create(buildEngageCampaignPayload()),
    );
    const campaignId = ((campaignRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['id'] as number;
    cleanupCampaigns.push(campaignId);

    const audienceRes = await testCache.call(`e2e-consistency-aud-${campaignId}`, () =>
      audienceApi.create(buildEngageAudiencePayload()),
    );
    const audienceId = ((audienceRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['audienceId'] as string;

    const attachRes = await testCache.call(`e2e-consistency-attach-${campaignId}`, () =>
      audienceApi.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId, audiences: [{ audienceId, action: 'ATTACH' }] }),
    );
    assertApiResponse(attachRes, 200, 'engageCampaign');
    const attachResult = (attachRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? attachRes.body;
    const audienceCount1 = (attachResult?.audiences as unknown[])?.length;

    const fetchRes = await testCache.call(`e2e-consistency-fetch-${campaignId}`, () =>
      campaignApi.fetchAll({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId }),
    );
    assertApiResponse(fetchRes, 200, 'engageCampaignList');

    const audience2Res = await testCache.call(`e2e-consistency-aud2-${campaignId}`, () =>
      audienceApi.create(buildEngageAudiencePayload()),
    );
    const audienceId2 = ((audience2Res.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['audienceId'] as string;

    const attach2Res = await testCache.call(`e2e-consistency-attach2-${campaignId}`, () =>
      audienceApi.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId, audiences: [{ audienceId: audienceId2, action: 'ATTACH' }] }),
    );
    assertApiResponse(attach2Res, 200, 'engageCampaign');
    const attach2Result = (attach2Res.body as Record<string, unknown>)?.['result'] as Record<string, unknown> ?? attach2Res.body;
    expect((attach2Result?.audiences as unknown[])?.length).toBe((audienceCount1 ?? 0) + 1);
  });

  test('should support fetch audience by campaign', async () => {
    const campaignRes = await testCache.call('e2e-fetch-aud-campaign', () =>
      campaignApi.create(buildEngageCampaignPayload()),
    );
    const campaignId = ((campaignRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['id'] as number;
    cleanupCampaigns.push(campaignId);

    const audienceRes = await testCache.call(`e2e-fetch-aud-create-${campaignId}`, () =>
      audienceApi.create(buildEngageAudiencePayload()),
    );
    const audienceId = ((audienceRes.body as Record<string, unknown>)?.['result'] as Record<string, unknown>)?.['audienceId'] as string;

    await testCache.call(`e2e-fetch-aud-attach-${campaignId}`, () =>
      audienceApi.attach({ entityId: DEFAULT_ENTITY_ID, entityType: 'AGENCY', campaignId, audiences: [{ audienceId, action: 'ATTACH' }] }),
    );

    const fetchRes = await testCache.call(`e2e-fetch-aud-get-${campaignId}`, () =>
      audienceApi.fetchByCampaign(campaignId),
    );
    assertApiResponse(fetchRes, 200, 'engageAudienceList');
    const list = fetchRes.body?.result ?? fetchRes.body;
    expect(Array.isArray(list)).toBe(true);
    if (Array.isArray(list)) {
      const found = list.find((a: Record<string, unknown>) => a.audienceId === audienceId);
      expect(found).toBeDefined();
    }
  });
});
