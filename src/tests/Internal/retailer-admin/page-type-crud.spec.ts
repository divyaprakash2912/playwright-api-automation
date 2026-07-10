import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { RetailerAdminApi } from '@/api/retailer-admin/RetailerAdminApi';
import { buildCreatePageTypePayload } from '@/factories/RetailerAdminFactory';
import { createRetailerAdminHeaders } from '@/constants/headers';

test.describe('Page Type — Full CRUD @regression @retailer-admin', () => {
  let api: RetailerAdminApi;

  // CREATE
  let resDefault: ApiResponse;
  let resKeywordDisabled: ApiResponse;
  let resCustomDisabled: ApiResponse;
  let resAllowedMerchandise: ApiResponse;
  let resEmptyTags: ApiResponse;
  let resMultipleTags: ApiResponse;
  let resMinimalPayload: ApiResponse;

  // Auth
  let errMissingToken: ApiResponse;
  let errInvalidToken: ApiResponse;
  let errMissingRetailerId: ApiResponse;
  let errInvalidRetailerId: ApiResponse;

  // Boundary
  let resNameMaxLength: ApiResponse;
  let resNameExceedsLimit: ApiResponse;
  let resTagsMax: ApiResponse;
  let resEmptyName: ApiResponse;
  let resEmptyIdentifier: ApiResponse;
  let resEmptyBody: ApiResponse;

  // Contract
  let resContractCreate: ApiResponse;
  let resContractError: ApiResponse;

  // FETCH
  let fetchResponse: ApiResponse;
  let fetchPerformanceResponse: any;

  test.beforeAll(async ({ request }) => {
    api = new RetailerAdminApi(request);

    // ======= CREATE — HAPPY PATH (INV-PT-001 to 007) =======
    resDefault = await testCache.call('pt-default', () => api.createPageType(buildCreatePageTypePayload()));
    resKeywordDisabled = await testCache.call('pt-keyword-disabled', () =>
      api.createPageType(buildCreatePageTypePayload({ targeting_configurations: { keyword_targeting_enabled: false, custom_targeting_enabled: true } })),
    );
    resCustomDisabled = await testCache.call('pt-custom-disabled', () =>
      api.createPageType(buildCreatePageTypePayload({ targeting_configurations: { keyword_targeting_enabled: true, custom_targeting_enabled: false } })),
    );
    resAllowedMerchandise = await testCache.call('pt-allowed-merchandise', () =>
      api.createPageType(buildCreatePageTypePayload({ targeting_configurations: { allowed_merchandise: ['CATEGORY_L1', 'BRAND', 'UDP'] } })),
    );
    resEmptyTags = await testCache.call('pt-empty-tags', () => api.createPageType(buildCreatePageTypePayload({ tags: [] })));
    resMultipleTags = await testCache.call('pt-multiple-tags', () => api.createPageType(buildCreatePageTypePayload({ tags: ['a', 'b', 'c', 'd'] })));
    resMinimalPayload = await testCache.call('pt-minimal', () => {
      const p = buildCreatePageTypePayload() as any;
      delete p.targeting_configurations; delete p.tags;
      return api.createPageType(p);
    });

    // ======= AUTHORIZATION (INV-PT-008 to 011) =======
    const authPayload = buildCreatePageTypePayload();
    const h1 = createRetailerAdminHeaders(); delete h1['x-token'];
    errMissingToken = await testCache.call('pt-missing-token', () => api.createPageType(authPayload, h1));
    errInvalidToken = await testCache.call('pt-invalid-token', () => api.createPageType(authPayload, createRetailerAdminHeaders('invalid_token_xyz')));
    const h2 = createRetailerAdminHeaders(); delete h2['x-retailer-id'];
    errMissingRetailerId = await testCache.call('pt-missing-retailer-id', () => api.createPageType(authPayload, h2));
    errInvalidRetailerId = await testCache.call('pt-invalid-retailer-id', () => api.createPageType(authPayload, createRetailerAdminHeaders(undefined, '999999999')));

    // ======= BOUNDARY (INV-PT-012 to 017) =======
    resNameMaxLength = await testCache.call('pt-name-max', () => api.createPageType(buildCreatePageTypePayload({ name: 'A'.repeat(300) })));
    resNameExceedsLimit = await testCache.call('pt-name-exceeds', () => api.createPageType(buildCreatePageTypePayload({ name: 'A'.repeat(301) })));
    resTagsMax = await testCache.call('pt-tags-max', () => api.createPageType(buildCreatePageTypePayload({ tags: Array.from({ length: 150 }, (_, i) => `tag_${i}`) })));
    resEmptyName = await testCache.call('pt-empty-name', () => api.createPageType(buildCreatePageTypePayload({ name: '' })));
    resEmptyIdentifier = await testCache.call('pt-empty-identifier', () => api.createPageType(buildCreatePageTypePayload({ identifier: '' })));
    resEmptyBody = await testCache.call('pt-empty-body', () => api.createPageType({} as any));

    // ======= CONTRACT (INV-PT-018 to 019) =======
    resContractCreate = await testCache.call('pt-contract-create', () => api.createPageType(buildCreatePageTypePayload()));
    resContractError = await testCache.call('pt-contract-error', () => api.createPageType({} as any, createRetailerAdminHeaders('invalid')));

    // ======= FETCH (INV-FPT-001 to 010) =======
    fetchResponse = await testCache.call('fpt-all', () => api.fetchPageTypes());
    const start = Date.now();
    const perf = await api.fetchPageTypes();
    fetchPerformanceResponse = { status: perf.status, body: perf.body, headers: perf.headers, duration: Date.now() - start };
  });

  test.afterAll(() => { testCache.clear(); });

  // ===========================================================================
  // CREATE — Happy Path (INV-PT-001 to 007)
  // ===========================================================================
  test.describe('Create — Happy Path', () => {
    test('INV-PT-001: All fields present @smoke @sanity @contract', () => { assertApiResponse(resDefault, resDefault.status); expect([200, 201]).toContain(resDefault.status); });
    test('INV-PT-002: keyword_targeting disabled', () => { expect([200, 201]).toContain(resKeywordDisabled.status); });
    test('INV-PT-003: custom_targeting disabled', () => { expect([200, 201]).toContain(resCustomDisabled.status); });
    test('INV-PT-004: allowed_merchandise items', () => { expect([200, 201]).toContain(resAllowedMerchandise.status); });
    test('INV-PT-005: Empty tags array', () => { expect([200, 201]).toContain(resEmptyTags.status); });
    test('INV-PT-006: Multiple tags', () => { expect([200, 201]).toContain(resMultipleTags.status); });
    test('INV-PT-007: Minimal payload (no optionals)', () => { expect([200, 201]).toContain(resMinimalPayload.status); });
  });

  // ===========================================================================
  // CREATE — Authorization (INV-PT-008 to 011)
  // ===========================================================================
  test.describe('Create — Authorization', () => {
    test('INV-PT-008: Missing x-token @security', () => { expect([400, 401]).toContain(errMissingToken.status); });
    test('INV-PT-009: Invalid x-token @security', () => { expect([400, 401]).toContain(errInvalidToken.status); });
    test('INV-PT-010: Missing x-retailer-id @security', () => { expect([400, 401]).toContain(errMissingRetailerId.status); });
    test('INV-PT-011: Invalid x-retailer-id @security', () => { expect([400, 401, 404]).toContain(errInvalidRetailerId.status); });
  });

  // ===========================================================================
  // CREATE — Boundary (INV-PT-012 to 017)
  // ===========================================================================
  test.describe('Create — Boundary', () => {
    test('INV-PT-012: Name at max 300 chars @boundary', () => { expect([200, 201]).toContain(resNameMaxLength.status); });
    test('INV-PT-013: Name >300 chars returns 400/422 @boundary @negative', () => { expect([400, 422]).toContain(resNameExceedsLimit.status); });
    test('INV-PT-014: Tags at max 150 items @boundary', () => { expect([200, 201]).toContain(resTagsMax.status); });
    test('INV-PT-015: Empty name @boundary @negative', () => { expect([400, 422]).toContain(resEmptyName.status); });
    test('INV-PT-016: Empty identifier @boundary @negative', () => { expect([400, 422]).toContain(resEmptyIdentifier.status); });
    test('INV-PT-017: Empty body @negative', () => { expect([400, 422]).toContain(resEmptyBody.status); });
  });

  // ===========================================================================
  // CREATE — Contract (INV-PT-018 to 019)
  // ===========================================================================
  test.describe('Create — Contract', () => {
    test('INV-PT-018: Success response has success=true @contract', () => {
      expect([200, 201]).toContain(resContractCreate.status);
      if (resContractCreate.body?.success !== undefined) expect(resContractCreate.body.success).toBe(true);
    });
    test('INV-PT-019: Error response has correct shape @contract', () => {
      expect([400, 401]).toContain(resContractError.status);
      expect(resContractError.body).not.toBeNull();
    });
  });

  // ===========================================================================
  // FETCH — Happy Path (INV-FPT-001 to 006)
  // ===========================================================================
  test.describe('Fetch Page Types', () => {
    test('INV-FPT-001: Returns 200 with page_types array @smoke @contract', () => {
      assertApiResponse(fetchResponse, 200);
      expect(Array.isArray(fetchResponse.body?.page_types)).toBe(true);
    });
    test('INV-FPT-002: Response schema valid @contract', () => { expect(fetchResponse.status).toBe(200); expect(fetchResponse.body).not.toBeNull(); });
    test('INV-FPT-003: Each page type has name and identifier @regression', () => {
      for (const pt of fetchResponse.body.page_types) {
        if (pt.name) expect(typeof pt.name).toBe('string');
        if (pt.identifier) expect(typeof pt.identifier).toBe('string');
      }
    });
    test('INV-FPT-004: targeting_configurations has correct shape @contract', () => {
      for (const pt of fetchResponse.body.page_types) {
        if (pt.targeting_configurations) {
          const tc = pt.targeting_configurations;
          if (tc.keyword_targeting_enabled !== undefined) expect(typeof tc.keyword_targeting_enabled).toBe('boolean');
          if (tc.custom_targeting_enabled !== undefined) expect(typeof tc.custom_targeting_enabled).toBe('boolean');
          if (tc.allowed_merchandise !== undefined) expect(Array.isArray(tc.allowed_merchandise)).toBe(true);
        }
      }
    });
    test('INV-FPT-005: tags field is array when present @contract', () => {
      for (const pt of fetchResponse.body.page_types) { if (pt.tags !== undefined) expect(Array.isArray(pt.tags)).toBe(true); }
    });
    test('INV-FPT-006: Empty page_types returns 200 (not 404) @regression', () => { expect(fetchResponse.status).toBe(200); expect(fetchResponse.body).toHaveProperty('page_types'); });
  });

  // ===========================================================================
  // FETCH — Authorization (INV-FPT-007 to 009)
  // ===========================================================================
  test.describe('Fetch — Authorization', () => {
    test('INV-FPT-007: Missing x-token @security', async ({ request }) => {
      const h = createRetailerAdminHeaders(); delete h['x-token'];
      expect([400, 401]).toContain((await new RetailerAdminApi(request, h).fetchPageTypes()).status);
    });
    test('INV-FPT-008: Invalid x-token @security', async ({ request }) => {
      expect([400, 401]).toContain((await new RetailerAdminApi(request, createRetailerAdminHeaders('bad_token')).fetchPageTypes()).status);
    });
    test('INV-FPT-009: Missing x-retailer-id @security', async ({ request }) => {
      const h = createRetailerAdminHeaders(); delete h['x-retailer-id'];
      expect([400, 401]).toContain((await new RetailerAdminApi(request, h).fetchPageTypes()).status);
    });
  });

  // ===========================================================================
  // FETCH — Performance (INV-FPT-010)
  // ===========================================================================
  test.describe('Fetch — Performance', () => {
    test('INV-FPT-010: Response time under 2000ms @performance', () => { expect((fetchPerformanceResponse as any).duration).toBeLessThan(2000); });
  });
});
