import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import { buildSdaUrl } from '@/factories/AdServerFactory';
import { AdServerApi } from '@/api/ad-server/AdServerApi';

const PCNT = 10;
const TEST_SKU_ID = process.env['AD_SERVER_TEST_SKU_ID'] ?? '';

let basic: any;
let pcnt5: any;
let priceFilter: any;
let excludeSku: any;
let missingClientBody: any;
let missingToken: any;

test.beforeAll(async ({ request }) => {
  test.skip(!process.env['AD_SERVER_URL'], 'AD_SERVER_URL not configured');
  const api = new AdServerApi(request);

  basic = await testCache.call('sda:product:basic', () =>
    api.getSda(buildSdaUrl({ pageType: 'PRODUCT', pcnt: PCNT })),
  );

  pcnt5 = await testCache.call('sda:product:pcnt5', () =>
    api.getSda(buildSdaUrl({ pageType: 'PRODUCT', pcnt: 5 })),
  );

  priceFilter = await testCache.call('sda:product:price', () =>
    api.getSda(buildSdaUrl({ pageType: 'PRODUCT', pcnt: PCNT, minPrice: 100, maxPrice: 5000 })),
  );

  if (TEST_SKU_ID) {
    excludeSku = await testCache.call('sda:product:exclude-sku', () =>
      api.getSda(buildSdaUrl({ pageType: 'PRODUCT', pcnt: PCNT, skuIds: [TEST_SKU_ID] })),
    );
  }

  const missingRes = await testCache.call('sda:product:no-client', () =>
    api.getSda(buildSdaUrl({ pageType: 'PRODUCT', pcnt: PCNT, clientId: '' })),
  );
  missingClientBody = missingRes.body;

  missingToken = await testCache.call('sda:product:no-token', () =>
    new AdServerApi(request).getSda(buildSdaUrl({ pageType: 'PRODUCT', pcnt: PCNT })),
  );
});

test.afterAll(() => { testCache.clear(); });

test.describe('Happy Path @ad-server @regression', () => {
  test('returns 200 with products array for PRODUCT page type', { tag: ['@smoke', '@contract'] }, () => {
    assertApiResponse(basic, 200, 'adServerResponse');
    expect(basic.body).toHaveProperty('products');
    expect(Array.isArray(basic.body.products)).toBe(true);
  });

  test('products count does not exceed pcnt limit', { tag: ['@regression', '@contract'] }, () => {
    expect(pcnt5.body.products.length).toBeLessThanOrEqual(5);
  });

  test('salePrice is less than or equal to mrp for every product', { tag: ['@regression'] }, () => {
    for (const p of basic.body.products as any[]) {
      expect(p.salePrice).toBeLessThanOrEqual(p.mrp);
    }
  });

  test('imageUrl is a valid URL for every product that has one', { tag: ['@regression'] }, () => {
    for (const p of basic.body.products as any[]) {
      if (p.imageUrl) expect(p.imageUrl).toMatch(/^https?:\/\/.+/);
    }
  });

  test('excluded SKU IDs do not appear in response products', { tag: ['@regression'] }, () => {
    test.skip(!TEST_SKU_ID, 'AD_SERVER_TEST_SKU_ID not set');
    const ids = (excludeSku.body.products as any[]).map((p: any) => p.skuId);
    expect(ids).not.toContain(TEST_SKU_ID);
  });

  test('price range filter returns products within min/max salePrice', { tag: ['@regression'] }, () => {
    for (const p of priceFilter.body.products as any[]) {
      expect(p.salePrice).toBeGreaterThanOrEqual(100);
      expect(p.salePrice).toBeLessThanOrEqual(5000);
    }
  });
});

test.describe('Contract @ad-server', () => {
  test('each product has all required fields with correct types', { tag: ['@contract'] }, () => {
    for (const [i, p] of (basic.body.products as any[]).entries()) {
      expect(typeof p.score,     `products[${i}].score`).toBe('number');
      expect(typeof p.name,      `products[${i}].name`).toBe('string');
      expect(typeof p.mrp,       `products[${i}].mrp`).toBe('number');
      expect(typeof p.salePrice, `products[${i}].salePrice`).toBe('number');
      expect(typeof p.sellerId,  `products[${i}].sellerId`).toBe('string');
      expect(typeof p.skuId,     `products[${i}].skuId`).toBe('string');
      expect(typeof p.rank,      `products[${i}].rank`).toBe('number');
      expect(typeof p.uclid,     `products[${i}].uclid`).toBe('string');
    }
  });
});

test.describe('Negative @ad-server @regression', () => {
  test('missing client_id returns empty products or error', () => {
    const isEmpty  = Array.isArray(missingClientBody.products) && missingClientBody.products.length === 0;
    const hasError = !!missingClientBody.error;
    expect(isEmpty || hasError).toBe(true);
  });
});

test.describe('Authorization @ad-server @regression @security', () => {
  test('missing x-token returns non-200 or empty products', { tag: ['@security'] }, () => {
    const isUnauthorized = [401, 403].includes(missingToken.status);
    const isEmpty        = Array.isArray(missingToken.body?.products) && missingToken.body.products.length === 0;
    expect(isUnauthorized || isEmpty).toBe(true);
  });
});
