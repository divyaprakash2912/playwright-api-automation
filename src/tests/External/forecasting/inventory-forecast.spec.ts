import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { ForecastingApi } from '@/api/forecasting/ForecastingApi';
import { buildInventoryForecastPayload, buildInventoryDetails } from '@/factories/ForecastingFactory';
import '@/data/schemas/registry';

let basicResponse: ApiResponse;
let multiInventoryResponse: ApiResponse;

test.describe('POST /forecast/v1/sponsored_display/inventory @regression @forecasting', () => {
  test.beforeAll(async ({ request }) => {
    const api = new ForecastingApi(request);

    const [basic, multi] = await Promise.all([
      testCache.call('fc:inv-basic', () =>
        api.inventoryForecast(buildInventoryForecastPayload()),
      ),
      testCache.call('fc:inv-multi', () =>
        api.inventoryForecast(buildInventoryForecastPayload({
          inventory_details: [
            buildInventoryDetails({ inventory_type: 'PRODUCT_PAGE' }),
            buildInventoryDetails({ inventory_type: 'SEARCH_RESULTS' }),
          ],
        })),
      ),
    ]);
    basicResponse = basic;
    multiInventoryResponse = multi;
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Happy Path', () => {
    test('returns 200 and matches inventoryForecast schema', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(basicResponse, 200, 'inventoryForecast');
    });

    test('response includes forecasts array with confidence scores', { tag: ['@contract'] }, () => {
      const body = basicResponse.body as Record<string, unknown>;
      expect(Array.isArray(body.forecasts)).toBe(true);
      expect((body.forecasts as unknown[]).length).toBeGreaterThan(0);
      for (const f of body.forecasts as Record<string, unknown>[]) {
        expect(typeof f.confidence_score).toBe('number');
        expect(Number(f.confidence_score)).toBeGreaterThanOrEqual(0);
        expect(Number(f.confidence_score)).toBeLessThanOrEqual(100);
      }
    });

    test('includes estimated impressions and spend per forecast', { tag: ['@contract'] }, () => {
      const body = basicResponse.body as Record<string, unknown>;
      for (const f of body.forecasts as Record<string, unknown>[]) {
        expect(typeof f.estimated_impressions).toBe('number');
        expect(typeof f.estimated_spend).toBe('number');
        expect(Number(f.estimated_impressions)).toBeGreaterThanOrEqual(0);
        expect(Number(f.estimated_spend)).toBeGreaterThanOrEqual(0);
      }
    });

    test('supports multiple inventories in single request', { tag: ['@contract'] }, () => {
      expect(multiInventoryResponse.status).toBe(200);
      const body = multiInventoryResponse.body as Record<string, unknown>;
      expect((body.forecasts as unknown[]).length).toBe(2);
    });

    test('includes optional daily breakdown per forecast', { tag: ['@contract'] }, () => {
      const body = basicResponse.body as Record<string, unknown>;
      for (const f of body.forecasts as Record<string, unknown>[]) {
        if (f.daily_breakdown) {
          expect(Array.isArray(f.daily_breakdown)).toBe(true);
          for (const d of f.daily_breakdown as Record<string, unknown>[]) {
            expect(d.date).toBeDefined();
            expect(typeof d.impressions).toBe('number');
          }
        }
      }
    });

    test('includes request_id for tracking', { tag: ['@contract'] }, () => {
      const body = basicResponse.body as Record<string, unknown>;
      expect(body.request_id).toBeTruthy();
      expect(typeof body.request_id).toBe('string');
    });

    test('content-type header is JSON', { tag: ['@contract'] }, () => {
      expect(basicResponse.headers['content-type']).toContain('application/json');
    });

    test('response returns 200 OK @performance', () => {
      expect(basicResponse.status).toBe(200);
    });
  });

  test.describe('Negative - Validation Errors @regression @forecasting', () => {
    test('rejects missing inventory_details', async ({ request }) => {
      const api = new ForecastingApi(request);
      const payload = { ...buildInventoryForecastPayload() } as any;
      delete payload.inventory_details;
      const res = await api.inventoryForecast(payload);
      expect([400, 422]).toContain(res.status);
    });

    test('rejects missing start_date', async ({ request }) => {
      const api = new ForecastingApi(request);
      const payload = { ...buildInventoryForecastPayload() } as any;
      delete payload.start_date;
      const res = await api.inventoryForecast(payload);
      expect([400, 422]).toContain(res.status);
    });

    test('rejects missing end_date', async ({ request }) => {
      const api = new ForecastingApi(request);
      const payload = { ...buildInventoryForecastPayload() } as any;
      delete payload.end_date;
      const res = await api.inventoryForecast(payload);
      expect([400, 422]).toContain(res.status);
    });

    test('rejects start_date after end_date', async ({ request }) => {
      const api = new ForecastingApi(request);
      const payload = buildInventoryForecastPayload({
        start_date: '2026-12-01',
        end_date: '2026-01-01',
      });
      const res = await api.inventoryForecast(payload);
      expect([400, 422]).toContain(res.status);
    });

    test('rejects invalid inventory_type', async ({ request }) => {
      const api = new ForecastingApi(request);
      const payload = buildInventoryForecastPayload({
        inventory_details: [
          buildInventoryDetails({ inventory_type: 'INVALID_TYPE' as any }),
        ],
      });
      const res = await api.inventoryForecast(payload);
      expect([400, 422]).toContain(res.status);
    });

    test('rejects negative current_impressions', async ({ request }) => {
      const api = new ForecastingApi(request);
      const payload = buildInventoryForecastPayload({
        inventory_details: [buildInventoryDetails({ current_impressions: -100 })],
      });
      const res = await api.inventoryForecast(payload);
      expect([400, 422]).toContain(res.status);
    });

    test('rejects negative current_spend', async ({ request }) => {
      const api = new ForecastingApi(request);
      const payload = buildInventoryForecastPayload({
        inventory_details: [buildInventoryDetails({ current_spend: -50 })],
      });
      const res = await api.inventoryForecast(payload);
      expect([400, 422]).toContain(res.status);
    });

    test('rejects empty inventory_details array', async ({ request }) => {
      const api = new ForecastingApi(request);
      const payload = buildInventoryForecastPayload({ inventory_details: [] });
      const res = await api.inventoryForecast(payload);
      expect([400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative - Authorization @security', () => {
    test('rejects missing auth header', async ({ request }) => {
      const payload = buildInventoryForecastPayload();
      const url = `${process.env['BASE_URL'] ?? ''}/forecast/v1/sponsored_display/inventory`;
      const res = await request.post(url, {
        headers: { 'Content-Type': 'application/json' },
        data: payload,
      });
      expect([401, 403]).toContain(res.status());
    });

    test('rejects invalid token', async ({ request }) => {
      const payload = buildInventoryForecastPayload();
      const url = `${process.env['BASE_URL'] ?? ''}/forecast/v1/sponsored_display/inventory`;
      const res = await request.post(url, {
        headers: { 'Content-Type': 'application/json', 'x-token': 'invalid_token_123' },
        data: payload,
      });
      expect([401, 403]).toContain(res.status());
    });
  });

  test.describe('Edge Cases @regression @forecasting', () => {
    test('handles large forecast period (1 year)', async ({ request }) => {
      const api = new ForecastingApi(request);
      const payload = buildInventoryForecastPayload({
        start_date: '2026-01-01',
        end_date: '2026-12-31',
      });
      const res = await api.inventoryForecast(payload);
      expect([200, 202]).toContain(res.status);
    });
  });
});
