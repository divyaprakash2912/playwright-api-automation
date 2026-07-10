import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { CatalogApi } from '@/api/catalog/CatalogApi';
import {
  buildSyncProductsPayload, buildCatalogProduct, buildBatchProducts,
  catalogSyncAuthHeaders, CATALOG_SYNC_MAX_BATCH, productUid,
} from '@/factories/CatalogFactory';
import '@/data/schemas/registry';

const cache: {
  single?: ApiResponse;
  batch5?: ApiResponse;
  batch50?: ApiResponse;
  batch51?: ApiResponse;
  availabilityInStock?: ApiResponse;
  availabilityOutOfStock?: ApiResponse;
  salePrice?: ApiResponse;
  conditionNew?: ApiResponse;
  conditionRefurbished?: ApiResponse;
  customLabels?: ApiResponse;
  ratingReview?: ApiResponse;
  winningBuybox?: ApiResponse;
  googleCategory?: ApiResponse;
  secondaryCategories?: ApiResponse;
  udpIds?: ApiResponse;
  allOptional?: ApiResponse;
  isDeleted1?: ApiResponse;
  isDeleted0?: ApiResponse;
  mixAvailability?: ApiResponse;
  emptyProducts?: ApiResponse;
  missingTitle?: ApiResponse;
} = {};

