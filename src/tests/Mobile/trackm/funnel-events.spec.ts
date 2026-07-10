import { test, expect, testCache } from '@/fixtures/apiFixture';
import { TrackmApi } from '@/api/events/TrackmApi';
import {
  buildImpressionParams,
  buildAddToCartParams,
  buildViewProductParams,
  buildPurchaseParams,
  buildMultiSkuPurchaseParams,
} from '@/factories/EventsFactory';

test.describe('TrackM Funnel Events @regression @mobile', () => {
  test.afterAll(() => { testCache.clear(); });

  test.describe('POST /events?event_name=funnel_impression', () => {
    test('returns 204 No Content', { tag: ['@contract', '@smoke'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.registerImpression(buildImpressionParams() as any);
      expect(res.status).toBe(204);
    });

    test('impression with os_name @boundary', async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.registerImpression(buildImpressionParams({ os_name: 'Android' }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('POST /events?event_name=viewproduct', () => {
    test('returns 204 No Content', { tag: ['@contract', '@smoke'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.viewProduct(buildViewProductParams() as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('POST /events?event_name=funnel_add2cart', () => {
    test('returns 204 No Content', { tag: ['@contract', '@smoke'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.addToCart(buildAddToCartParams() as any);
      expect(res.status).toBe(204);
    });

    test('addToCart with seller_id @functional', async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.addToCart(buildAddToCartParams({ seller_id: 'S242' }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('POST /events?event_name=funnel_salecomplete', () => {
    test('returns 204 No Content', { tag: ['@contract', '@smoke', '@sanity'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.purchase(buildPurchaseParams() as any);
      expect(res.status).toBe(204);
    });

    test('multi-SKU purchase @functional', async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.purchase(buildMultiSkuPurchaseParams() as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('GET /events?event_name=funnel_video_action', () => {
    test('mute action', { tag: ['@functional', '@smoke'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.videoAction({ uclid: 'test_uclid_001', client_id: '303', cli_ubid: 'ubid_test', action_type: 'mute', video_view_sec: 8 } as any);
      expect(res.status).toBe(204);
    });

    test('unmute action @functional', async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.videoAction({ uclid: 'test_uclid_001', client_id: '303', cli_ubid: 'ubid_test', action_type: 'unmute', video_view_sec: 12 } as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('GET /events?event_name=funnel_video_progress', () => {
    test('returns 204 No Content', { tag: ['@contract', '@smoke'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.videoProgress({ uclid: 'test_uclid_001', client_id: '303', cli_ubid: 'ubid_test', video_view_sec: 5, video_duration_sec: 30 } as any);
      expect(res.status).toBe(204);
    });
  });
});