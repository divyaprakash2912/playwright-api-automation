import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { BrandAdsApi } from '@/api/brand-ads/BrandAdsApi';
import {
  buildFetchQuery, buildRegisteredTagsQuery, buildDistinctTagsQuery,
  buildTargetingDeviceQuery, buildGeoLocationQuery, buildSaveCreativesPayload,
  buildProductCountPayload, buildSaveTargetingSettingsPayload,
} from '@/factories/BrandAdsFactory';

test.describe('Brand Ads Targeting & Creatives @regression @brand-ads', () => {
  let api: BrandAdsApi;

  let productTargeting: ApiResponse | undefined;
  let audience: ApiResponse | undefined;
  let targetingSettings: ApiResponse | undefined;
  let registeredTags: ApiResponse | undefined;
  let distinctTags: ApiResponse | undefined;
  let saveSettings: ApiResponse | undefined;
  let creativesInventory: ApiResponse | undefined;
  let dimensions: ApiResponse | undefined;
  let impEstimations: ApiResponse | undefined;
  let adUnits: ApiResponse | undefined;
  let productCount: ApiResponse | undefined;
  let saveCreatives: ApiResponse | undefined;
  let estimateTags: ApiResponse | undefined;
  let geoLocation: ApiResponse | undefined;
  let targetingDevice: ApiResponse | undefined;

  const CLIENT_ID = process.env['DEFAULT_CLIENT_ID'] ?? '';

  test.beforeAll(async ({ request }) => {
    api = new BrandAdsApi(request);

    [productTargeting, audience, targetingSettings, registeredTags, distinctTags,
     saveSettings, creativesInventory, dimensions, impEstimations, adUnits,
     productCount, saveCreatives, estimateTags, geoLocation, targetingDevice] = await Promise.all([
      testCache.call('ba:targeting:product', () => api.fetchProductTargeting(buildFetchQuery())),
      testCache.call('ba:targeting:audience', () => api.fetchAudience(buildFetchQuery({ entityType: 'user' }))),
      testCache.call('ba:targeting:settings', () => api.fetchTargetingSettings(buildFetchQuery())),
      testCache.call('ba:targeting:regtags', () => api.fetchRegisteredTags(CLIENT_ID)),
      testCache.call('ba:targeting:disttags', () => api.fetchDistinctTags({ clientId: CLIENT_ID, endpoint: 'distinctTags' })),
      testCache.call('ba:targeting:save', () => api.saveTargetingSettings(buildSaveTargetingSettingsPayload())),
      testCache.call('ba:targeting:creatives', () => api.fetchCreativesInventory(buildFetchQuery())),
      testCache.call('ba:targeting:dimensions', () => api.fetchDimensions(buildFetchQuery())),
      testCache.call('ba:targeting:impest', () => api.fetchInventoryImpressionEstimations(buildFetchQuery())),
      testCache.call('ba:targeting:adunits', () => api.fetchInventoryAdUnits(buildFetchQuery())),
      testCache.call('ba:targeting:pcount', () => api.fetchProductCountForMerchandise(buildProductCountPayload())),
      testCache.call('ba:targeting:savecreatives', () => api.saveCreatives(buildSaveCreativesPayload())),
      testCache.call('ba:targeting:estimate', () => api.estimateTags(buildFetchQuery({ entityType: 'user', tagName: 'test' }))),
      testCache.call('ba:targeting:geo', () => api.fetchGeoLocation(buildGeoLocationQuery())),
      testCache.call('ba:targeting:device', () => api.fetchTargetingDevice(buildTargetingDeviceQuery())),
    ]);
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Product Targeting', () => {
    test('returns 200', { tag: ['@smoke', '@sanity'] }, () => { expect(productTargeting?.status).toBe(200); });
    test('fetch with different limit', async () => {
      const res = await api.fetchProductTargeting(buildFetchQuery({ limit: 5 }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Audience', () => {
    test('returns 200', () => { expect(audience?.status).toBe(200); });
    test('fetch with diff entity type', async () => {
      const res = await api.fetchAudience(buildFetchQuery({ entityType: 'client' }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Targeting Settings', () => {
    test('returns 200', () => { expect(targetingSettings?.status).toBe(200); });
  });

  test.describe('Registered Tags', () => {
    test('returns 200', () => { expect(registeredTags?.status).toBe(200); });
    test('with tag_type = custom', async () => {
      const res = await api.fetchRegisteredTags(CLIENT_ID, { tagType: 'custom' });
      expect([200, 400]).toContain(res.status);
    });
    test('with entity_type = client', async () => {
      const res = await api.fetchRegisteredTags(CLIENT_ID, { entityType: 'client' });
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Distinct Tags', () => {
    test('returns 200', () => { expect(distinctTags?.status).toBe(200); });
  });

  test.describe('Save Targeting Settings', () => {
    test('returns 200', { tag: ['@smoke', '@sanity'] }, () => { expect(saveSettings?.status).toBe(200); });
  });

  test.describe('Creatives Inventory', () => {
    test('returns 200', () => { expect(creativesInventory?.status).toBe(200); });
  });

  test.describe('Dimensions', () => {
    test('returns 200', () => { expect(dimensions?.status).toBe(200); });
  });

  test.describe('Impression Estimations', () => {
    test('returns 200', () => { expect(impEstimations?.status).toBe(200); });
  });

  test.describe('Ad Units', () => {
    test('returns 200', () => { expect(adUnits?.status).toBe(200); });
  });

  test.describe('Product Count', () => {
    test('returns 200', () => { expect(productCount?.status).toBe(200); });
    test('with empty filters', async () => {
      const res = await api.fetchProductCountForMerchandise(buildProductCountPayload({ filters: [] }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Save Creatives', () => {
    test('returns 200', () => { expect(saveCreatives?.status).toBe(200); });
  });

  test.describe('Estimate Tags', () => {
    test('returns 200', () => { expect(estimateTags?.status).toBe(200); });
  });

  test.describe('Geo Location', () => {
    test('returns 200', () => { expect(geoLocation?.status).toBe(200); });
  });

  test.describe('Targeting Device', () => {
    test('returns 200', () => { expect(targetingDevice?.status).toBe(200); });
  });

  test.describe('Negative - Targeting', () => {
    for (const { name, fn } of [
      { name: 'product targeting with empty query', fn: () => api.fetchProductTargeting({}) },
      { name: 'audience with empty query', fn: () => api.fetchAudience({}) },
      { name: 'settings with empty query', fn: () => api.fetchTargetingSettings({}) },
      { name: 'creatives inventory with empty query', fn: () => api.fetchCreativesInventory({}) },
      { name: 'dimensions with empty query', fn: () => api.fetchDimensions({}) },
      { name: 'imp estimations with empty query', fn: () => api.fetchInventoryImpressionEstimations({}) },
      { name: 'ad units with empty query', fn: () => api.fetchInventoryAdUnits({}) },
      { name: 'save targeting settings with null payload', fn: () => api.saveTargetingSettings(null as any) },
      { name: 'save creatives with null payload', fn: () => api.saveCreatives(null as any) },
      { name: 'product count with null payload', fn: () => api.fetchProductCountForMerchandise(null as any) },
      { name: 'registered tags empty client', fn: () => api.fetchRegisteredTags('') },
    ]) {
      test(`returns 4xx with ${name}`, async () => {
        const res = await fn();
        expect(res.status).toBeGreaterThanOrEqual(400);
      });
    }
  });
});