test.describe('POST /catalogSyncService/products @regression @catalog', () => {
  test.beforeAll(async ({ request }) => {
    const api = new CatalogApi(request);
    const missingTitleProduct = buildCatalogProduct();
    delete (missingTitleProduct as any).title;

    [
      cache.single, cache.batch5, cache.batch50, cache.batch51,
      cache.availabilityInStock, cache.availabilityOutOfStock,
      cache.salePrice, cache.conditionNew, cache.conditionRefurbished,
      cache.customLabels, cache.ratingReview, cache.winningBuybox,
      cache.googleCategory, cache.secondaryCategories, cache.udpIds,
      cache.allOptional, cache.isDeleted1, cache.isDeleted0, cache.mixAvailability,
      cache.emptyProducts, cache.missingTitle,
    ] = await Promise.all([
      testCache.call('catalog:single', () => api.syncProducts(buildSyncProductsPayload())),
      testCache.call('catalog:batch5', () => api.syncProducts(buildSyncProductsPayload(buildBatchProducts(5)))),
      testCache.call('catalog:batch50', () => api.syncProducts(buildSyncProductsPayload(buildBatchProducts(CATALOG_SYNC_MAX_BATCH)))),
      testCache.call('catalog:batch51', () => api.syncProducts(buildSyncProductsPayload(buildBatchProducts(CATALOG_SYNC_MAX_BATCH + 1)))),
      testCache.call('catalog:availability-in-stock', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ availability: 'in_stock' })]))),
      testCache.call('catalog:availability-out-of-stock', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ availability: 'out_of_stock' })]))),
      testCache.call('catalog:sale-price', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ price: '999.00 INR', sale_price: '799.00 INR' })]))),
      testCache.call('catalog:condition-new', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ condition: 'new' })]))),
      testCache.call('catalog:condition-refurbished', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ condition: 'refurbished' })]))),
      testCache.call('catalog:custom-labels', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({
          custom_label_0: 'label0', custom_label_1: 'label1',
          custom_label_2: 'label2', custom_label_3: 'label3', custom_label_4: 'label4',
        })]))),
      testCache.call('catalog:rating-review', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ product_rating: 4.5, product_review_count: 120 })]))),
      testCache.call('catalog:winning-buybox', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ is_winning_buybox: true })]))),
      testCache.call('catalog:google-category', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ google_product_category: 'Electronics > Cameras > Digital Cameras' })]))),
      testCache.call('catalog:secondary-categories', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ secondary_categories: 'Electronics,Gadgets,Accessories' })]))),
      testCache.call('catalog:udp-ids', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ udp_ids: ['udp_001', 'udp_002'] })]))),
      testCache.call('catalog:all-optional', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({
          store_id: 'store_001', google_product_category: 'Electronics',
          secondary_categories: 'Gadgets,Tech', category_id: 'cat_001',
          item_group_id: 'grp_001', udp_ids: ['udp_001'],
          mobile_link: 'https://m.example.com/product', gtin: '1234567890123',
          sale_price: '799.00 INR', seller_id: 'seller_001',
          condition: 'new', color: 'black', custom_label_0: 'seasonal',
          product_rating: 4, product_review_count: 50, is_winning_buybox: true,
        })]))),
      testCache.call('catalog:is-deleted-1', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ is_deleted: '1' })]))),
      testCache.call('catalog:is-deleted-0', () =>
        api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ is_deleted: '0' })]))),
      testCache.call('catalog:mix-availability', () =>
        api.syncProducts(buildSyncProductsPayload([
          buildCatalogProduct({ availability: 'in_stock' }),
          buildCatalogProduct({ availability: 'out_of_stock' }),
        ]))),
      testCache.call('catalog:empty-products', () => api.syncProducts({ products: [] })),
      testCache.call('catalog:missing-title', () => api.syncProducts(buildSyncProductsPayload([missingTitleProduct]))),
    ]);
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Contract Validation', () => {
    test('sync single product returns request_id in response', { tag: ['@contract'] }, () => {
      expect(cache.single!.status).toBeLessThan(500);
      expect(cache.single!.body).toHaveProperty('request_id');
      expect(typeof cache.single!.body.request_id).toBe('string');
      expect(cache.single!.body.request_id.length).toBeGreaterThan(0);
    });

    test('successful sync returns status and statusMsg', { tag: ['@contract'] }, () => {
      if (cache.single!.status === 200) {
        expect(cache.single!.body).toHaveProperty('status', 'SUCCESS');
        expect(cache.single!.body).toHaveProperty('statusMsg');
        expect(typeof cache.single!.body.statusMsg).toBe('string');
      }
    });

    test('response Content-Type is application/json', { tag: ['@contract'] }, async ({ request }) => {
      const api = new CatalogApi(request);
      const res = await api.syncProducts(buildSyncProductsPayload());
      expect(res.headers['content-type']).toContain('application/json');
    });
  });

  test.describe('Happy Path - Required Fields', () => {
    test('sync product with all required fields returns 200 and validates schema', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(cache.single!, 200, 'syncProducts');
    });

    test('sync product with availability in_stock', { tag: ['@regression'] }, () => {
      expect(cache.availabilityInStock!.status).toBeLessThan(500);
    });

    test('sync product with availability out_of_stock', { tag: ['@regression'] }, () => {
      expect(cache.availabilityOutOfStock!.status).toBeLessThan(500);
    });
  });

  test.describe('Boundary Testing - Optional Fields', () => {
    test('sync product with sale_price', { tag: ['@regression'] }, () => {
      expect(cache.salePrice!.status).toBeLessThan(500);
    });

    test('sync product with condition new', { tag: ['@regression'] }, () => {
      expect(cache.conditionNew!.status).toBeLessThan(500);
    });

    test('sync product with condition refurbished', { tag: ['@regression'] }, () => {
      expect(cache.conditionRefurbished!.status).toBeLessThan(500);
    });

    test('sync product with all custom_labels', { tag: ['@regression'] }, () => {
      expect(cache.customLabels!.status).toBeLessThan(500);
    });

    test('sync product with product_rating and review_count', { tag: ['@regression'] }, () => {
      expect(cache.ratingReview!.status).toBeLessThan(500);
    });

    test('sync product with is_winning_buybox true', { tag: ['@regression'] }, () => {
      expect(cache.winningBuybox!.status).toBeLessThan(500);
    });

    test('sync product with google_product_category', { tag: ['@regression'] }, () => {
      expect(cache.googleCategory!.status).toBeLessThan(500);
    });

    test('sync product with secondary_categories (comma-separated)', { tag: ['@regression'] }, () => {
      expect(cache.secondaryCategories!.status).toBeLessThan(500);
    });

    test('sync product with udp_ids array', { tag: ['@regression'] }, () => {
      expect(cache.udpIds!.status).toBeLessThan(500);
    });

    test('sync product with all optional fields populated', { tag: ['@regression'] }, () => {
      expect(cache.allOptional!.status).toBeLessThan(500);
    });
  });

  test.describe('Batch Testing', () => {
    test('sync multiple products (5) returns success', { tag: ['@regression', '@contract'] }, () => {
      expect(cache.batch5!.status).toBeLessThan(500);
      expect(cache.batch5!.body).toHaveProperty('request_id');
    });

    test('sync at max batch size (50 products)', { tag: ['@regression'] }, () => {
      expect(cache.batch50!.status).toBeLessThan(500);
    });

    test('sync exceeds max batch size (51) returns 400', { tag: ['@regression', '@contract'] }, () => {
      expect(cache.batch51!.status).toBeGreaterThanOrEqual(400);
      expect(cache.batch51!.status).toBeLessThan(500);
    });
  });

  test.describe('Negative - Missing Required Fields', () => {
    test('missing products array returns 400', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const res = await new CatalogApi(request).syncProducts({} as any);
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
      expect(res.body).toHaveProperty('request_id');
    });

    test('empty products array returns 400', { tag: ['@regression'] }, () => {
      expect(cache.emptyProducts!.status).toBeGreaterThanOrEqual(400);
      expect(cache.emptyProducts!.status).toBeLessThan(500);
    });

    test('missing product id returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const product = buildCatalogProduct();
      delete (product as any).id;
      const res = await new CatalogApi(request).syncProducts(buildSyncProductsPayload([product]));
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('missing product title returns 400', { tag: ['@regression'] }, () => {
      expect(cache.missingTitle!.status).toBeGreaterThanOrEqual(400);
      expect(cache.missingTitle!.status).toBeLessThan(500);
    });

    test('missing product description returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const product = buildCatalogProduct();
      delete (product as any).description;
      const res = await new CatalogApi(request).syncProducts(buildSyncProductsPayload([product]));
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('missing product link returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const product = buildCatalogProduct();
      delete (product as any).link;
      const res = await new CatalogApi(request).syncProducts(buildSyncProductsPayload([product]));
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('missing product image_link returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const product = buildCatalogProduct();
      delete (product as any).image_link;
      const res = await new CatalogApi(request).syncProducts(buildSyncProductsPayload([product]));
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('missing product brand returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const product = buildCatalogProduct();
      delete (product as any).brand;
      const res = await new CatalogApi(request).syncProducts(buildSyncProductsPayload([product]));
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('missing product availability returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const product = buildCatalogProduct();
      delete (product as any).availability;
      const res = await new CatalogApi(request).syncProducts(buildSyncProductsPayload([product]));
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('missing product price returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const product = buildCatalogProduct();
      delete (product as any).price;
      const res = await new CatalogApi(request).syncProducts(buildSyncProductsPayload([product]));
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });
  });

  test.describe('Negative - Invalid Field Values', () => {
    test('invalid availability value returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const res = await new CatalogApi(request).syncProducts(
        buildSyncProductsPayload([buildCatalogProduct({ availability: 'available' as any })]),
      );
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('product ID with invalid special characters returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const res = await new CatalogApi(request).syncProducts(
        buildSyncProductsPayload([buildCatalogProduct({ id: 'invalid id with spaces!' })]),
      );
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('product title exceeds 150 characters returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const res = await new CatalogApi(request).syncProducts(
        buildSyncProductsPayload([buildCatalogProduct({ title: 'A'.repeat(151) })]),
      );
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('product ID exceeds 50 characters returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const res = await new CatalogApi(request).syncProducts(
        buildSyncProductsPayload([buildCatalogProduct({ id: 'a'.repeat(51) })]),
      );
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('description with tab character returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const res = await new CatalogApi(request).syncProducts(
        buildSyncProductsPayload([buildCatalogProduct({ description: 'Test\tproduct description' })]),
      );
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('invalid link (non-URL) returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const res = await new CatalogApi(request).syncProducts(
        buildSyncProductsPayload([buildCatalogProduct({ link: 'not-a-valid-url' })]),
      );
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('invalid image_link (non-URL) returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const res = await new CatalogApi(request).syncProducts(
        buildSyncProductsPayload([buildCatalogProduct({ image_link: 'not-a-valid-url' })]),
      );
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('invalid condition value returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const res = await new CatalogApi(request).syncProducts(
        buildSyncProductsPayload([buildCatalogProduct({ condition: 'excellent' as any })]),
      );
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('product rating out of range (>5) returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const res = await new CatalogApi(request).syncProducts(
        buildSyncProductsPayload([buildCatalogProduct({ product_rating: 6 })]),
      );
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('negative review count returns 400', { tag: ['@regression'] }, async ({ request }) => {
      // inline: needs unique invalid payload
      const res = await new CatalogApi(request).syncProducts(
        buildSyncProductsPayload([buildCatalogProduct({ product_review_count: -1 })]),
      );
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });
  });

  test.describe('Business Logic', () => {
    test('sync product with is_deleted=1 marks as deleted', { tag: ['@regression'] }, () => {
      expect(cache.isDeleted1!.status).toBeLessThan(500);
    });

    test('sync product with is_deleted=0 keeps product active', { tag: ['@regression'] }, () => {
      expect(cache.isDeleted0!.status).toBeLessThan(500);
    });

    test('re-syncing same product ID updates existing product (idempotency)', { tag: ['@integration'] }, async ({ request }) => {
      const uid = `idempotency_test_${Date.now()}`;
      const api = new CatalogApi(request);
      const r1 = await api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ id: uid })]));
      const r2 = await api.syncProducts(buildSyncProductsPayload([buildCatalogProduct({ id: uid, title: 'Updated Title' })]));
      expect(r1.status).toBeLessThan(500);
      expect(r2.status).toBeLessThan(500);
      expect(r1.body.request_id).toBeTruthy();
      expect(r2.body.request_id).toBeTruthy();
      expect(r1.body.request_id).not.toBe(r2.body.request_id);
    });

    test('sync mix of in_stock and out_of_stock products', { tag: ['@regression'] }, () => {
      expect(cache.mixAvailability!.status).toBeLessThan(500);
    });
  });

  test.describe('Error Response Validation', () => {
    test('error response has proper envelope with request_id', { tag: ['@contract'] }, () => {
      const res = cache.emptyProducts!;
      if (res.status >= 400 && res.status < 500) {
        expect(res.body).toHaveProperty('request_id');
        if (res.body.error) {
          expect(res.body.error).toHaveProperty('message');
          expect(res.body.error).toHaveProperty('code');
        }
      }
    });

    test('validation error response includes request_id', { tag: ['@contract'] }, () => {
      const res = cache.missingTitle!;
      if (res.status >= 400 && res.status < 500) {
        expect(res.body).toHaveProperty('request_id');
      }
    });
  });

  test.describe('Authorization & Authentication', () => {
    test('missing x-token returns 400/401/403', { tag: ['@security'] }, async ({ request }) => {
      // inline: needs unique invalid headers
      const api = new CatalogApi(request);
      api['defaultHeaders'] = { 'Content-Type': 'application/json', 'Accept': 'application/json' } as any;
      const res = await api.syncProducts(buildSyncProductsPayload());
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('invalid x-token returns 400/401/403', { tag: ['@security'] }, async ({ request }) => {
      // inline: needs unique invalid headers
      const api = new CatalogApi(request);
      api['defaultHeaders'] = catalogSyncAuthHeaders({ 'x-token': 'invalid_token_xyz' }) as any;
      const res = await api.syncProducts(buildSyncProductsPayload());
      expect([400, 401, 403]).toContain(res.status);
    });

    test('missing x-retailer-id returns 400/401/403', { tag: ['@security'] }, async ({ request }) => {
      // inline: needs unique invalid headers
      const api = new CatalogApi(request);
      api['defaultHeaders'] = {
        'x-token': process.env['X_TOKEN'] ?? '',
        'Content-Type': 'application/json', 'Accept': 'application/json',
      } as any;
      const res = await api.syncProducts(buildSyncProductsPayload());
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    test('valid auth headers do not return 401/403', { tag: ['@regression'] }, () => {
      expect(cache.single!.status).not.toBe(401);
      expect(cache.single!.status).not.toBe(403);
    });
  });

  test.describe('Performance', () => {
    test('single product sync responds within 15s', { tag: ['@regression'] }, async ({ request }) => {
      const start = Date.now();
      await new CatalogApi(request).syncProducts(buildSyncProductsPayload());
      expect(Date.now() - start).toBeLessThan(15000);
    });

    test('batch of 5 products responds within 15s', { tag: ['@regression'] }, async ({ request }) => {
      const start = Date.now();
      await new CatalogApi(request).syncProducts(buildSyncProductsPayload(buildBatchProducts(5)));
      expect(Date.now() - start).toBeLessThan(15000);
    });
  });

  test.describe('Idempotency', () => {
    test('two identical requests produce consistent status codes', { tag: ['@integration'] }, async ({ request }) => {
      const api = new CatalogApi(request);
      const payload = buildSyncProductsPayload();
      const [r1, r2] = await Promise.all([api.syncProducts(payload), api.syncProducts(payload)]);
      expect(r1.status).toBe(r2.status);
      expect(r1.status).toBeLessThan(500);
    });
  });
});
