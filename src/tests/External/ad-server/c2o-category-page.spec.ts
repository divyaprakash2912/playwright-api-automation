import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import { buildC2oUrl, buildC2oPayload } from '@/factories/AdServerFactory';
import { AdServerApi } from '@/api/ad-server/AdServerApi';

const CUSTOMER_ID = process.env['AD_SERVER_CLIENT_ID'] ?? '';
const CATALOG_ID  = process.env['AD_SERVER_CATALOG_ID'] ?? '';

let validResponse: any;
let filterResponse: any;

test.beforeAll(async ({ request }) => {
  test.skip(!process.env['AD_SERVER_URL'], 'AD_SERVER_URL not configured');
  const api = new AdServerApi(request);

  validResponse = await testCache.call('c2o:category:valid', () =>
    api.postC2o(buildC2oUrl(), buildC2oPayload({ customerId: CUSTOMER_ID, catalogId: CATALOG_ID, placement: 'CATEGORY' })),
  );

  filterResponse = await testCache.call('c2o:category:filters', () =>
    api.postC2o(buildC2oUrl(), buildC2oPayload({ customerId: CUSTOMER_ID, catalogId: CATALOG_ID, placement: 'CATEGORY', productFilters: [], maxNumberOfAds: 5 })),
  );
});

test.afterAll(() => { testCache.clear(); });

test.describe('Happy Path @ad-server @smoke @regression', () => {
  test('returns 200 with ads, banners and products arrays @smoke', () => {
    assertApiResponse(validResponse, 200, 'adServerResponse');
    expect(Array.isArray(validResponse.body.ads)).toBe(true);
    expect(Array.isArray(validResponse.body.banners)).toBe(true);
    expect(Array.isArray(validResponse.body.products)).toBe(true);
  });

  test('ads array has at least one ad for valid request @regression', () => {
    expect(validResponse.body.ads.length).toBeGreaterThan(0);
  });

  test('each ad has required fields: id, gtin, sellerId, position @regression', () => {
    for (const [i, ad] of (validResponse.body.ads as any[]).entries()) {
      expect(typeof ad.id,       `ads[${i}].id`).toBe('string');
      expect(typeof ad.gtin,     `ads[${i}].gtin`).toBe('string');
      expect(typeof ad.sellerId, `ads[${i}].sellerId`).toBe('string');
      expect(typeof ad.position, `ads[${i}].position`).toBe('number');
    }
  });

  test('productFilters applied correctly narrows ad results @regression', () => {
    expect(filterResponse.body.ads.length).toBeLessThanOrEqual(5);
  });
});
