import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { EventsApi } from '@/api/events/EventsApi';
import { buildViewProductParams } from '@/factories/EventsFactory';

let basicResponse: any;

test.describe('POST /events?event_name=viewproduct @regression @events @view-product', () => {
  test.beforeAll(async ({ request }) => {
    const api = new EventsApi(request);
    basicResponse = await testCache.call('evt:vp-basic', () =>
      api.viewProduct(buildViewProductParams() as any),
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
    test('required fields only @functional', () => {
      expect(basicResponse.status).toBe(204);
    });

    test('explicit event_time @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.viewProduct(buildViewProductParams({ event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Boundary Testing - Optional Fields', () => {
    test('os_name variants @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      for (const os of ['Android', 'iOS', 'Desktop', 'm_web'] as const) {
        const res = await testCache.call(`evt:vp-os-${os}`, () =>
          api.viewProduct(buildViewProductParams({ os_name: os, event_time: String(Date.now()) }) as any),
        );
        expect(res.status).toBe(204);
      }
    });

    test('supports seller_id @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.viewProduct(buildViewProductParams({ seller_id: 'seller_001', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('supports store_id @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.viewProduct(buildViewProductParams({ store_id: 'store_001', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('supports os_version @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.viewProduct(buildViewProductParams({ os_version: '14.0', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('supports advertising_id @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.viewProduct(buildViewProductParams({ advertising_id: 'adv_12345', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('supports network @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.viewProduct(buildViewProductParams({ network: 'google', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('all optional fields populated @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.viewProduct(buildViewProductParams({
        seller_id: 'seller_001', store_id: 'store_001', os_name: 'Desktop', os_version: '11.0',
        advertising_id: 'adv_12345', network: 'google', event_time: String(Date.now()),
      }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Negative Testing', () => {
    test('missing client_id — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildViewProductParams() } as any;
      delete p.client_id;
      const res = await api.viewProduct(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing sku_id — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildViewProductParams() } as any;
      delete p.sku_id;
      const res = await api.viewProduct(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing product_prices — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildViewProductParams() } as any;
      delete p.product_prices;
      const res = await api.viewProduct(p);
      expect(res.status).toBeLessThan(500);
    });
  });

  test.describe('Performance @performance', () => {
    test('responds within 15s', async ({ request }) => {
      const api = new EventsApi(request);
      const start = Date.now();
      await api.viewProduct(buildViewProductParams({ event_time: String(Date.now()) }) as any);
      expect(Date.now() - start).toBeLessThan(15000);
    });
  });
});
