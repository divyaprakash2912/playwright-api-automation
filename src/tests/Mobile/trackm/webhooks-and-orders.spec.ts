import { test, expect, testCache } from '@/fixtures/apiFixture';
import { TrackmApi } from '@/api/events/TrackmApi';
import { buildAppsFlyerParams, buildC2OOrder, buildC2OOrdersRequest } from '@/factories/EventsFactory';

const RETAILER_ID = process.env['TRACKM_RETAILER_ID'] ?? process.env['DEFAULT_RETAILER_ID'] ?? '303';

test.describe('TrackM Webhooks & Orders @integration @mobile', () => {
  test.afterAll(() => { testCache.clear(); });

  test.describe('GET /appsflyer', () => {
    test('returns 204 No Content', { tag: ['@contract', '@smoke'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.appsFlyerGet(buildAppsFlyerParams() as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('POST /appsflyer', () => {
    test('returns 204 No Content', { tag: ['@contract', '@smoke'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.appsFlyerPost(buildAppsFlyerParams() as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('POST /c2o/orders', () => {
    test('returns 204 No Content', { tag: ['@contract', '@smoke', '@sanity'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const body = buildC2OOrdersRequest([buildC2OOrder()]);
      const res = await api.c2oOrders(body as any, RETAILER_ID);
      expect(res.status).toBe(204);
    });

    test('single order with one item @functional', async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.c2oOrders(buildC2OOrdersRequest([buildC2OOrder()]) as any);
      expect(res.status).toBe(204);
    });
  });
});