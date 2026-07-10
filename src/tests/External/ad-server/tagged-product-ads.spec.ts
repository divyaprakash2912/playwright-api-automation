import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import { buildSdaUrl } from '@/factories/AdServerFactory';
import { AdServerApi } from '@/api/ad-server/AdServerApi';

const PCNT = 10;
const TEST_SKU_ID = process.env['AD_SERVER_TEST_SKU_ID'] ?? '';

let standard: any;
let pcntLimit: any;
let taggedSku: any;
let missingAtypeBody: any;
let missingClientBody: any;
let missingXtoken: any;

test.beforeAll(async ({ request }) => {
  test.skip(!process.env['AD_SERVER_URL'], 'AD_SERVER_URL not configured');
  const api = new AdServerApi(request);

  standard = await testCache.call('sda:tpa:standard', () =>
    api.getSda(buildSdaUrl({ pageType: 'TPA', aType: 'PRODUCTS', pcnt: PCNT })),
  );

  pcntLimit = await testCache.call('sda:tpa:pcnt5', () =>
    api.getSda(buildSdaUrl({ pageType: 'TPA', aType: 'PRODUCTS', pcnt: 5 })),
  );

  if (TEST_SKU_ID) {
    taggedSku = await testCache.call('sda:tpa:tagged-sku', () =>
      api.getSda(buildSdaUrl({ pageType: 'TPA', aType: 'PRODUCTS', pcnt: PCNT, skuIds: [TEST_SKU_ID] })),
    );
  }

  const missingAtypeRes = await testCache.call('sda:tpa:no-atype', () =>
    api.getSda(buildSdaUrl({ pageType: 'TPA', pcnt: PCNT })),
  );
  missingAtypeBody = missingAtypeRes.body;

  const missingClientRes = await testCache.call('sda:tpa:no-client', () =>
    api.getSda(buildSdaUrl({ pageType: 'TPA', aType: 'PRODUCTS', pcnt: PCNT, clientId: '' })),
  );
  missingClientBody = missingClientRes.body;

  missingXtoken = await testCache.call('sda:tpa:no-token', () =>
    new AdServerApi(request).getSda(buildSdaUrl({ pageType: 'TPA', aType: 'PRODUCTS', pcnt: PCNT })),
  );
});

test.afterAll(() => { testCache.clear(); });

test.describe('Happy Path @ad-server @regression', () => {
  test('returns 200 with products array for TPA page type @smoke', () => {
    assertApiResponse(standard, 200, 'adServerResponse');
    expect(standard.body).toHaveProperty('products');
    expect(Array.isArray(standard.body.products)).toBe(true);
  });

  test('products count does not exceed pcnt limit @regression', () => {
    expect(pcntLimit.body.products.length).toBeLessThanOrEqual(5);
  });

  test('salePrice is less than or equal to mrp for every product @regression', () => {
    for (const p of standard.body.products as any[]) {
      expect(p.salePrice).toBeLessThanOrEqual(p.mrp);
    }
  });

  test('tagged SKU IDs appear in response products @regression', () => {
    test.skip(!TEST_SKU_ID, 'AD_SERVER_TEST_SKU_ID not set');
    const ids = (taggedSku.body.products as any[]).map((p: any) => p.skuId);
    expect(ids).toContain(TEST_SKU_ID);
  });
});

test.describe('Contract @ad-server @contract', () => {
  test('each product has all required fields with correct types', () => {
    for (const [i, p] of (standard.body.products as any[]).entries()) {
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
  test('missing a_type returns error or empty products', () => {
    const isEmpty  = Array.isArray(missingAtypeBody.products) && missingAtypeBody.products.length === 0;
    const hasError = !!missingAtypeBody.error;
    expect(isEmpty || hasError).toBe(true);
  });

  test('missing client_id returns empty products or error', () => {
    const isEmpty  = Array.isArray(missingClientBody.products) && missingClientBody.products.length === 0;
    const hasError = !!missingClientBody.error;
    expect(isEmpty || hasError).toBe(true);
  });
});

test.describe('Authorization @ad-server @regression @security', () => {
  test('missing x-token returns non-200 or empty products', () => {
    const isUnauthorized = [401, 403].includes(missingXtoken.status);
    const isEmpty        = Array.isArray(missingXtoken.body?.products) && missingXtoken.body.products.length === 0;
    expect(isUnauthorized || isEmpty).toBe(true);
  });
});
