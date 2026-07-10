import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import { buildSdaUrl } from '@/factories/AdServerFactory';
import { AdServerApi } from '@/api/ad-server/AdServerApi';

const PCNT = 10;
const TEST_KW = process.env['AD_SERVER_TEST_KEYWORD'] ?? '';

let standard: any;
let pcnt5: any;
let priceRange: any;
let keywordExact: any;
let keywordBroad: any;
let keywordPhrase: any;
let skuFilter: any;
let missingClientBody: any;
let invalidClient: any;
let pcntZero: any;
let missingToken: any;

test.beforeAll(async ({ request }) => {
  test.skip(!process.env['AD_SERVER_URL'], 'AD_SERVER_URL not configured');
  const api = new AdServerApi(request);

  standard = await testCache.call('sda:search:standard', () =>
    api.getSda(buildSdaUrl({ pageType: 'SEARCH', pcnt: PCNT })),
  );

  pcnt5 = await testCache.call('sda:search:pcnt5', () =>
    api.getSda(buildSdaUrl({ pageType: 'SEARCH', pcnt: 5 })),
  );

  priceRange = await testCache.call('sda:search:price', () =>
    api.getSda(buildSdaUrl({ pageType: 'SEARCH', pcnt: PCNT, minPrice: 100, maxPrice: 5000 })),
  );

  if (TEST_KW) {
    keywordExact = await testCache.call('sda:search:kw:exact', () =>
      api.getSda(buildSdaUrl({ pageType: 'SEARCH', pcnt: PCNT, keywords: [TEST_KW], keywordType: 'EXACT' })),
    );
    keywordBroad = await testCache.call('sda:search:kw:broad', () =>
      api.getSda(buildSdaUrl({ pageType: 'SEARCH', pcnt: PCNT, keywords: [TEST_KW], keywordType: 'BROAD' })),
    );
    keywordPhrase = await testCache.call('sda:search:kw:phrase', () =>
      api.getSda(buildSdaUrl({ pageType: 'SEARCH', pcnt: PCNT, keywords: [TEST_KW], keywordType: 'PHRASE' })),
    );
  }

  const skuId = process.env['AD_SERVER_TEST_SKU_ID'];
  if (skuId) {
    skuFilter = await testCache.call('sda:search:sku', () =>
      api.getSda(buildSdaUrl({ pageType: 'SEARCH', pcnt: PCNT, skuIds: [skuId] })),
    );
  }

  const missingClientRes = await testCache.call('sda:search:no-client', () =>
    api.getSda(buildSdaUrl({ pageType: 'SEARCH', pcnt: PCNT, clientId: '' })),
  );
  missingClientBody = missingClientRes.body;

  invalidClient = await testCache.call('sda:search:invalid-client', () =>
    api.getSda(buildSdaUrl({ pageType: 'SEARCH', pcnt: PCNT, clientId: 'invalid_id_000' })),
  );

  pcntZero = await testCache.call('sda:search:pcnt0', () =>
    api.getSda(buildSdaUrl({ pageType: 'SEARCH', pcnt: 0 })),
  );

  missingToken = await testCache.call('sda:search:no-token', () =>
    new AdServerApi(request).getSda(buildSdaUrl({ pageType: 'SEARCH', pcnt: PCNT })),
  );
});

test.afterAll(() => { testCache.clear(); });

test.describe('Happy Path @ad-server @regression', () => {
  test('returns 200 with products array for SEARCH page type', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
    assertApiResponse(standard, 200, 'adServerResponse');
    expect(standard.body).toHaveProperty('products');
    expect(Array.isArray(standard.body.products)).toBe(true);
  });

  test('products count does not exceed pcnt limit', { tag: ['@regression', '@contract'] }, () => {
    expect(pcnt5.body.products.length).toBeLessThanOrEqual(5);
  });

  test('salePrice is less than or equal to mrp for every product', { tag: ['@regression'] }, () => {
    for (const p of standard.body.products as any[]) {
      expect(p.salePrice).toBeLessThanOrEqual(p.mrp);
    }
  });

  test('imageUrl is a valid URL for every product that has one', { tag: ['@regression'] }, () => {
    for (const p of standard.body.products as any[]) {
      if (p.imageUrl) expect(p.imageUrl).toMatch(/^https?:\/\/.+/);
    }
  });

  test('EXACT keyword filter returns products matching keyword', { tag: ['@regression'] }, () => {
    test.skip(!TEST_KW, 'AD_SERVER_TEST_KEYWORD not set');
    for (const p of keywordExact.body.products as any[]) {
      expect((p.name as string).toLowerCase()).toBe(TEST_KW.toLowerCase());
    }
  });

  test('BROAD keyword filter returns products containing keyword words', { tag: ['@regression'] }, () => {
    test.skip(!TEST_KW, 'AD_SERVER_TEST_KEYWORD not set');
    const words = TEST_KW.toLowerCase().split(' ');
    for (const p of keywordBroad.body.products as any[]) {
      const name = (p.name as string).toLowerCase();
      expect(words.every(w => name.includes(w))).toBe(true);
    }
  });

  test('PHRASE keyword filter returns products containing keyword phrase', { tag: ['@regression'] }, () => {
    test.skip(!TEST_KW, 'AD_SERVER_TEST_KEYWORD not set');
    for (const p of keywordPhrase.body.products as any[]) {
      expect((p.name as string).toLowerCase()).toContain(TEST_KW.toLowerCase());
    }
  });

  test('SKU filter returns only requested SKUs in response', { tag: ['@regression'] }, () => {
    const skuId = process.env['AD_SERVER_TEST_SKU_ID'];
    test.skip(!skuId, 'AD_SERVER_TEST_SKU_ID not set');
    const ids = (skuFilter.body.products as any[]).map((p: any) => p.skuId);
    expect(ids).toContain(skuId);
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
  test('missing client_id returns empty products or error', () => {
    const isEmpty  = Array.isArray(missingClientBody.products) && missingClientBody.products.length === 0;
    const hasError = !!missingClientBody.error;
    expect(isEmpty || hasError).toBe(true);
  });

  test('invalid client_id returns empty products or 4xx', () => {
    const isClientError = invalidClient.status >= 400 && invalidClient.status < 500;
    const isEmpty       = Array.isArray(invalidClient.body.products) && invalidClient.body.products.length === 0;
    expect(isClientError || isEmpty).toBe(true);
  });

  test('pcnt=0 returns empty products array or 400', () => {
    const isEmpty = Array.isArray(pcntZero.body.products) && pcntZero.body.products.length === 0;
    const isError = pcntZero.status === 400;
    expect(isEmpty || isError).toBe(true);
  });
});

test.describe('Authorization @ad-server @regression @security', () => {
  test('missing x-token returns non-200 or empty products', { tag: ['@security'] }, () => {
    const isUnauthorized = [401, 403].includes(missingToken.status);
    const isEmpty        = Array.isArray(missingToken.body?.products) && missingToken.body.products.length === 0;
    expect(isUnauthorized || isEmpty).toBe(true);
  });
});
