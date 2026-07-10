import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { CatalogApi } from '@/api/catalog/CatalogApi';
import {
  buildSyncProductsMultiLangPayload, catalogSyncAuthHeaders, productUid,
} from '@/factories/CatalogFactory';
import '@/data/schemas/registry';

test.describe('POST /catalogSyncService/products/multiLanguage @regression @catalog', () => {
  let contractBaseline: ApiResponse;
  let langHindi: ApiResponse;
  let langArabic: ApiResponse;
  let langEnglish: ApiResponse;
  let langFrench: ApiResponse;
  let langCategoryFields: ApiResponse;
  let langCustomLabels: ApiResponse;
  let negMissingLanguage: ApiResponse;
  let negMissingId: ApiResponse;
  let negEmptyArray: ApiResponse;
  let negInvalidLanguage: ApiResponse;
  let errorEmptyArray: ApiResponse;

  test.beforeAll(async ({ request }) => {
    const api = new CatalogApi(request);

    contractBaseline = await testCache.call('catalog:ml:baseline', () => api.syncProductsMultiLang(buildSyncProductsMultiLangPayload()));

    const langResults = await Promise.all([
      testCache.call('catalog:ml:hindi', () => api.syncProductsMultiLang(buildSyncProductsMultiLangPayload({
        id: productUid(), title: 'परीक्षण उत्पाद', description: 'यह एक परीक्षण उत्पाद विवरण है।', brand: 'TestBrand', language: 'hi',
      }))),
      testCache.call('catalog:ml:arabic', () => api.syncProductsMultiLang(buildSyncProductsMultiLangPayload({
        id: productUid(), title: 'منتج اختبار', description: 'وصف منتج الاختبار', brand: 'TestBrand', language: 'ar',
      }))),
      testCache.call('catalog:ml:english', () => api.syncProductsMultiLang(buildSyncProductsMultiLangPayload({
        id: productUid(), title: 'English Test Product', brand: 'TestBrand', language: 'en',
      }))),
      testCache.call('catalog:ml:french', () => api.syncProductsMultiLang(buildSyncProductsMultiLangPayload({
        id: productUid(), title: 'Produit de test', description: 'Description du produit de test', brand: 'TestBrand', language: 'fr',
      }))),
      testCache.call('catalog:ml:category', () => api.syncProductsMultiLang(buildSyncProductsMultiLangPayload({
        id: productUid(), title: 'परीक्षण', description: 'विवरण', brand: 'TestBrand', language: 'hi',
        category: 'इलेक्ट्रॉनिक्स', secondary_categories: 'गैजेट,तकनीक',
      }))),
      testCache.call('catalog:ml:labels', () => api.syncProductsMultiLang(buildSyncProductsMultiLangPayload({
        id: productUid(), title: 'परीक्षण', description: 'विवरण', brand: 'TestBrand', language: 'hi',
        custom_label_0: 'मौसमी', custom_label_1: 'छूट',
      }))),
    ]);
    langHindi = langResults[0];
    langArabic = langResults[1];
    langEnglish = langResults[2];
    langFrench = langResults[3];
    langCategoryFields = langResults[4];
    langCustomLabels = langResults[5];

    const negResults = await Promise.all([
      testCache.call('catalog:ml:neg:missing-lang', () => api.syncProductsMultiLang({
        products: [{ id: productUid(), title: 'Test', description: 'Test', brand: 'TestBrand' }],
      } as any)),
      testCache.call('catalog:ml:neg:missing-id', () => api.syncProductsMultiLang({
        products: [{ title: 'Test', description: 'Test', brand: 'TestBrand', language: 'hi' }],
      } as any)),
      testCache.call('catalog:ml:neg:empty', () => api.syncProductsMultiLang({ products: [] } as any)),
      testCache.call('catalog:ml:neg:invalid-lang', () => api.syncProductsMultiLang(buildSyncProductsMultiLangPayload({
        language: 'xx_INVALID',
      }))),
    ]);
    negMissingLanguage = negResults[0];
    negMissingId = negResults[1];
    negEmptyArray = negResults[2];
    negInvalidLanguage = negResults[3];

    errorEmptyArray = negEmptyArray;
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Contract Validation', () => {
    test('multi-language sync returns request_id', { tag: ['@contract'] }, () => {
      expect(contractBaseline.status).toBeLessThan(500);
      expect(contractBaseline.body).toHaveProperty('request_id');
      expect(typeof contractBaseline.body.request_id).toBe('string');
    });

    test('successful sync returns status SUCCESS', { tag: ['@contract'] }, () => {
      if (contractBaseline.status === 200) {
        expect(contractBaseline.body).toHaveProperty('status', 'SUCCESS');
        expect(contractBaseline.body).toHaveProperty('statusMsg');
      }
    });

    test('response Content-Type is application/json', { tag: ['@contract'] }, () => {
      expect(contractBaseline.headers['content-type']).toContain('application/json');
    });
  });

  test.describe('Happy Path - Language Variations', () => {
    test('sync product with Hindi (hi) language', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(langHindi, 200, 'syncProducts');
    });

    test('sync product with Arabic (ar) language', { tag: ['@regression'] }, () => {
      expect(langArabic.status).toBeLessThan(500);
    });

    test('sync product with English (en) language', { tag: ['@regression'] }, () => {
      expect(langEnglish.status).toBeLessThan(500);
    });

    test('sync product with French (fr) language', { tag: ['@regression'] }, () => {
      expect(langFrench.status).toBeLessThan(500);
    });

    test('sync product with optional category fields in local language', { tag: ['@regression'] }, () => {
      expect(langCategoryFields.status).toBeLessThan(500);
    });

    test('sync product with custom labels in local language', { tag: ['@regression'] }, () => {
      expect(langCustomLabels.status).toBeLessThan(500);
    });
  });

  test.describe('Negative - Validation', () => {
    test('missing language field returns 400', { tag: ['@regression'] }, () => {
      expect(negMissingLanguage.status).toBeGreaterThanOrEqual(400);
      expect(negMissingLanguage.status).toBeLessThan(500);
    });

    test('missing required id field returns 400', { tag: ['@regression'] }, () => {
      expect(negMissingId.status).toBeGreaterThanOrEqual(400);
      expect(negMissingId.status).toBeLessThan(500);
    });

    test('empty products array returns 400', { tag: ['@regression'] }, () => {
      expect(negEmptyArray.status).toBeGreaterThanOrEqual(400);
      expect(negEmptyArray.status).toBeLessThan(500);
    });

    test('invalid language code returns 400', { tag: ['@regression'] }, () => {
      expect(negInvalidLanguage.status).toBeGreaterThanOrEqual(400);
      expect(negInvalidLanguage.status).toBeLessThan(500);
    });
  });

  test.describe('Authorization & Authentication', () => {
    test('valid auth completes successfully', { tag: ['@regression'] }, () => {
      expect(contractBaseline.status).not.toBe(401);
      expect(contractBaseline.status).not.toBe(403);
    });

    test('invalid token returns 400/401/403', { tag: ['@security'] }, async ({ request }) => {
      // inline: needs unique invalid headers
      const api = new CatalogApi(request);
      api['defaultHeaders'] = catalogSyncAuthHeaders({ 'x-token': 'bad_token_xyz' }) as any;
      const res = await api.syncProductsMultiLang(buildSyncProductsMultiLangPayload());
      expect([400, 401, 403]).toContain(res.status);
    });

    test('missing x-retailer-id returns 400/401/403', { tag: ['@security'] }, async ({ request }) => {
      // inline: needs unique invalid headers
      const api = new CatalogApi(request);
      api['defaultHeaders'] = {
        'x-token': process.env['X_TOKEN'] ?? '',
        'Content-Type': 'application/json', 'Accept': 'application/json',
      } as any;
      const res = await api.syncProductsMultiLang(buildSyncProductsMultiLangPayload());
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });
  });

  test.describe('Performance', () => {
    test('multi-language sync responds within 15s', { tag: ['@regression'] }, async ({ request }) => {
      const start = Date.now();
      await new CatalogApi(request).syncProductsMultiLang(buildSyncProductsMultiLangPayload());
      expect(Date.now() - start).toBeLessThan(15000);
    });
  });

  test.describe('Error Response Validation', () => {
    test('error response always contains request_id', { tag: ['@contract'] }, () => {
      if (errorEmptyArray.status >= 400) {
        expect(errorEmptyArray.body).toHaveProperty('request_id');
      }
    });

    test('error code is a known error code', { tag: ['@contract'] }, () => {
      if (errorEmptyArray.status >= 400 && errorEmptyArray.body?.error) {
        const knownCodes = ['INVALID_INPUT_REQUEST', 'INVALID_PARAMETERS', 'INVALID_ACCESS', 'RATE_LIMIT_ERROR', 'INTERNAL_SERVER_ERROR'];
        expect(knownCodes).toContain(errorEmptyArray.body.error.code);
      }
    });
  });
});
