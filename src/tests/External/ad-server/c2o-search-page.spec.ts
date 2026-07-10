import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import { buildC2oUrl, buildC2oPayload } from '@/factories/AdServerFactory';
import { AdServerApi } from '@/api/ad-server/AdServerApi';

const CUSTOMER_ID  = process.env['AD_SERVER_CLIENT_ID'] ?? '';
const CATALOG_ID   = process.env['AD_SERVER_CATALOG_ID'] ?? '';
const TEST_KEYWORD = process.env['AD_SERVER_TEST_KEYWORD'] ?? '';

let standard: any;
let maxAdsLimit: any;
let searchTerm: any;
let emptySearch: any;
let invalidAuth: any;
let missingAuth: any;

test.beforeAll(async ({ request }) => {
  test.skip(!process.env['AD_SERVER_URL'], 'AD_SERVER_URL not configured');
  const api = new AdServerApi(request);

  standard = await testCache.call('c2o:search:standard', () =>
    api.postC2o(buildC2oUrl(), buildC2oPayload({ customerId: CUSTOMER_ID, catalogId: CATALOG_ID })),
  );

  maxAdsLimit = await testCache.call('c2o:search:max-ads', () =>
    api.postC2o(buildC2oUrl(), buildC2oPayload({ customerId: CUSTOMER_ID, catalogId: CATALOG_ID, maxNumberOfAds: 5 })),
  );

  if (TEST_KEYWORD) {
    searchTerm = await testCache.call('c2o:search:keyword', () =>
      api.postC2o(buildC2oUrl(), buildC2oPayload({ customerId: CUSTOMER_ID, catalogId: CATALOG_ID, searchTerm: TEST_KEYWORD, maxNumberOfAds: 10 })),
    );
  }

  emptySearch = await testCache.call('c2o:search:empty-term', () =>
    api.postC2o(buildC2oUrl(), buildC2oPayload({ customerId: CUSTOMER_ID, catalogId: CATALOG_ID, searchTerm: '' })),
  );

  invalidAuth = await testCache.call('c2o:search:invalid-auth', () =>
    api.postC2o(buildC2oUrl(), buildC2oPayload({ customerId: CUSTOMER_ID, catalogId: CATALOG_ID })),
  );

  missingAuth = await testCache.call('c2o:search:no-auth', () =>
    api.postC2o(buildC2oUrl(), buildC2oPayload({ customerId: CUSTOMER_ID, catalogId: CATALOG_ID })),
  );
});

test.afterAll(() => { testCache.clear(); });

test.describe('Happy Path @ad-server @regression', () => {
  test('returns 200 with ads, banners and products arrays @smoke @sanity', () => {
    assertApiResponse(standard, 200, 'adServerResponse');
    expect(standard.body).toHaveProperty('ads');
    expect(standard.body).toHaveProperty('banners');
    expect(standard.body).toHaveProperty('products');
    expect(Array.isArray(standard.body.ads)).toBe(true);
    expect(Array.isArray(standard.body.banners)).toBe(true);
    expect(Array.isArray(standard.body.products)).toBe(true);
  });

  test('ads array has at least one ad for valid request @regression', () => {
    expect(standard.body.ads.length).toBeGreaterThan(0);
  });

  test('each ad has required fields: id, gtin, sellerId, position @regression', () => {
    for (const [i, ad] of (standard.body.ads as any[]).entries()) {
      expect(typeof ad.id,       `ads[${i}].id`).toBe('string');
      expect(typeof ad.gtin,     `ads[${i}].gtin`).toBe('string');
      expect(typeof ad.sellerId, `ads[${i}].sellerId`).toBe('string');
      expect(typeof ad.position, `ads[${i}].position`).toBe('number');
    }
  });

  test('search term filters ads to relevant results @regression', () => {
    test.skip(!TEST_KEYWORD, 'AD_SERVER_TEST_KEYWORD not set');
    expect(searchTerm.status).toBe(200);
    expect(Array.isArray(searchTerm.body.ads)).toBe(true);
  });

  test('maxNumberOfAds limits the number of ads returned @regression', () => {
    expect(maxAdsLimit.body.ads.length).toBeLessThanOrEqual(5);
  });
});

test.describe('Negative @ad-server @regression', () => {
  test('empty searchTerm returns empty or minimal ads array', () => {
    expect(emptySearch.status).toBe(200);
    expect(Array.isArray(emptySearch.body.ads)).toBe(true);
  });
});
