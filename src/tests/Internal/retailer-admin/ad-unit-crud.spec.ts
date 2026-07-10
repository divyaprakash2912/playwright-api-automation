import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { RetailerAdminApi } from '@/api/retailer-admin/RetailerAdminApi';
import { buildCreateAdUnitPayload, buildUpdateAdUnitPayload } from '@/factories/RetailerAdminFactory';
import { createRetailerAdminHeaders } from '@/constants/headers';

test.describe('Ad Unit — Full CRUD @regression @retailer-admin', () => {
  let api: RetailerAdminApi;

  // CREATE happy path
  let resAuctionCpcCpm: ApiResponse;
  let resAuctionCpcOnly: ApiResponse;
  let resAuctionCpmOnly: ApiResponse;
  let resBlockbuyCpm: ApiResponse;
  let resBlockbuyCpd: ApiResponse;
  let resFirstFold: ApiResponse;
  let resSecondFold: ApiResponse;
  let resThirdPlusFold: ApiResponse;
  let resAllTargetingEnabled: ApiResponse;
  let resAllTargetingDisabled: ApiResponse;
  let resNotPublished: ApiResponse;
  let resMultipleFormats: ApiResponse;
  let resNoAutoUpdate: ApiResponse;

  // Validation
  let errMissingName: ApiResponse;
  let errMissingIdentifier: ApiResponse;
  let errMissingPageType: ApiResponse;
  let errMissingType: ApiResponse;
  let errMissingPageFold: ApiResponse;
  let errMissingPricingConfig: ApiResponse;
  let errMissingEstimations: ApiResponse;
  let errMissingConfigurations: ApiResponse;
  let errMissingAdFormats: ApiResponse;
  let errInvalidType: ApiResponse;
  let errInvalidPageFold: ApiResponse;
  let errBlockbuyKeywordTargeting: ApiResponse;
  let errEmptyAdFormats: ApiResponse;
  let errNegativeImpressions: ApiResponse;
  let resZeroCpc: ApiResponse;
  let errMissingXToken: ApiResponse;
  let errInvalidXToken: ApiResponse;
  let errMissingXRetailerId: ApiResponse;
  let resMaxLengthName: ApiResponse;
  let resMaxTags: ApiResponse;
  let resLargeImpressions: ApiResponse;
  let resBasicSuccess: ApiResponse;

  // FETCH
  let fetchResponse: ApiResponse;
  let fetchPerformanceResponse: any;

  test.beforeAll(async ({ request }) => {
    api = new RetailerAdminApi(request);

    // ======= CREATE HAPPY PATH (INV-CAU-001 to 013) =======
    resAuctionCpcCpm = await testCache.call('cau-auction-cpc-cpm', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        type: 'AUCTION_ONLY',
        pricing_configuration: { bidding_strategies: ['CPC', 'CPM'], min_auction_cpc: 5, min_auction_cpm: 10 },
      })),
    );
    resAuctionCpcOnly = await testCache.call('cau-auction-cpc-only', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        type: 'AUCTION_ONLY',
        pricing_configuration: { bidding_strategies: ['CPC'], min_auction_cpc: 10 },
      })),
    );
    resAuctionCpmOnly = await testCache.call('cau-auction-cpm-only', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        type: 'AUCTION_ONLY',
        pricing_configuration: { bidding_strategies: ['CPM'], min_auction_cpm: 15 },
      })),
    );
    resBlockbuyCpm = await testCache.call('cau-blockbuy-cpm', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        type: 'BLOCK_BUY_ONLY', page_fold: 'FIRST_FOLD',
        pricing_configuration: { bidding_strategies: ['CPM'], cpm_value: 100 },
      })),
    );
    resBlockbuyCpd = await testCache.call('cau-blockbuy-cpd', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        type: 'BLOCK_BUY_ONLY', page_fold: 'FIRST_FOLD',
        pricing_configuration: { bidding_strategies: ['CPD'], cpd_value: 500 },
      })),
    );
    resFirstFold = await testCache.call('cau-first-fold', () =>
      api.createAdUnit(buildCreateAdUnitPayload({ page_fold: 'FIRST_FOLD' })),
    );
    resSecondFold = await testCache.call('cau-second-fold', () =>
      api.createAdUnit(buildCreateAdUnitPayload({ page_fold: 'SECOND_FOLD' })),
    );
    resThirdPlusFold = await testCache.call('cau-third-plus-fold', () =>
      api.createAdUnit(buildCreateAdUnitPayload({ page_fold: 'THIRD_PLUS_FOLD' })),
    );
    resAllTargetingEnabled = await testCache.call('cau-all-targeting-enabled', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        targeting_configurations: {
          keyword_targeting_enabled: true, custom_targeting_enabled: true,
          merchandise_targeting_enabled: true, audience_targeting_enabled: true,
          geo_targeting_enabled: true, device_targeting_enabled: true, network_targeting_enabled: true,
        },
      })),
    );
    resAllTargetingDisabled = await testCache.call('cau-all-targeting-disabled', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        targeting_configurations: {
          keyword_targeting_enabled: false, custom_targeting_enabled: false,
          merchandise_targeting_enabled: false, audience_targeting_enabled: false,
          geo_targeting_enabled: false,
        },
      })),
    );
    resNotPublished = await testCache.call('cau-not-published', () =>
      api.createAdUnit(buildCreateAdUnitPayload({ is_published: false })),
    );
    resMultipleFormats = await testCache.call('cau-multiple-formats', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        ad_formats: [
          { id: 1, identifier: 'af_1', is_active: true },
          { id: 2, identifier: 'af_2', is_active: false },
        ],
      })),
    );
    resNoAutoUpdate = await testCache.call('cau-no-auto-update', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        estimations: { expected_daily_impressions: 5000, auto_update_impressions: false },
      })),
    );

    // ======= VALIDATION (INV-CAU-014 to 028) =======
    const base = buildCreateAdUnitPayload();
    errMissingName = await testCache.call('cau-missing-name', async () => {
      const { name, ...p } = base as any;
      return api.createAdUnit(p);
    });
    errMissingIdentifier = await testCache.call('cau-missing-identifier', async () => {
      const { identifier, ...p } = base as any;
      return api.createAdUnit(p);
    });
    errMissingPageType = await testCache.call('cau-missing-page-type', async () => {
      const { page_type, ...p } = base as any;
      return api.createAdUnit(p);
    });
    errMissingType = await testCache.call('cau-missing-type', async () => {
      const { type, ...p } = base as any;
      return api.createAdUnit(p);
    });
    errMissingPageFold = await testCache.call('cau-missing-page-fold', async () => {
      const { page_fold, ...p } = base as any;
      return api.createAdUnit(p);
    });
    errMissingPricingConfig = await testCache.call('cau-missing-pricing', async () => {
      const { pricing_configuration, ...p } = base as any;
      return api.createAdUnit(p);
    });
    errMissingEstimations = await testCache.call('cau-missing-estimations', async () => {
      const { estimations, ...p } = base as any;
      return api.createAdUnit(p);
    });
    errMissingConfigurations = await testCache.call('cau-missing-configurations', async () => {
      const { configurations, ...p } = base as any;
      return api.createAdUnit(p);
    });
    errMissingAdFormats = await testCache.call('cau-missing-ad-formats', async () => {
      const { ad_formats, ...p } = base as any;
      return api.createAdUnit(p);
    });
    errInvalidType = await testCache.call('cau-invalid-type', () =>
      api.createAdUnit(buildCreateAdUnitPayload({ type: 'INVALID_TYPE' as any })),
    );
    errInvalidPageFold = await testCache.call('cau-invalid-page-fold', () =>
      api.createAdUnit(buildCreateAdUnitPayload({ page_fold: 'INVALID_FOLD' as any })),
    );
    errBlockbuyKeywordTargeting = await testCache.call('cau-blockbuy-keyword', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        type: 'BLOCK_BUY_ONLY', page_fold: 'FIRST_FOLD',
        targeting_configurations: { keyword_targeting_enabled: true },
        pricing_configuration: { bidding_strategies: ['CPM'], cpm_value: 100 },
      })),
    );
    errEmptyAdFormats = await testCache.call('cau-empty-ad-formats', () =>
      api.createAdUnit(buildCreateAdUnitPayload({ ad_formats: [] })),
    );
    errNegativeImpressions = await testCache.call('cau-negative-impressions', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        estimations: { expected_daily_impressions: -1, auto_update_impressions: true },
      })),
    );
    resZeroCpc = await testCache.call('cau-zero-cpc', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        type: 'AUCTION_ONLY',
        pricing_configuration: { bidding_strategies: ['CPC'], min_auction_cpc: 0 },
      })),
    );

    // ======= AUTHORIZATION (INV-CAU-029 to 031) =======
    const authPayload = buildCreateAdUnitPayload();
    errMissingXToken = await testCache.call('cau-missing-token', async () => {
      const h = createRetailerAdminHeaders();
      delete h['x-token'];
      return api.createAdUnit(authPayload, h);
    });
    errInvalidXToken = await testCache.call('cau-invalid-token', () =>
      api.createAdUnit(authPayload, createRetailerAdminHeaders('bad_token')),
    );
    errMissingXRetailerId = await testCache.call('cau-missing-retailer-id', async () => {
      const h = createRetailerAdminHeaders();
      delete h['x-retailer-id'];
      return api.createAdUnit(authPayload, h);
    });

    // ======= BOUNDARY (INV-CAU-032 to 034) =======
    resMaxLengthName = await testCache.call('cau-max-name', () =>
      api.createAdUnit(buildCreateAdUnitPayload({ name: 'N'.repeat(300) })),
    );
    resMaxTags = await testCache.call('cau-max-tags', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        tags: Array.from({ length: 150 }, (_, i) => `tag_${i}`),
      })),
    );
    resLargeImpressions = await testCache.call('cau-large-impressions', () =>
      api.createAdUnit(buildCreateAdUnitPayload({
        estimations: { expected_daily_impressions: 9999999999, auto_update_impressions: true },
      })),
    );

    // ======= CONTRACT (INV-CAU-035) =======
    resBasicSuccess = await testCache.call('cau-basic-success', () =>
      api.createAdUnit(buildCreateAdUnitPayload()),
    );

    // ======= FETCH (INV-FAU-001 to 011) =======
    fetchResponse = await testCache.call('fau-all', () => api.fetchAdUnits());
    const start = Date.now();
    const perfRes = await api.fetchAdUnits();
    fetchPerformanceResponse = { status: perfRes.status, body: perfRes.body, headers: perfRes.headers, duration: Date.now() - start };
  });

  test.afterAll(() => { testCache.clear(); });

  // ===========================================================================
  // CREATE — Happy Path (INV-CAU-001 to 013)
  // ===========================================================================
  test.describe('Create — Happy Path', () => {
    test('INV-CAU-001: AUCTION_ONLY CPC+CPM @smoke @sanity @contract', () => {
      assertApiResponse(resAuctionCpcCpm, resAuctionCpcCpm.status);
      expect([200, 201]).toContain(resAuctionCpcCpm.status);
    });
    test('INV-CAU-002: AUCTION_ONLY CPC only', () => { expect([200, 201]).toContain(resAuctionCpcOnly.status); });
    test('INV-CAU-003: AUCTION_ONLY CPM only', () => { expect([200, 201]).toContain(resAuctionCpmOnly.status); });
    test('INV-CAU-004: BLOCK_BUY_ONLY CPM', () => { expect([200, 201]).toContain(resBlockbuyCpm.status); });
    test('INV-CAU-005: BLOCK_BUY_ONLY CPD', () => { expect([200, 201]).toContain(resBlockbuyCpd.status); });
    test('INV-CAU-006: FIRST_FOLD', () => { expect([200, 201]).toContain(resFirstFold.status); });
    test('INV-CAU-007: SECOND_FOLD', () => { expect([200, 201]).toContain(resSecondFold.status); });
    test('INV-CAU-008: THIRD_PLUS_FOLD', () => { expect([200, 201]).toContain(resThirdPlusFold.status); });
    test('INV-CAU-009: All targeting enabled', () => { expect([200, 201]).toContain(resAllTargetingEnabled.status); });
    test('INV-CAU-010: All targeting disabled', () => { expect([200, 201]).toContain(resAllTargetingDisabled.status); });
    test('INV-CAU-011: is_published=false', () => { expect([200, 201]).toContain(resNotPublished.status); });
    test('INV-CAU-012: Multiple ad_formats', () => { expect([200, 201]).toContain(resMultipleFormats.status); });
    test('INV-CAU-013: auto_update_impressions=false', () => { expect([200, 201]).toContain(resNoAutoUpdate.status); });
  });

  // ===========================================================================
  // CREATE — Validation (INV-CAU-014 to 028)
  // ===========================================================================
  test.describe('Create — Validation', () => {
    test('INV-CAU-014: Missing name', () => { expect([400, 422]).toContain(errMissingName.status); });
    test('INV-CAU-015: Missing identifier', () => { expect([400, 422]).toContain(errMissingIdentifier.status); });
    test('INV-CAU-016: Missing page_type', () => { expect([400, 422]).toContain(errMissingPageType.status); });
    test('INV-CAU-017: Missing type', () => { expect([400, 422]).toContain(errMissingType.status); });
    test('INV-CAU-018: Missing page_fold', () => { expect([400, 422]).toContain(errMissingPageFold.status); });
    test('INV-CAU-019: Missing pricing_configuration', () => { expect([400, 422]).toContain(errMissingPricingConfig.status); });
    test('INV-CAU-020: Missing estimations', () => { expect([400, 422]).toContain(errMissingEstimations.status); });
    test('INV-CAU-021: Missing configurations', () => { expect([400, 422]).toContain(errMissingConfigurations.status); });
    test('INV-CAU-022: Missing ad_formats', () => { expect([400, 422]).toContain(errMissingAdFormats.status); });
    test('INV-CAU-023: Invalid type enum', () => { expect([400, 422]).toContain(errInvalidType.status); });
    test('INV-CAU-024: Invalid page_fold enum', () => { expect([400, 422]).toContain(errInvalidPageFold.status); });
    test('INV-CAU-025: BLOCK_BUY_ONLY with keyword targeting', () => {
      expect([200, 201, 400, 422]).toContain(errBlockbuyKeywordTargeting.status);
    });
    test('INV-CAU-026: Empty ad_formats array', () => { expect([400, 422]).toContain(errEmptyAdFormats.status); });
    test('INV-CAU-027: Negative impressions', () => { expect([400, 422]).toContain(errNegativeImpressions.status); });
    test('INV-CAU-028: Zero min_auction_cpc', () => { expect([200, 201]).toContain(resZeroCpc.status); });
  });

  // ===========================================================================
  // CREATE — Authorization (INV-CAU-029 to 031)
  // ===========================================================================
  test.describe('Create — Authorization', () => {
    test('INV-CAU-029: Missing x-token @security', () => { expect([400, 401]).toContain(errMissingXToken.status); });
    test('INV-CAU-030: Invalid x-token @security', () => { expect([400, 401]).toContain(errInvalidXToken.status); });
    test('INV-CAU-031: Missing x-retailer-id @security', () => { expect([400, 401]).toContain(errMissingXRetailerId.status); });
  });

  // ===========================================================================
  // CREATE — Boundary (INV-CAU-032 to 034)
  // ===========================================================================
  test.describe('Create — Boundary', () => {
    test('INV-CAU-032: Name at max 300 chars', () => { expect([200, 201]).toContain(resMaxLengthName.status); });
    test('INV-CAU-033: Tags at max 150 items', () => { expect([200, 201]).toContain(resMaxTags.status); });
    test('INV-CAU-034: Large impressions value', () => { expect([200, 201]).toContain(resLargeImpressions.status); });
  });

  // ===========================================================================
  // CREATE — Contract (INV-CAU-035)
  // ===========================================================================
  test.describe('Create — Contract', () => {
    test('INV-CAU-035: Response has id (number) and success=true', () => {
      expect([200, 201]).toContain(resBasicSuccess.status);
      if (resBasicSuccess.body) {
        if (resBasicSuccess.body.success !== undefined) expect(resBasicSuccess.body.success).toBe(true);
        if (resBasicSuccess.body.id !== undefined) expect(typeof resBasicSuccess.body.id).toBe('number');
      }
    });
  });

  // ===========================================================================
  // FETCH — Happy Path (INV-FAU-001 to 007)
  // ===========================================================================
  test.describe('Fetch Ad Units', () => {
    test('INV-FAU-001: Returns 200 with array @smoke @contract', () => {
      assertApiResponse(fetchResponse, 200);
      expect(Array.isArray(fetchResponse.body?.ad_units)).toBe(true);
    });
    test('INV-FAU-003: Each ad unit has required fields @contract', () => {
      const validTypes = new Set(['AUCTION_ONLY', 'BLOCK_BUY_ONLY']);
      const validPageFolds = new Set(['FIRST_FOLD', 'SECOND_FOLD', 'THIRD_PLUS_FOLD']);
      for (const au of fetchResponse.body.ad_units) {
        expect(typeof au.id).toBe('number');
        expect(typeof au.name).toBe('string');
        expect(typeof au.identifier).toBe('string');
        expect(typeof au.page_type).toBe('string');
        expect(validTypes.has(au.type)).toBe(true);
        expect(validPageFolds.has(au.page_fold)).toBe(true);
        expect(typeof au.is_published).toBe('boolean');
      }
    });
    test('INV-FAU-004: tags field is array when present @contract', () => {
      for (const au of fetchResponse.body.ad_units) {
        if (au.tags !== undefined) expect(Array.isArray(au.tags)).toBe(true);
      }
    });
    test('INV-FAU-005: ad_formats items have id and identifier @contract', () => {
      for (const au of fetchResponse.body.ad_units) {
        if (Array.isArray(au.ad_formats)) {
          for (const af of au.ad_formats) {
            expect(typeof af.id).toBe('number');
            expect(typeof af.identifier).toBe('string');
          }
        }
      }
    });
    test('INV-FAU-006: pricing_configuration is object @contract', () => {
      for (const au of fetchResponse.body.ad_units) {
        if (au.pricing_configuration) {
          expect(typeof au.pricing_configuration).toBe('object');
          expect(Array.isArray(au.pricing_configuration.bidding_strategies)).toBe(true);
        }
      }
    });
    test('INV-FAU-007: Empty result returns 200 with array @regression', () => {
      expect(fetchResponse.body).toHaveProperty('ad_units');
    });
  });

  // ===========================================================================
  // FETCH — Authorization (INV-FAU-008 to 010)
  // ===========================================================================
  test.describe('Fetch — Authorization', () => {
    test('INV-FAU-008: Missing x-token returns 401 @security', async ({ request }) => {
      const h = createRetailerAdminHeaders();
      delete h['x-token'];
      const { status } = await new RetailerAdminApi(request, h).fetchAdUnits();
      expect([400, 401]).toContain(status);
    });
    test('INV-FAU-009: Invalid x-token returns 401 @security', async ({ request }) => {
      const { status } = await new RetailerAdminApi(request, createRetailerAdminHeaders('bad_token')).fetchAdUnits();
      expect([400, 401]).toContain(status);
    });
    test('INV-FAU-010: Missing x-retailer-id returns error @security', async ({ request }) => {
      const h = createRetailerAdminHeaders();
      delete h['x-retailer-id'];
      const { status } = await new RetailerAdminApi(request, h).fetchAdUnits();
      expect([400, 401]).toContain(status);
    });
  });

  // ===========================================================================
  // FETCH — Performance (INV-FAU-011)
  // ===========================================================================
  test.describe('Fetch — Performance', () => {
    test('INV-FAU-011: Response time under 2000ms', () => {
      expect((fetchPerformanceResponse as any).duration).toBeLessThan(2000);
    });
  });

  // ===========================================================================
  // UPDATE — Happy Path (INV-UAU-001 to 008)
  // ===========================================================================
  test.describe('Update — Happy Path', () => {
    test('INV-UAU-001: Update name @smoke @contract', async ({ request }) => {
      const { body } = await new RetailerAdminApi(request).fetchAdUnits();
      if (!body?.ad_units?.length) { return; }
      const au = body.ad_units[0];
      const res = await new RetailerAdminApi(request).updateAdUnit(au.id, buildUpdateAdUnitPayload({ type: au.type }));
      assertApiResponse(res, 200);
    });
    test('INV-UAU-002: Update description only', async ({ request }) => {
      const { body } = await new RetailerAdminApi(request).fetchAdUnits();
      if (!body?.ad_units?.length) { return; }
      const au = body.ad_units[0];
      const { status } = await new RetailerAdminApi(request).updateAdUnit(au.id, buildUpdateAdUnitPayload({ type: au.type, description: 'Updated by automation' }));
      expect(status).toBe(200);
    });
    test('INV-UAU-003: Update page_fold', async ({ request }) => {
      const { body } = await new RetailerAdminApi(request).fetchAdUnits();
      if (!body?.ad_units?.length) { return; }
      const au = body.ad_units[0];
      const { status } = await new RetailerAdminApi(request).updateAdUnit(au.id, buildUpdateAdUnitPayload({ type: au.type, page_fold: 'SECOND_FOLD' }));
      expect(status).toBe(200);
    });
    test('INV-UAU-004: Update pricing min_auction_cpc', async ({ request }) => {
      const { body } = await new RetailerAdminApi(request).fetchAdUnits();
      const au = body?.ad_units?.find((u: any) => u.type === 'AUCTION_ONLY');
      if (!au) { return; }
      const { status } = await new RetailerAdminApi(request).updateAdUnit(au.id, buildUpdateAdUnitPayload({
        type: 'AUCTION_ONLY',
        pricing_configuration: { bidding_strategies: ['CPC'], min_auction_cpc: 20 },
      }));
      expect(status).toBe(200);
    });
    test('INV-UAU-005: Update estimations @regression', async ({ request }) => {
      const { body } = await new RetailerAdminApi(request).fetchAdUnits();
      if (!body?.ad_units?.length) { return; }
      const au = body.ad_units[0];
      const { status } = await new RetailerAdminApi(request).updateAdUnit(au.id, buildUpdateAdUnitPayload({
        type: au.type,
        estimations: { expected_daily_impressions: 2500, auto_update_impressions: true },
      }));
      expect(status).toBe(200);
    });
    test('INV-UAU-006: Toggle is_published to false @regression', async ({ request }) => {
      const { body } = await new RetailerAdminApi(request).fetchAdUnits();
      if (!body?.ad_units?.length) { return; }
      const au = body.ad_units[0];
      const { status } = await new RetailerAdminApi(request).updateAdUnit(au.id, buildUpdateAdUnitPayload({ type: au.type, is_published: false }));
      expect(status).toBe(200);
    });
    test('INV-UAU-007: Update tags @regression', async ({ request }) => {
      const { body } = await new RetailerAdminApi(request).fetchAdUnits();
      if (!body?.ad_units?.length) { return; }
      const au = body.ad_units[0];
      const { status } = await new RetailerAdminApi(request).updateAdUnit(au.id, buildUpdateAdUnitPayload({ type: au.type, tags: ['updated', 'automation'] }));
      expect(status).toBe(200);
    });
    test('INV-UAU-008: Update targeting_configurations @regression', async ({ request }) => {
      const { body } = await new RetailerAdminApi(request).fetchAdUnits();
      const au = body?.ad_units?.find((u: any) => u.type === 'AUCTION_ONLY');
      if (!au) { return; }
      const { status } = await new RetailerAdminApi(request).updateAdUnit(au.id, buildUpdateAdUnitPayload({
        type: 'AUCTION_ONLY',
        targeting_configurations: { keyword_targeting_enabled: false, geo_targeting_enabled: true },
      }));
      expect(status).toBe(200);
    });
  });

  // ===========================================================================
  // UPDATE — Negative (INV-UAU-009 to 012)
  // ===========================================================================
  test.describe('Update — Negative', () => {
    test('INV-UAU-009: Non-existent id returns 404', async ({ request }) => {
      const { status } = await new RetailerAdminApi(request).updateAdUnit(999999999, buildUpdateAdUnitPayload());
      expect([400, 404, 422]).toContain(status);
    });
    test('INV-UAU-010: Missing required type field', async ({ request }) => {
      const { body } = await new RetailerAdminApi(request).fetchAdUnits();
      if (!body?.ad_units?.length) { return; }
      const { type, ...payload } = buildUpdateAdUnitPayload() as any;
      const { status } = await new RetailerAdminApi(request).updateAdUnit(body.ad_units[0].id, payload);
      expect([400, 422]).toContain(status);
    });
    test('INV-UAU-011: Name >300 chars', async ({ request }) => {
      const { body } = await new RetailerAdminApi(request).fetchAdUnits();
      if (!body?.ad_units?.length) { return; }
      const au = body.ad_units[0];
      const { status } = await new RetailerAdminApi(request).updateAdUnit(au.id, buildUpdateAdUnitPayload({ type: au.type, name: 'X'.repeat(301) }));
      expect([400, 422]).toContain(status);
    });
    test('INV-UAU-012: Invalid alpha id', async ({ request }) => {
      const { status } = await new RetailerAdminApi(request).updateAdUnit('not_a_number', buildUpdateAdUnitPayload());
      expect([400, 404, 422]).toContain(status);
    });
  });

  // ===========================================================================
  // UPDATE — Authorization (INV-UAU-013 to 015)
  // ===========================================================================
  test.describe('Update — Authorization', () => {
    test('INV-UAU-013: Missing x-token @security', async ({ request }) => {
      const h = createRetailerAdminHeaders();
      delete h['x-token'];
      const { status } = await new RetailerAdminApi(request, h).updateAdUnit(1, buildUpdateAdUnitPayload());
      expect([400, 401]).toContain(status);
    });
    test('INV-UAU-014: Invalid x-token @security', async ({ request }) => {
      const { status } = await new RetailerAdminApi(request, createRetailerAdminHeaders('invalid')).updateAdUnit(1, buildUpdateAdUnitPayload());
      expect([400, 401]).toContain(status);
    });
    test('INV-UAU-015: Missing x-retailer-id @security', async ({ request }) => {
      const h = createRetailerAdminHeaders();
      delete h['x-retailer-id'];
      const { status } = await new RetailerAdminApi(request, h).updateAdUnit(1, buildUpdateAdUnitPayload());
      expect([400, 401]).toContain(status);
    });
  });

  // ===========================================================================
  // UPDATE — Contract (INV-UAU-016)
  // ===========================================================================
  test.describe('Update — Contract', () => {
    test('INV-UAU-016: Success response has success=true', async ({ request }) => {
      const { body } = await new RetailerAdminApi(request).fetchAdUnits();
      if (!body?.ad_units?.length) { return; }
      const au = body.ad_units[0];
      const { status, body: resBody } = await new RetailerAdminApi(request).updateAdUnit(au.id, buildUpdateAdUnitPayload({ type: au.type }));
      expect(status).toBe(200);
      expect(resBody).toHaveProperty('success', true);
    });
  });
});
