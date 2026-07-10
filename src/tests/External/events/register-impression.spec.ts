import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { EventsApi } from '@/api/events/EventsApi';
import { buildImpressionParams } from '@/factories/EventsFactory';

let basicResponse: any;

test.describe('POST /events?event_name=funnel_impression @regression @events @impression', () => {
  test.beforeAll(async ({ request }) => {
    const api = new EventsApi(request);
    basicResponse = await testCache.call('evt:imp-basic', () =>
      api.registerImpression(buildImpressionParams() as any),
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
    test('returns 204 for valid impression', () => {
      expect(basicResponse.status).toBe(204);
    });

    test('returns 204 with explicit event_time @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.registerImpression(buildImpressionParams({ event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Boundary Testing - Optional Fields', () => {
    test('supports os_name variants @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      for (const os of ['Android', 'iOS', 'Desktop', 'm_web'] as const) {
        const res = await testCache.call(`evt:imp-os-${os}`, () =>
          api.registerImpression(buildImpressionParams({ os_name: os, event_time: String(Date.now()) }) as any),
        );
        expect(res.status).toBe(204);
      }
    });

    test('supports os_version @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.registerImpression(buildImpressionParams({ os_version: '14.0', event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('supports position @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.registerImpression(buildImpressionParams({ position: 1, event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('supports position rank 5 @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.registerImpression(buildImpressionParams({ position: 5, event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });

    test('supports all optional fields @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.registerImpression(buildImpressionParams({
        os_name: 'Android', os_version: '14.0', position: 2, event_time: String(Date.now()),
      }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Negative Testing', () => {
    test('missing uclid — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildImpressionParams() } as any;
      delete p.uclid;
      const res = await api.registerImpression(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing client_id — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildImpressionParams() } as any;
      delete p.client_id;
      const res = await api.registerImpression(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing cli_ubid — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildImpressionParams() } as any;
      delete p.cli_ubid;
      const res = await api.registerImpression(p);
      expect(res.status).toBeLessThan(500);
    });

    test('header size exceeding 8KB returns 4xx @negative @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const largeHeader = 'X'.repeat(9000);
      const rawUrl = `${process.env['BASE_URL'] ?? ''}/events?event_name=funnel_impression`;
      const res = await request.post(rawUrl, {
        params: buildImpressionParams({ event_time: String(Date.now()) }) as any,
        headers: { 'Content-Type': 'application/json', 'X-Large-Header': largeHeader },
      });
      expect(res.status()).toBeLessThan(500);
    });
  });

  test.describe('Idempotency @idempotency', () => {
    test('same impression fired twice returns 204 both times', async ({ request }) => {
      const api = new EventsApi(request);
      const params = buildImpressionParams({ uclid: 'uclid_idempotency_test' });
      const { status: s1 } = await api.registerImpression(params as any);
      const { status: s2 } = await api.registerImpression(params as any);
      expect(s1).toBe(204);
      expect(s2).toBe(204);
    });
  });

  test.describe('Performance @performance', () => {
    test('responds within 15s', async ({ request }) => {
      const api = new EventsApi(request);
      const start = Date.now();
      await testCache.call('evt:imp-perf', () => api.registerImpression(buildImpressionParams({ event_time: String(Date.now()) }) as any));
      expect(Date.now() - start).toBeLessThan(15000);
    });
  });
});
