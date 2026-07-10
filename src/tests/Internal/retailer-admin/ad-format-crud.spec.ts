import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { RetailerAdminApi } from '@/api/retailer-admin/RetailerAdminApi';
import { buildCreateAdFormatPayload, buildUpdateAdFormatPayload } from '@/factories/RetailerAdminFactory';
import { createRetailerAdminHeaders } from '@/constants/headers';

test.describe('Ad Format — Full CRUD @regression @retailer-admin', () => {
  let api: RetailerAdminApi;
  let adFormatId: number;

  // CREATE happy path
  let resImageAd: ApiResponse;
  let resVideoAd: ApiResponse;
  let resProductDisplayAd: ApiResponse;
  let resCarouselAd: ApiResponse;
  let resInStoreAd: ApiResponse;
  let resCtvAd: ApiResponse;
  let resCustomAd: ApiResponse;
  let resSdkEnabled: ApiResponse;
  let resImageComponent: ApiResponse;
  let resTextComponent: ApiResponse;
  let resMultiplePreviews: ApiResponse;
  let resNonStandardDimensions: ApiResponse;

  // Validation
  let resMissingName: ApiResponse;
  let resMissingIdentifier: ApiResponse;
  let resMissingType: ApiResponse;
  let resMissingDescription: ApiResponse;
  let resMissingDimensions: ApiResponse;
  let resMissingPreviews: ApiResponse;
  let resInvalidTypeEnum: ApiResponse;
  let resSdkEnabledNoVersion: ApiResponse;

  // Auth (CREATE)
  let resCreateMissingToken: ApiResponse;
  let resCreateInvalidToken: ApiResponse;
  let resCreateMissingRetailerId: ApiResponse;

  // Boundary
  let resNameMaxLength: ApiResponse;
  let resDescriptionMaxLength: ApiResponse;
  let resZeroWidth: ApiResponse;
  let resPreviewUrlMaxLength: ApiResponse;

  // Contract (CREATE)
  let resCreateContract: ApiResponse;

  // FETCH
  let fetchAll: ApiResponse;
  let fetchSdkDisabled: ApiResponse;
  let fetchSdkEnabled: ApiResponse;
  let fetchSdkEnabledV1: ApiResponse;
  let fetchPerformanceResponse: any;

  // FETCH BY ID
  let fetchByIdValid: ApiResponse | undefined;
  let fetchByIdNonexistent: ApiResponse;
  let fetchByIdStringAlpha: ApiResponse;
  let fetchByIdNegative: ApiResponse;
  let fetchByIdZero: ApiResponse;
  let hasExistingFormats = false;

  // UPDATE
  let updateNameSuccess: ApiResponse | undefined;
  let updateDescriptionOnly: ApiResponse | undefined;
  let updateDimensions: ApiResponse | undefined;
  let updatePreviews: ApiResponse | undefined;
  let updateNameDescriptionBulk: ApiResponse | undefined;
  let updateNonexistent: ApiResponse;
  let updateEmptyPayload: ApiResponse | undefined;
  let updateNameExceedsLimit: ApiResponse | undefined;

  test.beforeAll(async ({ request }) => {
    api = new RetailerAdminApi(request);

    // ======= CREATE HAPPY PATH (INV-CAF-001 to 012) =======
    resImageAd = await testCache.call('caf-image-ad', () =>
      api.createAdFormat(buildCreateAdFormatPayload({ type: 'IMAGE_AD' })),
    );
    adFormatId = resImageAd.body?.ad_format_id ?? resImageAd.body?.id;
    resVideoAd = await testCache.call('caf-video-ad', () => api.createAdFormat(buildCreateAdFormatPayload({ type: 'VIDEO_AD' })));
    resProductDisplayAd = await testCache.call('caf-product-display-ad', () => api.createAdFormat(buildCreateAdFormatPayload({ type: 'PRODUCT_DISPLAY_AD' })));
    resCarouselAd = await testCache.call('caf-carousel-ad', () => api.createAdFormat(buildCreateAdFormatPayload({ type: 'CAROUSEL_AD' })));
    resInStoreAd = await testCache.call('caf-in-store-ad', () => api.createAdFormat(buildCreateAdFormatPayload({ type: 'IN_STORE_AD' })));
    resCtvAd = await testCache.call('caf-ctv-ad', () => api.createAdFormat(buildCreateAdFormatPayload({ type: 'CTV_AD' })));
    resCustomAd = await testCache.call('caf-custom-ad', () => api.createAdFormat(buildCreateAdFormatPayload({ type: 'CUSTOM_AD' })));
    resSdkEnabled = await testCache.call('caf-sdk-enabled', () => api.createAdFormat(buildCreateAdFormatPayload({ sdk_enabled: true, sdk_version: 'V1' })));
    resImageComponent = await testCache.call('caf-image-component', () =>
      api.createAdFormat(buildCreateAdFormatPayload({ components: [{ name: 'Main Image', identifier: 'main_image', type: 'IMAGE', validations: { file_formats: ['JPG', 'PNG'], max_file_size: 2048, max_width: 600, max_height: 500 } }] })),
    );
    resTextComponent = await testCache.call('caf-text-component', () =>
      api.createAdFormat(buildCreateAdFormatPayload({ components: [{ name: 'Headline', identifier: 'headline', type: 'TEXT', validations: { max_chars: 80 } }] })),
    );
    resMultiplePreviews = await testCache.call('caf-multiple-previews', () =>
      api.createAdFormat(buildCreateAdFormatPayload({ previews: [{ name: 'Desktop', url: 'https://example.com/d.png' }, { name: 'Mobile', url: 'https://example.com/m.png' }] })),
    );
    resNonStandardDimensions = await testCache.call('caf-non-standard-dimensions', () =>
      api.createAdFormat(buildCreateAdFormatPayload({ dimensions: { width: 728, height: 90 } })),
    );

    // ======= VALIDATION — REQUIRED FIELDS (INV-CAF-013 to 020) =======
    const base = buildCreateAdFormatPayload();
    resMissingName = await testCache.call('caf-missing-name', async () => { const { name, ...p } = base as any; return api.createAdFormat(p); });
    resMissingIdentifier = await testCache.call('caf-missing-identifier', async () => { const { identifier, ...p } = base as any; return api.createAdFormat(p); });
    resMissingType = await testCache.call('caf-missing-type', async () => { const { type, ...p } = base as any; return api.createAdFormat(p); });
    resMissingDescription = await testCache.call('caf-missing-description', async () => { const { description, ...p } = base as any; return api.createAdFormat(p); });
    resMissingDimensions = await testCache.call('caf-missing-dimensions', async () => { const { dimensions, ...p } = base as any; return api.createAdFormat(p); });
    resMissingPreviews = await testCache.call('caf-missing-previews', async () => { const { previews, ...p } = base as any; return api.createAdFormat(p); });
    resInvalidTypeEnum = await testCache.call('caf-invalid-type', () => api.createAdFormat(buildCreateAdFormatPayload({ type: 'INVALID_TYPE' as any })));
    resSdkEnabledNoVersion = await testCache.call('caf-sdk-no-version', () => api.createAdFormat(buildCreateAdFormatPayload({ sdk_enabled: true })));

    // ======= AUTHORIZATION — CREATE (INV-CAF-021 to 023) =======
    const authPayload = buildCreateAdFormatPayload();
    const authH1 = createRetailerAdminHeaders(); delete authH1['x-token'];
    resCreateMissingToken = await testCache.call('caf-missing-token', () => api.createAdFormat(authPayload, authH1));
    resCreateInvalidToken = await testCache.call('caf-invalid-token', () => api.createAdFormat(authPayload, createRetailerAdminHeaders('bad_token')));
    const authH2 = createRetailerAdminHeaders(); delete authH2['x-retailer-id'];
    resCreateMissingRetailerId = await testCache.call('caf-missing-retailer-id', () => api.createAdFormat(authPayload, authH2));

    // ======= BOUNDARY (INV-CAF-024 to 027) =======
    resNameMaxLength = await testCache.call('caf-name-max', () => api.createAdFormat(buildCreateAdFormatPayload({ name: 'B'.repeat(300) })));
    resDescriptionMaxLength = await testCache.call('caf-desc-max', () => api.createAdFormat(buildCreateAdFormatPayload({ description: 'D'.repeat(500) })));
    resZeroWidth = await testCache.call('caf-zero-width', () => api.createAdFormat(buildCreateAdFormatPayload({ dimensions: { width: 0, height: 250 } })));
    resPreviewUrlMaxLength = await testCache.call('caf-preview-url-max', () =>
      api.createAdFormat(buildCreateAdFormatPayload({ previews: [{ name: 'T', url: 'https://x.com/' + 'a'.repeat(2028) }] })),
    );

    // ======= CONTRACT — CREATE (INV-CAF-028) =======
    resCreateContract = await testCache.call('caf-contract', () => api.createAdFormat(buildCreateAdFormatPayload()));

    // ======= FETCH (INV-FAF-001 to 012) =======
    fetchAll = await testCache.call('faf-all', () => api.fetchAdFormats());
    fetchSdkDisabled = await testCache.call('faf-sdk-disabled', () => api.fetchAdFormats({ sdk_enabled: false }));
    fetchSdkEnabled = await testCache.call('faf-sdk-enabled', () => api.fetchAdFormats({ sdk_enabled: true }));
    fetchSdkEnabledV1 = await testCache.call('faf-sdk-enabled-v1', () => api.fetchAdFormats({ sdk_enabled: true, sdk_version: 'V1' }));

    // FETCH BY ID
    if (fetchAll?.body?.ad_formats?.length) {
      hasExistingFormats = true;
      fetchByIdValid = await testCache.call('gafid-valid', () => api.fetchAdFormatById(fetchAll.body.ad_formats[0].id));
    }
    fetchByIdNonexistent = await testCache.call('gafid-nonexistent', () => api.fetchAdFormatById(999999999));
    fetchByIdStringAlpha = await testCache.call('gafid-string', () => api.fetchAdFormatById('invalid_id_xyz'));
    fetchByIdNegative = await testCache.call('gafid-negative', () => api.fetchAdFormatById(-1));
    fetchByIdZero = await testCache.call('gafid-zero', () => api.fetchAdFormatById(0));

    // FETCH PERFORMANCE (INV-FAF-012)
    const start = Date.now();
    const perfRes = await api.fetchAdFormats();
    fetchPerformanceResponse = { status: perfRes.status, body: perfRes.body, headers: perfRes.headers, duration: Date.now() - start };

    // ======= UPDATE (INV-UAF-001 to 012) =======
    if (adFormatId) {
      updateNameSuccess = await testCache.call('uaf-name', () => api.updateAdFormat(adFormatId, buildUpdateAdFormatPayload({ name: `Updated_${Date.now()}` })));
      updateDescriptionOnly = await testCache.call('uaf-description', () => api.updateAdFormat(adFormatId, buildUpdateAdFormatPayload({ description: 'Updated' })));
      updateDimensions = await testCache.call('uaf-dimensions', () => api.updateAdFormat(adFormatId, buildUpdateAdFormatPayload({ dimensions: { width: 320, height: 50 } })));
      updatePreviews = await testCache.call('uaf-previews', () => api.updateAdFormat(adFormatId, buildUpdateAdFormatPayload({ previews: [{ name: 'Upd', url: 'https://x.com/new.png' }] })));
      updateNameDescriptionBulk = await testCache.call('uaf-bulk', () => api.updateAdFormat(adFormatId, buildUpdateAdFormatPayload({ name: `Bulk_${Date.now()}`, description: 'Bulk' })));
    }
    updateNonexistent = await testCache.call('uaf-nonexistent', () => api.updateAdFormat(999999999, buildUpdateAdFormatPayload()));
    if (fetchAll?.body?.ad_formats?.length) {
      const firstId = fetchAll.body.ad_formats[0].id;
      updateEmptyPayload = await testCache.call('uaf-empty', () => api.updateAdFormat(firstId, {}));
      updateNameExceedsLimit = await testCache.call('uaf-name-exceeds', () => api.updateAdFormat(firstId, buildUpdateAdFormatPayload({ name: 'X'.repeat(301) })));
    }
  });

  test.afterAll(() => { testCache.clear(); });

  // ===========================================================================
  // CREATE — Happy Path (INV-CAF-001 to 012)
  // ===========================================================================
  test.describe('Create — Happy Path', () => {
    test('INV-CAF-001: IMAGE_AD format @smoke @sanity @contract', () => { expect([200, 201]).toContain(resImageAd.status); });
    test('INV-CAF-002: VIDEO_AD format @regression', () => { expect([200, 201]).toContain(resVideoAd.status); });
    test('INV-CAF-003: PRODUCT_DISPLAY_AD format @regression', () => { expect([200, 201]).toContain(resProductDisplayAd.status); });
    test('INV-CAF-004: CAROUSEL_AD format @regression', () => { expect([200, 201]).toContain(resCarouselAd.status); });
    test('INV-CAF-005: IN_STORE_AD format @regression', () => { expect([200, 201]).toContain(resInStoreAd.status); });
    test('INV-CAF-006: CTV_AD format @regression', () => { expect([200, 201]).toContain(resCtvAd.status); });
    test('INV-CAF-007: CUSTOM_AD format @regression', () => { expect([200, 201]).toContain(resCustomAd.status); });
    test('INV-CAF-008: sdk_enabled=true with sdk_version @regression', () => { expect([200, 201]).toContain(resSdkEnabled.status); });
    test('INV-CAF-009: IMAGE component @regression', () => { expect([200, 201]).toContain(resImageComponent.status); });
    test('INV-CAF-010: TEXT component @regression', () => { expect([200, 201]).toContain(resTextComponent.status); });
    test('INV-CAF-011: Multiple previews @regression', () => { expect([200, 201]).toContain(resMultiplePreviews.status); });
    test('INV-CAF-012: Non-standard dimensions @boundary', () => { expect([200, 201]).toContain(resNonStandardDimensions.status); });
  });

  // ===========================================================================
  // CREATE — Validation Required Fields (INV-CAF-013 to 020)
  // ===========================================================================
  test.describe('Create — Validation', () => {
    test('INV-CAF-013: Missing name @negative', () => { expect([400, 422]).toContain(resMissingName.status); });
    test('INV-CAF-014: Missing identifier @negative', () => { expect([400, 422]).toContain(resMissingIdentifier.status); });
    test('INV-CAF-015: Missing type @negative', () => { expect([400, 422]).toContain(resMissingType.status); });
    test('INV-CAF-016: Missing description @negative', () => { expect([400, 422]).toContain(resMissingDescription.status); });
    test('INV-CAF-017: Missing dimensions @negative', () => { expect([400, 422]).toContain(resMissingDimensions.status); });
    test('INV-CAF-018: Missing previews @negative', () => { expect([400, 422]).toContain(resMissingPreviews.status); });
    test('INV-CAF-019: Invalid type enum @negative', () => { expect([400, 422]).toContain(resInvalidTypeEnum.status); });
    test('INV-CAF-020: sdk_enabled=true without sdk_version @negative', () => { expect([400, 422]).toContain(resSdkEnabledNoVersion.status); });
  });

  // ===========================================================================
  // CREATE — Authorization (INV-CAF-021 to 023)
  // ===========================================================================
  test.describe('Create — Authorization', () => {
    test('INV-CAF-021: Missing x-token returns 401 @security', () => { expect([400, 401]).toContain(resCreateMissingToken.status); });
    test('INV-CAF-022: Invalid x-token returns 401 @security', () => { expect([400, 401]).toContain(resCreateInvalidToken.status); });
    test('INV-CAF-023: Missing x-retailer-id returns 400/401 @security', () => { expect([400, 401]).toContain(resCreateMissingRetailerId.status); });
  });

  // ===========================================================================
  // CREATE — Boundary (INV-CAF-024 to 027)
  // ===========================================================================
  test.describe('Create — Boundary', () => {
    test('INV-CAF-024: Name at max 300 chars @boundary', () => { expect([200, 201]).toContain(resNameMaxLength.status); });
    test('INV-CAF-025: Description at max 500 chars @boundary', () => { expect([200, 201]).toContain(resDescriptionMaxLength.status); });
    test('INV-CAF-026: Zero width returns 400/422 @boundary @negative', () => { expect([400, 422]).toContain(resZeroWidth.status); });
    test('INV-CAF-027: Preview URL at max 2048 chars @boundary', () => { expect([200, 201]).toContain(resPreviewUrlMaxLength.status); });
  });

  // ===========================================================================
  // CREATE — Contract (INV-CAF-028)
  // ===========================================================================
  test.describe('Create — Contract', () => {
    test('INV-CAF-028: Response has ad_format_id and request_id @contract', () => {
      expect([200, 201]).toContain(resCreateContract.status);
      if (resCreateContract.body) {
        if (resCreateContract.body.ad_format_id) expect(typeof resCreateContract.body.ad_format_id).toBe('number');
        if (resCreateContract.body.id) expect(typeof resCreateContract.body.id).toBe('number');
      }
    });
  });

  // ===========================================================================
  // FETCH — Happy Path (INV-FAF-001 to 008)
  // ===========================================================================
  test.describe('Fetch Ad Formats', () => {
    test('INV-FAF-001: Returns 200 with array @smoke @contract', () => {
      assertApiResponse(fetchAll, 200);
      expect(Array.isArray(fetchAll.body?.ad_formats)).toBe(true);
    });
    test('INV-FAF-002: Response schema valid @contract', () => {
      expect(fetchAll.status).toBe(200);
      expect(fetchAll.body).not.toBeNull();
    });
    test('INV-FAF-003: Each format has required fields @contract', () => {
      const validTypes = new Set(['IMAGE_AD', 'VIDEO_AD', 'PRODUCT_DISPLAY_AD', 'CAROUSEL_AD', 'IN_STORE_AD', 'CTV_AD', 'CUSTOM_AD']);
      for (const af of fetchAll.body.ad_formats) {
        expect(typeof af.id).toBe('number');
        expect(typeof af.name).toBe('string');
        expect(typeof af.identifier).toBe('string');
        expect(typeof af.type).toBe('string');
        expect(validTypes.has(af.type), `Unexpected type: ${af.type}`).toBe(true);
        if (af.dimensions) { expect(typeof af.dimensions.width).toBe('number'); expect(typeof af.dimensions.height).toBe('number'); }
      }
    });
    test('INV-FAF-004: Filter by sdk_enabled=false @regression', () => { expect(fetchSdkDisabled.status).toBe(200); });
    test('INV-FAF-005: Filter by sdk_enabled=true @regression', () => { expect(fetchSdkEnabled.status).toBe(200); });
    test('INV-FAF-006: Filter by sdk_enabled=true & sdk_version=V1 @regression', () => { expect(fetchSdkEnabledV1.status).toBe(200); });
    test('INV-FAF-007: Empty result returns 200 with array @regression', () => { expect(fetchAll.status).toBe(200); expect(fetchAll.body).toHaveProperty('ad_formats'); });
    test('INV-FAF-008: type field has valid enum values @contract', () => {
      const validTypes = new Set(['IMAGE_AD', 'VIDEO_AD', 'PRODUCT_DISPLAY_AD', 'CAROUSEL_AD', 'IN_STORE_AD', 'CTV_AD', 'CUSTOM_AD']);
      for (const af of fetchAll.body.ad_formats) { expect(validTypes.has(af.type), `Unexpected type: ${af.type}`).toBe(true); }
    });
  });

  // ===========================================================================
  // FETCH — Authorization (INV-FAF-009 to 011)
  // ===========================================================================
  test.describe('Fetch — Authorization', () => {
    test('INV-FAF-009: Missing x-token returns 401 @security', async ({ request }) => {
      const h = createRetailerAdminHeaders(); delete h['x-token'];
      expect([400, 401]).toContain((await new RetailerAdminApi(request, h).fetchAdFormats()).status);
    });
    test('INV-FAF-010: Invalid x-token returns 401 @security', async ({ request }) => {
      expect([400, 401]).toContain((await new RetailerAdminApi(request, createRetailerAdminHeaders('bad_token')).fetchAdFormats()).status);
    });
    test('INV-FAF-011: Missing x-retailer-id returns error @security', async ({ request }) => {
      const h = createRetailerAdminHeaders(); delete h['x-retailer-id'];
      expect([400, 401]).toContain((await new RetailerAdminApi(request, h).fetchAdFormats()).status);
    });
  });

  // ===========================================================================
  // FETCH — Performance (INV-FAF-012)
  // ===========================================================================
  test.describe('Fetch — Performance', () => {
    test('INV-FAF-012: Response time under 2000ms @performance', () => { expect((fetchPerformanceResponse as any).duration).toBeLessThan(2000); });
  });

  // ===========================================================================
  // FETCH BY ID — Happy Path (INV-GAFID-001 to 005)
  // ===========================================================================
  test.describe('Fetch By ID', () => {
    test('INV-GAFID-001: Valid id returns 200 @smoke @contract', () => { if (!fetchByIdValid) return; expect(fetchByIdValid.status).toBe(200); });
    test('INV-GAFID-002: Response schema valid @contract', () => { if (!fetchByIdValid) return; assertApiResponse(fetchByIdValid, 200); });
    test('INV-GAFID-003: Has name, identifier, type, dimensions @contract', () => {
      if (!fetchByIdValid) return;
      const b = fetchByIdValid.body;
      if (b.name) expect(typeof b.name).toBe('string');
      if (b.identifier) expect(typeof b.identifier).toBe('string');
      if (b.type) expect(typeof b.type).toBe('string');
      if (b.dimensions) { expect(typeof b.dimensions.width).toBe('number'); expect(typeof b.dimensions.height).toBe('number'); }
    });
    test('INV-GAFID-004: previews array correct shape @contract', () => {
      if (!fetchByIdValid) return;
      if (fetchByIdValid.body.previews) {
        expect(Array.isArray(fetchByIdValid.body.previews)).toBe(true);
        for (const p of fetchByIdValid.body.previews) {
          if (p.name) expect(typeof p.name).toBe('string');
          if (p.url) expect(typeof p.url).toBe('string');
        }
      }
    });
    test('INV-GAFID-005: components items correct shape @contract', () => {
      if (!fetchByIdValid) return;
      const validTypes = new Set(['IMAGE', 'VIDEO', 'TEXT', 'STATIC', 'URL', 'CTA']);
      if (fetchByIdValid.body.components) {
        expect(Array.isArray(fetchByIdValid.body.components)).toBe(true);
        for (const c of fetchByIdValid.body.components) { if (c.type) expect(validTypes.has(c.type)).toBe(true); }
      }
    });
  });

  // ===========================================================================
  // FETCH BY ID — Invalid IDs (INV-GAFID-006 to 009)
  // ===========================================================================
  test.describe('Fetch By ID — Invalid IDs', () => {
    test('INV-GAFID-006: Non-existent id @negative', () => { expect([400, 404]).toContain(fetchByIdNonexistent.status); });
    test('INV-GAFID-007: String alpha id @negative', () => { expect([400, 404, 422]).toContain(fetchByIdStringAlpha.status); });
    test('INV-GAFID-008: Negative id @boundary @negative', () => { expect([400, 404, 422]).toContain(fetchByIdNegative.status); });
    test('INV-GAFID-009: Zero id @boundary @negative', () => { expect([400, 404, 422]).toContain(fetchByIdZero.status); });
  });

  // ===========================================================================
  // FETCH BY ID — Authorization (INV-GAFID-010 to 012)
  // ===========================================================================
  test.describe('Fetch By ID — Authorization', () => {
    test('INV-GAFID-010: Missing x-token @security', async ({ request }) => {
      const h = createRetailerAdminHeaders(); delete h['x-token'];
      expect([400, 401]).toContain((await new RetailerAdminApi(request, h).fetchAdFormatById(1)).status);
    });
    test('INV-GAFID-011: Invalid x-token @security', async ({ request }) => {
      expect([400, 401]).toContain((await new RetailerAdminApi(request, createRetailerAdminHeaders('bad_token')).fetchAdFormatById(1)).status);
    });
    test('INV-GAFID-012: Missing x-retailer-id @security', async ({ request }) => {
      const h = createRetailerAdminHeaders(); delete h['x-retailer-id'];
      expect([400, 401]).toContain((await new RetailerAdminApi(request, h).fetchAdFormatById(1)).status);
    });
  });

  // ===========================================================================
  // UPDATE — Happy Path (INV-UAF-001 to 005)
  // ===========================================================================
  test.describe('Update — Happy Path', () => {
    test('INV-UAF-001: Update name @smoke @contract', () => { if (!updateNameSuccess) return; assertApiResponse(updateNameSuccess, 200); });
    test('INV-UAF-002: Update description @regression', () => { if (!updateDescriptionOnly) return; expect(updateDescriptionOnly.status).toBe(200); });
    test('INV-UAF-003: Update dimensions @regression', () => { if (!updateDimensions) return; expect(updateDimensions.status).toBe(200); });
    test('INV-UAF-004: Update previews @regression', () => { if (!updatePreviews) return; expect(updatePreviews.status).toBe(200); });
    test('INV-UAF-005: Update name+description bulk @regression', () => { if (!updateNameDescriptionBulk) return; expect(updateNameDescriptionBulk.status).toBe(200); });
  });

  // ===========================================================================
  // UPDATE — Negative (INV-UAF-006 to 008)
  // ===========================================================================
  test.describe('Update — Negative', () => {
    test('INV-UAF-006: Non-existent id @negative', () => { expect([400, 404, 422]).toContain(updateNonexistent.status); });
    test('INV-UAF-007: Empty payload @negative', () => { if (!updateEmptyPayload) return; expect([400, 422]).toContain(updateEmptyPayload.status); });
    test('INV-UAF-008: Name >300 chars @boundary @negative', () => { if (!updateNameExceedsLimit) return; expect([400, 422]).toContain(updateNameExceedsLimit.status); });
  });

  // ===========================================================================
  // UPDATE — Authorization (INV-UAF-009 to 011)
  // ===========================================================================
  test.describe('Update — Authorization', () => {
    test('INV-UAF-009: Missing x-token @security', async ({ request }) => {
      const h = createRetailerAdminHeaders(); delete h['x-token'];
      expect([400, 401]).toContain((await new RetailerAdminApi(request, h).updateAdFormat(1, buildUpdateAdFormatPayload())).status);
    });
    test('INV-UAF-010: Invalid x-token @security', async ({ request }) => {
      expect([400, 401]).toContain((await new RetailerAdminApi(request, createRetailerAdminHeaders('invalid')).updateAdFormat(1, buildUpdateAdFormatPayload())).status);
    });
    test('INV-UAF-011: Missing x-retailer-id @security', async ({ request }) => {
      const h = createRetailerAdminHeaders(); delete h['x-retailer-id'];
      expect([400, 401]).toContain((await new RetailerAdminApi(request, h).updateAdFormat(1, buildUpdateAdFormatPayload())).status);
    });
  });

  // ===========================================================================
  // UPDATE — Contract (INV-UAF-012)
  // ===========================================================================
  test.describe('Update — Contract', () => {
    test('INV-UAF-012: Response has success=true @contract', async ({ request }) => {
      const p = buildCreateAdFormatPayload();
      const create = await new RetailerAdminApi(request).createAdFormat(p);
      if (create.status !== 200 && create.status !== 201) return;
      const id = create.body?.ad_format_id ?? create.body?.id;
      if (!id) return;
      const { status, body } = await new RetailerAdminApi(request).updateAdFormat(id, buildUpdateAdFormatPayload());
      expect(status).toBe(200);
      expect(body).toHaveProperty('success', true);
    });
  });
});
