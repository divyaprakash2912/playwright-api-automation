import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { EventsApi } from '@/api/events/EventsApi';
import { buildAddToCartParams, skuUid } from '@/factories/EventsFactory';

let basicResponse: any;

test.describe('POST /events?event_name=funnel_add2cart @regression @events @add-to-cart', () => {
  test.beforeAll(async ({ request }) => {
    const api = new EventsApi(request);
    basicResponse = await testCache.call('evt:atc-basic', () =>
      api.addToCart(buildAddToCartParams() as any),
    );
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Contract Validation', () => {
    test('returns 204 No Content', { tag: ['@contract', '@smoke', '@sanity'] }, () => {
      expect(basicResponse.status).toBe(204);
    });

    test('response body is empty on success', { tag: ['@contract'] }, () => {
      expect(basicResponse.body === null || JSON.stringify(basicResponse.body) === '{}').toBeTruthy();
    });

    test('no authentication required', { tag: ['@contract', '@security'] }, () => {
      expect(basicResponse.status).not.toBe(401);
      expect(basicResponse.status).not.toBe(403);
    });
  });

  test.describe('Happy Path', () => {
    test('add to cart with required fields only @functional', () => {
      expect(basicResponse.status).toBe(204);
    });

    test('add to cart with explicit event_time @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.addToCart(buildAddToCartParams({ event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('add to cart with quantity 2 @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.addToCart(buildAddToCartParams({ product_quantities: 2, event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Boundary Testing - Optional Fields', () => {
    test('supports os_name variants @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      for (const os of ['Android', 'iOS', 'Desktop', 'm_web'] as const) {
        const res = await testCache.call(`evt:atc-os-${os}`, () =>
          api.addToCart(buildAddToCartParams({ os_name: os, event_time: String(Date.now()) }) as any),
        );
        expect(res.status).toBe(204);
      }
    });

    test('supports seller_id @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.addToCart(buildAddToCartParams({ seller_id: 'seller_001', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('supports store_id @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.addToCart(buildAddToCartParams({ store_id: 'store_001', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('supports os_version @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.addToCart(buildAddToCartParams({ os_version: '14.0', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('supports advertising_id @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.addToCart(buildAddToCartParams({ advertising_id: 'adv_12345', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('supports network @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.addToCart(buildAddToCartParams({ network: 'google', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('supports all optional fields @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.addToCart(buildAddToCartParams({
        seller_id: 'seller_001', store_id: 'store_001', os_name: 'iOS', os_version: '15.0',
        advertising_id: 'adv_12345', network: 'facebook', event_time: String(Date.now()),
      }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Business Logic @business-logic', () => {
    test('one event per product (pipe-separated not supported)', async ({ request }) => {
      const api = new EventsApi(request);
      const s1a = await api.addToCart(buildAddToCartParams({ sku_id: skuUid(), product_prices: '500', event_time: String(Date.now()) }) as any);
      const s1b = await api.addToCart(buildAddToCartParams({ sku_id: skuUid(), product_prices: '750', event_time: String(Date.now()) }) as any);
      expect(s1a.status).toBe(204);
      expect(s1b.status).toBe(204);
    });

    test('price without currency symbol accepted @business-logic', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.addToCart(buildAddToCartParams({ product_prices: '1299', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Negative Testing', () => {
    test('missing client_id — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildAddToCartParams() } as any;
      delete p.client_id;
      const res = await api.addToCart(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing cli_ubid — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildAddToCartParams() } as any;
      delete p.cli_ubid;
      const res = await api.addToCart(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing sku_id — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildAddToCartParams() } as any;
      delete p.sku_id;
      const res = await api.addToCart(p);
      expect(res.status).toBeLessThan(500);
    });

    test('price with currency symbol — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.addToCart(buildAddToCartParams({ product_prices: '\u20B9999', event_time: String(Date.now()) }) as any);
      expect(res.status).toBeLessThan(500);
    });
  });

  test.describe('Performance @performance', () => {
    test('responds within 15s', async ({ request }) => {
      const api = new EventsApi(request);
      const start = Date.now();
      await api.addToCart(buildAddToCartParams({ event_time: String(Date.now()) }) as any);
      expect(Date.now() - start).toBeLessThan(15000);
    });
  });
});
