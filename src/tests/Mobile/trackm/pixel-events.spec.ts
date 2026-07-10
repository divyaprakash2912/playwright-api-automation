import { test, expect, testCache } from '@/fixtures/apiFixture';
import { TrackmApi } from '@/api/events/TrackmApi';
import { buildLeadEventParams, buildSiteEventParams } from '@/factories/EventsFactory';

test.describe('TrackM Pixel Events @regression @trackm', () => {
  test.afterAll(() => { testCache.clear(); });

  test.describe('GET /lead (Lead Event)', () => {
    test('returns 200 with image/gif content type', { tag: ['@smoke', '@sanity', '@contract'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.leadEvent(buildLeadEventParams() as any);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('image/gif');
    });

    test('lead with funnel_impression step', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.leadEvent(buildLeadEventParams({ lead_step: 'funnel_impression' }) as any);
      expect(res.status).toBe(200);
    });

    test('lead with all optional fields', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.leadEvent(buildLeadEventParams({
        uclid: 'test_uclid', sku_id: 'SKU_TEST', seller_id: 'S242',
        product_prices: '999', product_quantities: '1', sales: '999', currency: 'usd',
        item_identifier: 'ORD_TEST', tracking_id: 'trk_test', event_time: Date.now(),
      }) as any);
      expect(res.status).toBe(200);
    });
  });

  test.describe('GET /site (Page View)', () => {
    test('returns 200 with image/gif content type', { tag: ['@smoke', '@sanity', '@contract'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.siteEvent(buildSiteEventParams() as any);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('image/gif');
    });

    test('site event with ref_url', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.siteEvent(buildSiteEventParams({ ref_url: 'https://shop.example.com/category/footwear' }) as any);
      expect(res.status).toBe(200);
    });
  });
});