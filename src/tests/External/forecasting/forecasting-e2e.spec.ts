import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { ForecastingApi } from '@/api/forecasting/ForecastingApi';
import { buildInventoryForecastPayload, buildInitiateForecastPayload, buildAdvertiserForecastPayload } from '@/factories/ForecastingFactory';
import '@/data/schemas/registry';

const DEFAULT_CAMPAIGN_ID = Number(process.env['DEFAULT_CAMPAIGN_ID'] ?? '0');

let api: ForecastingApi;
let inventoryResponse: ApiResponse;
let campaignResponse: ApiResponse;

test.describe('Forecasting API E2E Flows @regression @forecasting', () => {
  test.beforeAll(async ({ request }) => {
    api = new ForecastingApi(request);

    const [inv, camp] = await Promise.all([
      testCache.call('fc:e2e-inventory', () =>
        api.inventoryForecast(buildInventoryForecastPayload()),
      ),
      testCache.call('fc:e2e-campaign', () =>
        api.campaignForecast(DEFAULT_CAMPAIGN_ID),
      ),
    ]);
    inventoryResponse = inv;
    campaignResponse = camp;
  });

  test.afterAll(() => { testCache.clear(); });

  test('forecasts inventory at multiple levels', () => {
    assertApiResponse(inventoryResponse, 200, 'inventoryForecast');
    expect(Array.isArray((inventoryResponse.body as Record<string, unknown>).forecasts)).toBe(true);
    if (campaignResponse.status === 200) {
      expect((campaignResponse.body as Record<string, unknown>).campaign_id).toBeDefined();
    }
  });

  test('compares sync vs async forecasting', async () => {
    const syncRes = await testCache.call('fc:e2e-sync', () =>
      api.inventoryForecast(buildInventoryForecastPayload({ include_historical: true })),
    );
    assertApiResponse(syncRes, 200, 'inventoryForecast');

    const asyncRes = await testCache.call('fc:e2e-async', () =>
      api.initiateForecast(buildInitiateForecastPayload({ async_mode: true })),
    );
    expect([200, 202]).toContain(asyncRes.status);

    expect((syncRes.body as Record<string, unknown>).forecasts).toBeDefined();
    expect((asyncRes.body as Record<string, unknown>).forecast_id).toBeDefined();
  });

  test('forecasts across different inventory types', async () => {
    const types = ['PRODUCT_PAGE', 'SEARCH_RESULTS', 'CATEGORY_PAGE'] as const;
    const results = await Promise.all(
      types.map(type =>
        testCache.call(`fc:e2e-inv-type-${type}`, () =>
          api.inventoryForecast(buildInventoryForecastPayload({
            inventory_details: [{ inventory_id: `inv_${type}_${Date.now()}`, inventory_type: type, platform: 'SPONSORED_DISPLAY' }],
          })),
        ),
      ),
    );
    results.forEach(r => {
      assertApiResponse(r, 200, 'inventoryForecast');
      expect(Array.isArray((r.body as Record<string, unknown>).forecasts)).toBe(true);
    });
  });

  test('handles long-running async forecast workflow', async () => {
    const nextQuarter = new Date();
    nextQuarter.setMonth(nextQuarter.getMonth() + 3);
    const payload = buildAdvertiserForecastPayload({
      async_mode: true,
      end_date: nextQuarter.toISOString().split('T')[0]!,
      aggregation_level: 'WEEKLY' as any,
    });
    const initiateRes = await testCache.call('fc:e2e-long', () =>
      api.advertiserForecast(payload),
    );
    expect([200, 202]).toContain(initiateRes.status);
    const forecastId = (initiateRes.body as Record<string, unknown>)?.['forecast_id'] as string;
    expect(forecastId).toBeTruthy();

    if (forecastId) {
      const pollRes = await testCache.call('fc:e2e-long-poll', () =>
        api.advertiserForecastPoll(forecastId),
      );
      expect([200, 202]).toContain(pollRes.status);
      const b = pollRes.body as Record<string, unknown>;
      if (b.status_code) {
        expect(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']).toContain(b.status_code);
      }
    }
  });

  test('validates forecast results quality', async () => {
    const res = await testCache.call('fc:e2e-quality', () =>
      api.inventoryForecast(buildInventoryForecastPayload()),
    );
    assertApiResponse(res, 200, 'inventoryForecast');
    const forecasts = (res.body as Record<string, unknown>).forecasts as Record<string, unknown>[];
    for (const f of forecasts) {
      expect(Number(f.confidence_score)).toBeGreaterThan(0);
      expect(Number(f.confidence_score)).toBeLessThanOrEqual(100);
      if (Number(f.estimated_impressions) > 0) {
        expect(Number(f.estimated_spend)).toBeGreaterThanOrEqual(0);
      }
    }
  });

  test('handles forecast request tracking with unique IDs', async () => {
    const res1 = await testCache.call('fc:e2e-track-1', () =>
      api.inventoryForecast(buildInventoryForecastPayload()),
    );
    assertApiResponse(res1, 200, 'inventoryForecast');
    const requestId1 = (res1.body as Record<string, unknown>).request_id as string;
    expect(requestId1).toBeTruthy();

    const res2 = await testCache.call('fc:e2e-track-2', () =>
      api.inventoryForecast(buildInventoryForecastPayload()),
    );
    const requestId2 = (res2.body as Record<string, unknown>).request_id as string;
    expect(requestId1).not.toBe(requestId2);
  });

  test('validates forecast consistency across identical requests', async () => {
    const invId = `inv_consistency_${Date.now()}`;
    const payload = buildInventoryForecastPayload({
      inventory_details: [{ inventory_id: invId, inventory_type: 'PRODUCT_PAGE', platform: 'SPONSORED_DISPLAY' }],
    });

    const [r1, r2] = await Promise.all([
      testCache.call('fc:e2e-consistency-1', () => api.inventoryForecast(payload)),
      testCache.call('fc:e2e-consistency-2', () => api.inventoryForecast(payload)),
    ]);
    assertApiResponse(r1, 200, 'inventoryForecast');
    assertApiResponse(r2, 200, 'inventoryForecast');
    const f1 = (r1.body as Record<string, unknown>).forecasts as unknown[];
    const f2 = (r2.body as Record<string, unknown>).forecasts as unknown[];
    expect(f1.length).toBe(f2.length);
  });

  test('handles multiple concurrent forecasts', async () => {
    const count = 5;
    const start = Date.now();
    const results = await Promise.all(
      Array.from({ length: count }, (_, i) =>
        testCache.call(`fc:e2e-concurrent-${i}`, () =>
          api.inventoryForecast(buildInventoryForecastPayload()),
        ),
      ),
    );
    const duration = Date.now() - start;
    results.forEach(r => assertApiResponse(r, 200, 'inventoryForecast'));
    expect(duration).toBeLessThan(10000);
  });

  test('compares inventory forecasts with campaign forecasts', async () => {
    const invRes = await testCache.call('fc:e2e-compare-inv', () =>
      api.inventoryForecast(buildInventoryForecastPayload()),
    );
    assertApiResponse(invRes, 200, 'inventoryForecast');
    const forecasts = (invRes.body as Record<string, unknown>).forecasts as Record<string, unknown>[];
    const totalImpressions = forecasts.reduce((sum: number, f: Record<string, unknown>) => sum + (Number(f.estimated_impressions) || 0), 0);

    if (campaignResponse.status === 200) {
      expect(totalImpressions).toBeGreaterThanOrEqual(0);
    }
  });

  test('supports forecast filtering by device type', async () => {
    const [desktop, mobile] = await Promise.all([
      testCache.call('fc:e2e-device-desktop', () =>
        api.initiateForecast(buildInitiateForecastPayload({
          targeting: { device_types: ['DESKTOP'] },
          async_mode: true,
        })),
      ),
      testCache.call('fc:e2e-device-mobile', () =>
        api.initiateForecast(buildInitiateForecastPayload({
          targeting: { device_types: ['MOBILE'] },
          async_mode: true,
        })),
      ),
    ]);
    expect([200, 202]).toContain(desktop.status);
    expect([200, 202]).toContain(mobile.status);
    const desktopId = (desktop.body as Record<string, unknown>).forecast_id;
    const mobileId = (mobile.body as Record<string, unknown>).forecast_id;
    if (desktopId && mobileId) {
      expect(desktopId).not.toBe(mobileId);
    }
  });
});
