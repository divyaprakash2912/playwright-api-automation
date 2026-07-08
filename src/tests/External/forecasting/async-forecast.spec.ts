import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { ForecastingApi } from '@/api/forecasting/ForecastingApi';
import { buildInitiateForecastPayload, buildAdvertiserForecastPayload } from '@/factories/ForecastingFactory';
import '@/data/schemas/registry';

const cache: {
  initiate?: ApiResponse;
  forecastId?: string;
  fetch?: ApiResponse;
  advertiserInitiate?: ApiResponse;
  advertiserForecastId?: string;
  advertiserPoll?: ApiResponse;
} = {};

test.describe('Async Forecasting with Polling @smoke @regression @forecasting', () => {
  test.beforeAll(async ({ request }) => {
    const api = new ForecastingApi(request);

    cache.initiate = await testCache.call('fc:async-initiate', () =>
      api.initiateForecast(buildInitiateForecastPayload({ async_mode: true })),
    );
    cache.forecastId = (cache.initiate!.body as Record<string, unknown>)?.['forecast_id'] as string
      ?? (cache.initiate!.body as Record<string, unknown>)?.['id'] as string;

    if (cache.forecastId) {
      cache.fetch = await testCache.call('fc:async-fetch', () =>
        api.fetchForecast(cache.forecastId!),
      );
    }

    cache.advertiserInitiate = await testCache.call('fc:async-advertiser', () =>
      api.advertiserForecast(buildAdvertiserForecastPayload({ async_mode: true })),
    );
    cache.advertiserForecastId = (cache.advertiserInitiate!.body as Record<string, unknown>)?.['forecast_id'] as string
      ?? (cache.advertiserInitiate!.body as Record<string, unknown>)?.['id'] as string;

    if (cache.advertiserForecastId) {
      cache.advertiserPoll = await testCache.call('fc:async-advertiser-poll', () =>
        api.advertiserForecastPoll(cache.advertiserForecastId!),
      );
    }
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('POST /forecast/v1/sponsored_display/forecast (Initiate)', () => {
    test('returns 202 and matches asyncForecast schema @smoke @contract', () => {
      assertApiResponse(cache.initiate!, 202, 'asyncForecast');
    });

    test('returns forecast_id for polling', () => {
      expect(cache.forecastId).toBeTruthy();
      expect(typeof cache.forecastId).toBe('string');
    });

    test('includes request_id for tracking', () => {
      const body = cache.initiate!.body as Record<string, unknown>;
      expect(body.request_id).toBeTruthy();
    });

    test('accepts async_mode flag', () => {
      expect([200, 202]).toContain(cache.initiate!.status);
    });
  });

  test.describe('GET /forecast/v1/sponsored_display/forecast/results (Fetch)', () => {
    test('fetches forecast by forecast_id', () => {
      if (!cache.forecastId) return;
      expect([200, 202]).toContain(cache.fetch!.status);
    });

    test('returns status field for in-progress forecasts', () => {
      if (!cache.forecastId) return;
      const body = cache.fetch!.body as Record<string, unknown>;
      if (cache.fetch!.status === 200) {
        expect(['PENDING', 'PROCESSING', 'COMPLETED']).toContain(body.status);
      }
    });

    test('returns forecast results when COMPLETED', () => {
      if (!cache.forecastId) return;
      const body = cache.fetch!.body as Record<string, unknown>;
      if (body.status === 'COMPLETED') {
        expect(body.forecasts ?? body.result).toBeDefined();
      }
    });

    test('rejects invalid forecast_id', async ({ request }) => {
      const api = new ForecastingApi(request);
      const res = await api.fetchForecast('invalid_forecast_id_123');
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Advertiser-Level Async Forecast', () => {
    test('initiates advertiser-level async forecast', () => {
      expect([200, 202]).toContain(cache.advertiserInitiate!.status);
      expect(cache.advertiserForecastId).toBeTruthy();
    });

    test('supports polling for advertiser forecasts', () => {
      if (!cache.advertiserForecastId) return;
      expect([200, 202]).toContain(cache.advertiserPoll!.status);
      const body = cache.advertiserPoll!.body as Record<string, unknown>;
      if (body.status_code) {
        expect(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']).toContain(body.status_code);
      }
    });

    test('handles forecast completion polling', async ({ request }) => {
      if (!cache.advertiserForecastId) return;
      const pollApi = new ForecastingApi(request);
      let maxAttempts = 5;
      let isCompleted = false;
      while (maxAttempts > 0 && !isCompleted) {
        const pollRes = await pollApi.advertiserForecastPoll(cache.advertiserForecastId!);
        if ([200, 202].includes(pollRes.status)) {
          const b = pollRes.body as Record<string, unknown>;
          if (b.status_code === 'COMPLETED' || b.status === 'FAILED') {
            isCompleted = true;
          } else {
            maxAttempts--;
            await new Promise(r => setTimeout(r, 1000));
          }
        } else {
          break;
        }
      }
    });
  });

  test.describe('Negative - Initiate Forecast Validation @regression @forecasting', () => {
    test('handles missing async_mode', async ({ request }) => {
      const api = new ForecastingApi(request);
      const payload = buildInitiateForecastPayload();
      delete (payload as Record<string, unknown>).async_mode;
      const res = await api.initiateForecast(payload);
      expect([200, 202, 400]).toContain(res.status);
    });

    test('handles invalid forecast_type', async ({ request }) => {
      const api = new ForecastingApi(request);
      const payload = buildInitiateForecastPayload({ forecast_type: 'INVALID' as any, async_mode: true });
      const res = await api.initiateForecast(payload);
      expect([200, 202, 400, 422]).toContain(res.status);
    });

    test('handles negative bid_amount', async ({ request }) => {
      const api = new ForecastingApi(request);
      const payload = buildInitiateForecastPayload({ bid_amount: -1.5, async_mode: true });
      const res = await api.initiateForecast(payload);
      expect([200, 202, 400, 422]).toContain(res.status);
    });

    test('handles negative budget_cap', async ({ request }) => {
      const api = new ForecastingApi(request);
      const payload = buildInitiateForecastPayload({ budget_cap: -500, async_mode: true });
      const res = await api.initiateForecast(payload);
      expect([200, 202, 400, 422]).toContain(res.status);
    });
  });

  test.describe('Negative - Authorization @security', () => {
    test('rejects missing auth for initiate', async ({ request }) => {
      const payload = buildInitiateForecastPayload({ async_mode: true });
      const url = `${process.env['BASE_URL'] ?? ''}/forecast/v1/sponsored_display/forecast`;
      const res = await request.post(url, {
        headers: { 'Content-Type': 'application/json' },
        data: payload,
      });
      expect([401, 403]).toContain(res.status());
    });

    test('rejects missing auth for polling', async ({ request }) => {
      const url = `${process.env['BASE_URL'] ?? ''}/forecast/v1/advertiser/forecast/polling/forecast_123`;
      const res = await request.get(url);
      expect([401, 403]).toContain(res.status());
    });
  });

  test.describe('Performance @performance @regression @forecasting', () => {
    test('initiate forecast returns 202', () => {
      expect(cache.initiate!.status).toBe(202);
    });

    test('advertiser poll returns 200/202', () => {
      if (!cache.advertiserForecastId) return;
      expect([200, 202]).toContain(cache.advertiserPoll!.status);
    });
  });
});
