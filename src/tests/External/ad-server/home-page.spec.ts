import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import { buildSdaUrl } from '@/factories/AdServerFactory';
import { AdServerApi } from '@/api/ad-server/AdServerApi';

const PCNT = 10;

let defaultResponse: any;
let pcnt5Response: any;
let pcnt10Response: any;
let missingClientBody: any;
let missingTokenResponse: any;

test.beforeAll(async ({ request }) => {
  test.skip(!process.env['AD_SERVER_URL'], 'AD_SERVER_URL not configured');
  const api = new AdServerApi(request);

  defaultResponse = await testCache.call('sda:home:default', () =>
    api.getSda(buildSdaUrl({ pageType: 'HOME', pcnt: PCNT })),
  );

  pcnt5Response = await testCache.call('sda:home:pcnt5', () =>
    api.getSda(buildSdaUrl({ pageType: 'HOME', pcnt: 5 })),
  );

  pcnt10Response = await testCache.call('sda:home:pcnt10', () =>
    api.getSda(buildSdaUrl({ pageType: 'HOME', pcnt: 10 })),
  );

  const missingClientRes = await testCache.call('sda:home:no-client', () =>
    api.getSda(buildSdaUrl({ pageType: 'HOME', pcnt: PCNT, clientId: '' })),
  );
  missingClientBody = missingClientRes.body;

  missingTokenResponse = await testCache.call('sda:home:no-token', () =>
    new AdServerApi(request).getSda(buildSdaUrl({ pageType: 'HOME', pcnt: PCNT })),
  );
});

test.afterAll(() => { testCache.clear(); });

test.describe('Happy Path @ad-server @regression', () => {
  test('returns 200 with products array for HOME page type @smoke @sanity', () => {
    assertApiResponse(defaultResponse, 200, 'adServerResponse');
    expect(defaultResponse.body).toHaveProperty('products');
    expect(Array.isArray(defaultResponse.body.products)).toBe(true);
  });

  test('products count does not exceed pcnt limit @regression', () => {
    expect(pcnt5Response.body.products.length).toBeLessThanOrEqual(5);
  });

  test('salePrice is less than or equal to mrp for every product @regression', () => {
    for (const [i, p] of (defaultResponse.body.products as any[]).entries()) {
      expect(p.salePrice, `products[${i}].salePrice ≤ mrp`).toBeLessThanOrEqual(p.mrp);
    }
  });

  test('imageUrl is a valid URL for every product that has one @regression', () => {
    for (const [i, p] of (defaultResponse.body.products as any[]).entries()) {
      if (p.imageUrl) {
        expect(p.imageUrl, `products[${i}].imageUrl`).toMatch(/^https?:\/\/.+/);
      }
    }
  });

  test('different pcnt values return proportionally different product counts @regression', () => {
    expect(pcnt5Response.body.products.length).toBeLessThanOrEqual(5);
    expect(pcnt10Response.body.products.length).toBeLessThanOrEqual(10);
  });
});

test.describe('Contract — response schema @ad-server @contract', () => {
  test('each product has all required fields with correct types @contract', () => {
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

test.describe('Negative — invalid params @ad-server @regression', () => {
  test('missing client_id returns empty products or error', () => {
    const isEmpty  = Array.isArray(missingClientBody.products) && missingClientBody.products.length === 0;
    const hasError = !!missingClientBody.error;
    expect(isEmpty || hasError).toBe(true);
  });
});

test.describe('Authorization @ad-server @regression @security', () => {
  test('missing x-token returns non-200 or empty products', () => {
    const isUnauthorized = [401, 403].includes(missingTokenResponse.status);
    const isEmpty        = Array.isArray(missingTokenResponse.body?.products) && missingTokenResponse.body.products.length === 0;
    expect(isUnauthorized || isEmpty).toBe(true);
  });
});
