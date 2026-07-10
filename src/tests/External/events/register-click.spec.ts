import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { EventsApi } from '@/api/events/EventsApi';
import { buildClickParams, buildOffsiteClickParams } from '@/factories/EventsFactory';

let clickResponse: any;

test.describe('GET /aclick @regression @events @click', () => {
  test.beforeAll(async ({ request }) => {
    const api = new EventsApi(request);
    clickResponse = await testCache.call('evt:click-basic', () =>
      api.registerClick(buildClickParams() as any),
    );
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Contract Validation', () => {
    test('returns 204 No Content', { tag: ['@contract', '@smoke', '@sanity'] }, () => {
      expect(clickResponse.status).toBe(204);
    });

    test('response body is empty on success', { tag: ['@contract'] }, () => {
      expect(clickResponse.body === null || JSON.stringify(clickResponse.body) === '{}').toBeTruthy();
    });

    test('no authentication required', { tag: ['@contract', '@security'] }, () => {
      expect(clickResponse.status).not.toBe(401);
      expect(clickResponse.status).not.toBe(403);
    });
  });

  test.describe('Happy Path - Register Ad Click', () => {
    test('click with required fields only @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.registerClick({
        client_id: '303',
        cli_ubid: `shopper_${Date.now()}`,
        uclid: 'uclid_click_001',
      });
      expect(res.status).toBe(204);
    });

    test('click with explicit event_time @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.registerClick(buildClickParams({ event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Negative Testing - Register Ad Click', () => {
    test('missing uclid — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildClickParams() } as any;
      delete p.uclid;
      const res = await api.registerClick(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing client_id — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildClickParams() } as any;
      delete p.client_id;
      const res = await api.registerClick(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing cli_ubid — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildClickParams() } as any;
      delete p.cli_ubid;
      const res = await api.registerClick(p);
      expect(res.status).toBeLessThan(500);
    });
  });

  test.describe('Happy Path - Offsite Click', () => {
    test('offsite click with required fields only', { tag: ['@functional', '@smoke', '@sanity'] }, async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.registerOffsiteClick({
        atag: 'atag_001', asvt: 'asvt_token_001', seller_id: 'seller_test_001', client_id: '303',
      });
      expect(res.status).toBe(204);
    });

    test('offsite click with Google Click ID (gclid) @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.registerOffsiteClick(buildOffsiteClickParams({ gclid: 'gclid_test_12345' }) as any);
      expect(res.status).toBe(204);
    });

    test('offsite click with Facebook Click ID (fbclid) @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.registerOffsiteClick(buildOffsiteClickParams({ fbclid: 'fbclid_test_abc123' }) as any);
      expect(res.status).toBe(204);
    });

    test('offsite click with UTM parameters @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.registerOffsiteClick(buildOffsiteClickParams({ utm_source: 'facebook', utm_campaign: 'summer_sale' }) as any);
      expect(res.status).toBe(204);
    });

    test('offsite click with all optional fields @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.registerOffsiteClick(buildOffsiteClickParams({
        event_time: String(Date.now()), gclid: 'gclid_full', fbclid: 'fbclid_full',
        utm_source: 'google', utm_campaign: 'campaign',
      }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Negative Testing - Offsite Click', () => {
    test('offsite missing atag — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildOffsiteClickParams() } as any;
      delete p.atag;
      const res = await api.registerOffsiteClick(p);
      expect(res.status).toBeLessThan(500);
    });

    test('offsite missing asvt — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildOffsiteClickParams() } as any;
      delete p.asvt;
      const res = await api.registerOffsiteClick(p);
      expect(res.status).toBeLessThan(500);
    });

    test('offsite missing seller_id — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildOffsiteClickParams() } as any;
      delete p.seller_id;
      const res = await api.registerOffsiteClick(p);
      expect(res.status).toBeLessThan(500);
    });
  });

  test.describe('Performance @performance', () => {
    test('click responds within 15s', async ({ request }) => {
      const api = new EventsApi(request);
      const start = Date.now();
      await testCache.call('evt:click-perf', () => api.registerClick(buildClickParams() as any));
      expect(Date.now() - start).toBeLessThan(15000);
    });

    test('offsite click responds within 15s', async ({ request }) => {
      const api = new EventsApi(request);
      const start = Date.now();
      await testCache.call('evt:click-offsite-perf', () => api.registerOffsiteClick(buildOffsiteClickParams() as any));
      expect(Date.now() - start).toBeLessThan(15000);
    });
  });
});
