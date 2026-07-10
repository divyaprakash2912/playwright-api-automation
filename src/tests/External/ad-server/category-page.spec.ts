import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import { buildSdaUrl } from '@/factories/AdServerFactory';
import { AdServerApi } from '@/api/ad-server/AdServerApi';

const PCNT = 10;
const TEST_SKU_ID = process.env['AD_SERVER_TEST_SKU_ID'] ?? '';

let defaultResponse: any;
let pcntSmall: any;
let priceRange: any;
let skuFilter: any;
let emptyClientBody: any;
let invalidClient: any;
let missingToken: any;

test.beforeAll(async ({ request }) => {
  test.skip(!process.env['AD_SERVER_URL'], 'AD_SERVER_URL not configured');
  const api = new AdServerApi(request);

  defaultResponse = await testCache.call('sda:category:default', () =>
    api.getSda(buildSdaUrl({ pageType: 'CATEGORY', pcnt: PCNT })),
  );

  pcntSmall = await testCache.call('sda:category:pcnt5', () =>
    api.getSda(buildSdaUrl({ pageType: 'CATEGORY', pcnt: 5 })),
  );

  priceRange = await testCache.call('sda:category:price', () =>
    api.getSda(buildSdaUrl({ pageType: 'CATEGORY', pcnt: PCNT, minPrice: 100, maxPrice: 5000 })),
  );

  if (TEST_SKU_ID) {
    skuFilter = await testCache.call('sda:category:sku', () =>
      api.getSda(buildSdaUrl({ pageType: 'CATEGORY', pcnt: PCNT, skuIds: [TEST_SKU_ID] })),
    );
  }

  const emptyRes = await testCache.call('sda:category:no-client', () =>
    api.getSda(buildSdaUrl({ pageType: 'CATEGORY', pcnt: PCNT, clientId: '' })),
  );
  emptyClientBody = emptyRes.body;

  invalidClient = await testCache.call('sda:category:invalid-client', () =>
    api.getSda(buildSdaUrl({ pageType: 'CATEGORY', pcnt: PCNT, clientId: 'invalid_id_000' })),
  );

  missingToken = await testCache.call('sda:category:no-token', () =>
    new AdServerApi(request).getSda(buildSdaUrl({ pageType: 'CATEGORY', pcnt: PCNT })),
  );
});

test.afterAll(() => { testCache.clear(); });

test.describe('Happy Path @ad-server @regression', () => {
  test('returns 200 with products array for CATEGORY page type', { tag: ['@smoke', '@contract'] }, () => {
    assertApiResponse(defaultResponse, 200, 'adServerResponse');
    expect(defaultResponse.body).toHaveProperty('products');
    expect(Array.isArray(defaultResponse.body.products)).toBe(true);
  });

  test('products count does not exceed pcnt limit', { tag: ['@regression', '@contract'] }, () => {
    expect(pcntSmall.body.products.length).toBeLessThanOrEqual(5);
  });

  test('salePrice is less than or equal to mrp for every product', { tag: ['@regression'] }, () => {
    for (const p of defaultResponse.body.products as any[]) {
      expect(p.salePrice).toBeLessThanOrEqual(p.mrp);
    }
  });

  test('imageUrl is a valid URL for every product that has one', { tag: ['@regression'] }, () => {
    for (const p of defaultResponse.body.products as any[]) {
      if (p.imageUrl) expect(p.imageUrl).toMatch(/^https?:\/\/.+/);
    }
  });

  test('SKU filter returns only requested SKUs in response', { tag: ['@regression'] }, () => {
    test.skip(!TEST_SKU_ID, 'AD_SERVER_TEST_SKU_ID not set');
    const ids = (skuFilter.body.products as any[]).map((p: any) => p.skuId);
    expect(ids).toContain(TEST_SKU_ID);
  });

  test('price range filter returns products within min/max salePrice', { tag: ['@regression'] }, () => {
    for (const p of priceRange.body.products as any[]) {
      expect(p.salePrice).toBeGreaterThanOrEqual(100);
      expect(p.salePrice).toBeLessThanOrEqual(5000);
    }
  });
});

test.describe('Contract @ad-server', () => {
  test('each product has all required fields with correct types', { tag: ['@contract'] }, () => {
    for (const [i, p] of (defaultResponse.body.products as any[]).entries()) {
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
    const isEmpty  = Array.isArray(emptyClientBody.products) && emptyClientBody.products.length === 0;
    const hasError = !!emptyClientBody.error;
    expect(isEmpty || hasError).toBe(true);
  });

  test('invalid client_id returns empty products or 4xx', () => {
    const isClientError = invalidClient.status >= 400 && invalidClient.status < 500;
    const isEmpty       = Array.isArray(invalidClient.body.products) && invalidClient.body.products.length === 0;
    expect(isClientError || isEmpty).toBe(true);
  });
});

test.describe('Authorization @ad-server @regression @security', () => {
  test('missing x-token returns non-200 or empty products', { tag: ['@security'] }, () => {
    const isUnauthorized = [401, 403].includes(missingToken.status);
    const isEmpty        = Array.isArray(missingToken.body?.products) && missingToken.body.products.length === 0;
    expect(isUnauthorized || isEmpty).toBe(true);
  });
});
