import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { EventsApi } from '@/api/events/EventsApi';
import { buildPurchaseParams, buildMultiSkuPurchaseParams, skuUid } from '@/factories/EventsFactory';

let basicResponse: any;

test.describe('POST /events?event_name=funnel_salecomplete @regression @events @purchase', () => {
  test.beforeAll(async ({ request }) => {
    const api = new EventsApi(request);
    basicResponse = await testCache.call('evt:pur-basic', () =>
      api.purchase(buildPurchaseParams() as any),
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
    test('single product purchase with required fields @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase({
        client_id: '303', cli_ubid: `shopper_${Date.now()}`,
        sales: '999', item_identifier: `ORD_${Date.now()}`,
        product_quantities: '1', sku_id: skuUid(), product_prices: '999',
      });
      expect(res.status).toBe(204);
    });

    test('purchase with explicit event_time @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildPurchaseParams({ event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('purchase with event_source online @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildPurchaseParams({ event_source: 'online', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('purchase with event_source offline @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildPurchaseParams({ event_source: 'offline', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Business Logic - Multi-SKU Purchase', () => {
    test('multi-SKU purchase with pipe-separated values @business-logic', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildMultiSkuPurchaseParams() as any);
      expect(res.status).toBe(204);
    });

    test('purchase with 3 SKUs pipe-separated @business-logic', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildPurchaseParams({
        product_quantities: '1|2|1',
        sku_id: `${skuUid()}|${skuUid()}|${skuUid()}`,
        product_prices: '500|300|800',
        sales: '1900',
        event_time: String(Date.now()),
      }) as any);
      expect(res.status).toBe(204);
    });

    test('purchase sales without currency symbol @business-logic', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildPurchaseParams({ sales: '5999', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('unique order ID per purchase @business-logic', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildPurchaseParams({ item_identifier: `ORD_UNIQUE_${Date.now()}`, event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Boundary Testing - Optional Fields', () => {
    const OPTS = { event_time: String(Date.now()) };

    test('os_name variants @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      for (const os of ['Android', 'iOS', 'Desktop', 'm_web'] as const) {
        const res = await testCache.call(`evt:pur-os-${os}`, () =>
          api.purchase(buildPurchaseParams({ os_name: os, ...OPTS }) as any),
        );
        expect(res.status).toBe(204);
      }
    });

    test('supports seller_id @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildPurchaseParams({ seller_id: 'seller_001', ...OPTS }) as any);
      expect(res.status).toBe(204);
    });

    test('supports store_id @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildPurchaseParams({ store_id: 'store_001', ...OPTS }) as any);
      expect(res.status).toBe(204);
    });

    test('supports os_version @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildPurchaseParams({ os_version: '14.0', ...OPTS }) as any);
      expect(res.status).toBe(204);
    });

    test('supports advertising_id @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildPurchaseParams({ advertising_id: 'adv_12345', os_name: 'Android', ...OPTS }) as any);
      expect(res.status).toBe(204);
    });

    test('supports network @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildPurchaseParams({ network: 'google', ...OPTS }) as any);
      expect(res.status).toBe(204);
    });

    test('all optional fields populated @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildPurchaseParams({
        seller_id: 'seller_001', store_id: 'store_001', os_name: 'Desktop', os_version: '4.0.0',
        advertising_id: 'gaid_full', event_source: 'online', network: 'network_full',
        ...OPTS,
      }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Negative Testing', () => {
    test('missing sales — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildPurchaseParams() } as any;
      delete p.sales;
      const res = await api.purchase(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing item_identifier — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildPurchaseParams() } as any;
      delete p.item_identifier;
      const res = await api.purchase(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing sku_id — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildPurchaseParams() } as any;
      delete p.sku_id;
      const res = await api.purchase(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing client_id — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildPurchaseParams() } as any;
      delete p.client_id;
      const res = await api.purchase(p);
      expect(res.status).toBeLessThan(500);
    });

    test('sales with currency symbol — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.purchase(buildPurchaseParams({ sales: '\u20B91,999', event_time: String(Date.now()) }) as any);
      expect(res.status).toBeLessThan(500);
    });
  });

  test.describe('Performance @performance', () => {
    test('single purchase responds within 15s', async ({ request }) => {
      const api = new EventsApi(request);
      const start = Date.now();
      await api.purchase(buildPurchaseParams({ event_time: String(Date.now()) }) as any);
      expect(Date.now() - start).toBeLessThan(15000);
    });

    test('multi-SKU purchase responds within 15s', async ({ request }) => {
      const api = new EventsApi(request);
      const start = Date.now();
      await api.purchase(buildMultiSkuPurchaseParams() as any);
      expect(Date.now() - start).toBeLessThan(15000);
    });
  });
});
