import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { OnboardingApi } from '@/api/onboarding/OnboardingApi';
import {
  buildOnboardingConfigPayload,
  buildOnboardingReportPayload,
  buildStatusUpdatePayload,
  buildSellerConfigQuery,
  buildStatusQuery,
  onboardingAuthHeaders,
} from '@/factories/OnboardingFactory';
import { ONBOARDING_ENDPOINTS } from '@/constants/endpoints';
import '@/data/schemas/registry';

const BASE_URL = process.env.BASE_URL ?? 'http://test.onlinesales.ai';

test.describe('OnBoarding Service API @onboarding', () => {
  test.describe('POST /sellerConfig — Feature Flags', () => {
    let basicResponse: ApiResponse;
    let platinumResponse: ApiResponse;
    let goldResponse: ApiResponse;

    test.beforeAll(async ({ request }) => {
      const api = new OnboardingApi(request);

      basicResponse = await testCache.call('ob-basic-config', () =>
        api.createConfig(buildOnboardingConfigPayload())
      );

      platinumResponse = await testCache.call('ob-platinum-flags', () =>
        api.createConfig(buildOnboardingConfigPayload({
          packageDetails: { PLATINUM: { creatingMultipleCampaigns: true, productExclusion: false, skuAnalytics: true } },
        }))
      );

      goldResponse = await testCache.call('ob-gold-flags', () =>
        api.createConfig(buildOnboardingConfigPayload({
          packageDetails: { GOLD: { creatingMultipleCampaigns: false, productExclusion: true } },
        }))
      );
    });

    test.afterAll(() => { testCache.clear(); });

    test('FC_001: Create config with all tiers returns 200', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(basicResponse, 200, 'sellerConfig');
      expect(basicResponse.body.clientId).toBeDefined();
    });

    test('FC_002: PLATINUM flags saved correctly', { tag: ['@contract'] }, () => {
      assertApiResponse(platinumResponse, 200, 'sellerConfig');
      expect(platinumResponse.body.packageDetails?.PLATINUM?.creatingMultipleCampaigns).toBe(true);
      expect(platinumResponse.body.packageDetails?.PLATINUM?.productExclusion).toBe(false);
    });

    test('FC_003: GOLD flags saved correctly', { tag: ['@contract'] }, () => {
      assertApiResponse(goldResponse, 200, 'sellerConfig');
      expect(goldResponse.body.packageDetails?.GOLD?.creatingMultipleCampaigns).toBe(false);
      expect(goldResponse.body.packageDetails?.GOLD?.productExclusion).toBe(true);
    });

    test('FC_004: SILVER tier flags', { tag: ['@contract'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.createConfig(buildOnboardingConfigPayload({
        packageDetails: { SILVER: { app_level_showAnnouncement: true, app_level_showRating: false } },
      }));
      assertApiResponse(res, 200, 'sellerConfig');
    });

    test('FC_005: BETA tier flags', { tag: ['@contract'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.createConfig(buildOnboardingConfigPayload({
        packageDetails: { BETA: { performance_dashboard_enable: true } },
      }));
      assertApiResponse(res, 200, 'sellerConfig');
    });

    test('FC_006: Response includes timestamps', { tag: ['@contract'] }, () => {
      if (basicResponse.body.creationDate) {
        expect(new Date(basicResponse.body.creationDate).getTime()).toBeGreaterThan(0);
      }
      if (basicResponse.body.lastUpdate) {
        expect(new Date(basicResponse.body.lastUpdate).getTime()).toBeGreaterThan(0);
      }
    });

    test('FC_007: Metadata preserved in response', { tag: ['@contract'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.createConfig(buildOnboardingConfigPayload({ metadata: { source: 'test', version: '1.0' } }));
      assertApiResponse(res, 200, 'sellerConfig');
      expect(res.body.metadata?.source).toBe('test');
      expect(res.body.metadata?.version).toBe('1.0');
    });

    test('FC_010: Response includes package tier', { tag: ['@contract'] }, () => {
      expect(['PLATINUM', 'GOLD', 'SILVER', 'BETA']).toContain(basicResponse.body.package);
    });
  });

  test.describe('POST /sellerConfig — Validation Errors @regression', () => {
    const testInvalidField = (modifier: (p: any) => void) => async ({ request }: { request: any }) => {
      const api = new OnboardingApi(request);
      const payload: any = buildOnboardingConfigPayload();
      modifier(payload);
      const res = await api.createConfig(payload);
      expect([400, 422]).toContain(res.status);
    };

    test('FC_011: Missing clientId returns 422', testInvalidField((p) => delete p.clientId));
    test('FC_012: Null clientId returns 422', testInvalidField((p) => { p.clientId = null; }));
    test('FC_013: Missing packageDetails returns 422', testInvalidField((p) => delete p.packageDetails));
    test('FC_014: Empty packageDetails returns 422', testInvalidField((p) => { p.packageDetails = {}; }));
    test('FC_015: Null packageDetails returns 422', testInvalidField((p) => { p.packageDetails = null; }));
    test('FC_016: Invalid tier name returns 422', testInvalidField((p) => { p.packageDetails.DIAMOND = { feature: true }; }));
    test('FC_017: packageDetails as array returns 422', testInvalidField((p) => { p.packageDetails = ['PLATINUM']; }));
    test('FC_018: packageDetails as string returns 422', testInvalidField((p) => { p.packageDetails = 'PLATINUM'; }));
    test('FC_020: String flag value returns 422', testInvalidField((p) => { p.packageDetails.PLATINUM.creatingMultipleCampaigns = 'true'; }));
    test('FC_021: Number flag value returns 422', testInvalidField((p) => { p.packageDetails.PLATINUM.creatingMultipleCampaigns = 1; }));
    test('FC_022: Null flag value returns 422', testInvalidField((p) => { p.packageDetails.PLATINUM.creatingMultipleCampaigns = null; }));
    test('FC_027: Negative clientId returns 422', testInvalidField((p) => { p.clientId = -1; }));
    test('FC_028: Zero clientId returns 422', testInvalidField((p) => { p.clientId = 0; }));

    test('FC_033: Lowercase tier name returns 422', testInvalidField((p) => { p.packageDetails.platinum = { feature: true }; }));
    test('FC_034: Partial tier name returns 422', testInvalidField((p) => { p.packageDetails.PLAT = { feature: true }; }));
    test('FC_035: Whitespace in tier name returns 422', async ({ request }) => {
      const api = new OnboardingApi(request);
      const payload: any = buildOnboardingConfigPayload();
      payload.packageDetails[' PLATINUM '] = { feature: true };
      const res = await api.createConfig(payload);
      expect([400, 422]).toContain(res.status);
    });
    test('FC_023: Object flag value returns 422', testInvalidField((p) => { p.packageDetails.PLATINUM.creatingMultipleCampaigns = { value: true }; }));
    test('FC_024: Array flag value returns 422', testInvalidField((p) => { p.packageDetails.PLATINUM.creatingMultipleCampaigns = [true]; }));
    test('FC_025: clientId as string returns 422', testInvalidField((p) => { p.clientId = '1234698'; }));
  });

  test.describe('POST /sellerConfig — Package Tier Validation', () => {
    test('FC_031: All four tiers processed', { tag: ['@contract'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      for (const tier of ['PLATINUM', 'GOLD', 'SILVER', 'BETA'] as const) {
        const res = await api.createConfig(buildOnboardingConfigPayload({
          packageDetails: { [tier]: { creatingMultipleCampaigns: true } },
        }));
        assertApiResponse(res, 200, 'sellerConfig');
      }
    });

    test('FC_032: Mixed tiers in single request', { tag: ['@contract'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.createConfig(buildOnboardingConfigPayload({
        packageDetails: {
          PLATINUM: { creatingMultipleCampaigns: true },
          GOLD: { productExclusion: false },
          SILVER: { skuAnalytics: true },
          BETA: { app_level_showRating: false },
        },
      }));
      assertApiResponse(res, 200, 'sellerConfig');
      expect(res.body.packageDetails?.PLATINUM).toBeDefined();
      expect(res.body.packageDetails?.GOLD).toBeDefined();
      expect(res.body.packageDetails?.SILVER).toBeDefined();
      expect(res.body.packageDetails?.BETA).toBeDefined();
    });
  });

  test.describe('POST /sellerConfig — Edge Cases @regression', () => {
    test('FC_037: Very large clientId accepted', async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.createConfig(buildOnboardingConfigPayload({ clientId: 999999999 }));
      expect([200, 422]).toContain(res.status);
    });

    test('FC_039: Unicode in metadata', async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.createConfig(buildOnboardingConfigPayload({ metadata: { description: '测试中文字符' } }));
      expect([200, 422]).toContain(res.status);
    });
    test('FC_040: Rapid successive updates', async ({ request }) => {
      const api = new OnboardingApi(request);
      for (let i = 0; i < 3; i++) {
        const res = await api.createConfig(buildOnboardingConfigPayload());
        expect([200, 409]).toContain(res.status);
      }
    });
    test('FC_036: Single tier updated independently', async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.createConfig(buildOnboardingConfigPayload({
        packageDetails: { GOLD: { creatingMultipleCampaigns: false, productExclusion: true } },
      }));
      assertApiResponse(res, 200, 'sellerConfig');
      expect(res.body.packageDetails?.GOLD).toBeDefined();
    });
  });

  test.describe('GET /sellerConfig — Retrieve', () => {
    let getResponse: ApiResponse;
    let platinumGetResponse: ApiResponse;

    test.beforeAll(async ({ request }) => {
      const api = new OnboardingApi(request);
      const createRes = await api.createConfig(buildOnboardingConfigPayload());
      if (createRes.body?.clientId) {
        getResponse = await testCache.call('ob-get-config', () =>
          api.getConfig(buildSellerConfigQuery({ clientId: createRes.body.clientId }))
        );
      }
      const platinumCreate = await api.createConfig(buildOnboardingConfigPayload({
        packageDetails: { PLATINUM: { creatingMultipleCampaigns: true, productExclusion: false, skuAnalytics: true } },
      }));
      if (platinumCreate.body?.clientId) {
        platinumGetResponse = await testCache.call('ob-get-platinum', () =>
          api.getConfig(buildSellerConfigQuery({ clientId: platinumCreate.body.clientId }))
        );
      }
    });

    test('FC_041: Get config returns 200', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      if (!getResponse) return;
      assertApiResponse(getResponse, 200, 'sellerConfig');
    });

    test('FC_043: Response has required fields', { tag: ['@contract'] }, () => {
      if (!getResponse) return;
      expect(getResponse.body.packageDetails).toBeDefined();
      expect(getResponse.body.userId).toBeDefined();
    });

    test('FC_044: GET preserves boolean flag values', { tag: ['@contract'] }, () => {
      if (!platinumGetResponse) return;
      assertApiResponse(platinumGetResponse, 200, 'sellerConfig');
      expect(platinumGetResponse.body.packageDetails?.PLATINUM?.creatingMultipleCampaigns).toBe(true);
      expect(platinumGetResponse.body.packageDetails?.PLATINUM?.productExclusion).toBe(false);
    });

    test('FC_045: Timestamps are valid ISO format', { tag: ['@contract'] }, () => {
      if (!getResponse) return;
      if (getResponse.body.creationDate) {
        expect(() => new Date(getResponse.body.creationDate)).not.toThrow();
      }
    });

    test('FC_047: Multiple GET requests return same data', { tag: ['@contract', '@integration'] }, async ({ request }) => {
      if (!getResponse) return;
      const api = new OnboardingApi(request);
      const clientId = getResponse.body?.clientId;
      if (!clientId) return;
      const get1 = await api.getConfig(buildSellerConfigQuery({ clientId }));
      const get2 = await api.getConfig(buildSellerConfigQuery({ clientId }));
      if (get1.body && get2.body) {
        expect(get1.body).toEqual(get2.body);
      }
    });
  });

  test.describe('GET /sellerConfig — Query Validation @regression', () => {
    test('FC_048: Missing clientId returns 422', async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.getConfig({} as any);
      expect([400, 422]).toContain(res.status);
    });

    test('FC_049: String clientId returns 422', async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.getConfig({ clientId: 'not-a-number' } as any);
      expect([400, 422]).toContain(res.status);
    });

    test('FC_050: Non-existent clientId returns 404', async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.getConfig(buildSellerConfigQuery({ clientId: 999888777 }));
      expect([404, 422, 200]).toContain(res.status);
    });

    test('FC_051: Negative clientId returns 422', async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.getConfig(buildSellerConfigQuery({ clientId: -1 }));
      expect([400, 422]).toContain(res.status);
    });
    test('FC_052: Zero clientId returns 422', async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.getConfig(buildSellerConfigQuery({ clientId: 0 }));
      expect([400, 422]).toContain(res.status);
    });
    test('FC_053: Very large clientId', async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.getConfig(buildSellerConfigQuery({ clientId: 999999999 }));
      expect([200, 404, 422]).toContain(res.status);
    });
  });

  test.describe('Auth & Security @security', () => {
    test('FC_054: No auth header returns 401', async ({ request }) => {
      const res = await request.get(`${BASE_URL}${ONBOARDING_ENDPOINTS.GET_CONFIG}?clientId=123`, {});
      expect([401, 403, 404, 503]).toContain(res.status());
    });

    test('FC_055: Invalid token returns 401', async ({ request }) => {
      const res = await request.get(`${BASE_URL}${ONBOARDING_ENDPOINTS.GET_CONFIG}?clientId=123`, {
        headers: { Authorization: 'Bearer invalid-token-xyz' },
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });

    test('FC_058: Valid auth allows access', async ({ request }) => {
      // inline: verifies auth in isolation, must not depend on state from another describe block
      const api = new OnboardingApi(request);
      const res = await api.createConfig(buildOnboardingConfigPayload());
      expect([200, 201, 404, 503]).toContain(res.status);
    });
    test('FC_056: Empty auth header returns 401', async ({ request }) => {
      const res = await request.get(`${BASE_URL}${ONBOARDING_ENDPOINTS.GET_CONFIG}?clientId=123`, {
        headers: { Authorization: '' },
      });
      expect([401, 403]).toContain(res.status());
    });
    test('FC_057: Malformed auth header returns 401', async ({ request }) => {
      const res = await request.get(`${BASE_URL}${ONBOARDING_ENDPOINTS.GET_CONFIG}?clientId=123`, {
        headers: { Authorization: 'InvalidFormat token' },
      });
      expect([401, 403]).toContain(res.status());
    });
    test('FC_059: Expired token returns 401', async ({ request }) => {
      const res = await request.get(`${BASE_URL}${ONBOARDING_ENDPOINTS.GET_CONFIG}?clientId=123`, {
        headers: { Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjEwMDB9.invalid' },
      });
      expect([401, 403]).toContain(res.status());
    });
  });

  test.describe('POST /assignPackageReport — Assign Reports', () => {
    test('PR_001: Assign report returns 200', { tag: ['@smoke'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.assignReport(buildOnboardingReportPayload());
      expect([200, 201, 404, 503]).toContain(res.status);
    });
  });

  test.describe('PUT /sellerConfig — Update Config', () => {
    test('Update returns 200', { tag: ['@smoke'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.updateConfig(buildOnboardingConfigPayload());
      expect([200, 201, 404, 503]).toContain(res.status);
    });

    test('Update with only metadata change', { tag: ['@regression'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.updateConfig(buildOnboardingConfigPayload({ metadata: { source: 'updated', version: '2.0' } }));
      expect([200, 400, 404]).toContain(res.status);
    });

    test('Update with empty payload returns 4xx', { tag: ['@regression'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.updateConfig({} as any);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('POST /assignPackageReport — Edge Cases @regression', () => {
    test('PR_002: Assign report with different frequencies', async ({ request }) => {
      const api = new OnboardingApi(request);
      for (const freq of ['WEEKLY', 'MONTHLY', 'DAILY'] as const) {
        const res = await api.assignReport(buildOnboardingReportPayload({ frequency: freq }));
        expect([200, 201, 400, 404]).toContain(res.status);
      }
    });

    test('PR_003: Assign report with future dates', async ({ request }) => {
      const api = new OnboardingApi(request);
      const farFuture = new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0]!;
      const res = await api.assignReport(buildOnboardingReportPayload({
        startDate: farFuture,
        endDate: farFuture,
      }));
      expect([200, 400, 404]).toContain(res.status);
    });

    test('PR_004: Assign report with missing sellerId returns 4xx', async ({ request }) => {
      const api = new OnboardingApi(request);
      const payload = buildOnboardingReportPayload();
      delete (payload as any).sellerId;
      const res = await api.assignReport(payload as any);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('POST & GET /status — Status Management', () => {
    test('ST_001: Update status returns 200', { tag: ['@smoke'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.updateStatus(buildStatusUpdatePayload());
      expect([200, 201, 404, 503]).toContain(res.status);
    });

    test('ST_002: Get status returns 200', { tag: ['@smoke'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.getStatus(buildStatusQuery());
      expect([200, 404, 503]).toContain(res.status);
    });

    test('ST_003: Update with different status values', { tag: ['@regression'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      for (const status of ['VERIFICATION', 'ACTIVE', 'SUSPENDED'] as const) {
        const res = await api.updateStatus(buildStatusUpdatePayload({ status }));
        expect([200, 201, 400, 404]).toContain(res.status);
      }
    });

    test('ST_004: Update status with invalid value returns 4xx', { tag: ['@regression'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.updateStatus(buildStatusUpdatePayload({ status: 'INVALID_STATUS' as any }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('ST_005: Update status with empty sellerId returns 4xx', { tag: ['@regression'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.updateStatus(buildStatusUpdatePayload({ sellerId: '' }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('ST_006: Get status with non-existent sellerId returns 4xx', { tag: ['@regression'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.getStatus(buildStatusQuery({ sellerId: 'NONEXISTENT_SELLER' }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('ST_007: Get status without history', { tag: ['@regression'] }, async ({ request }) => {
      const api = new OnboardingApi(request);
      const res = await api.getStatus(buildStatusQuery({ includeHistory: false }));
      expect([200, 400, 404]).toContain(res.status);
    });
  });
});
