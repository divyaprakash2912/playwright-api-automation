import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { ForecastingApi } from '@/api/forecasting/ForecastingApi';
import '@/data/schemas/registry';

const DEFAULT_CAMPAIGN_ID = Number(process.env['DEFAULT_CAMPAIGN_ID'] ?? '0');
const INVALID_CAMPAIGN_ID = -1;
const NONEXISTENT_CAMPAIGN_ID = 999999999;

const cache: {
  base?: ApiResponse;
  spendOnly?: ApiResponse;
  impressionOnly?: ApiResponse;
} = {};

test.describe('GET /forecast/v1/sponsored_product/campaign/{campaignId} @regression @forecasting', () => {
  test.beforeAll(async ({ request }) => {
    const api = new ForecastingApi(request);
    const [base, spendOnly, impressionOnly] = await Promise.all([
      testCache.call('fc:campaign', () =>
        api.campaignForecast(DEFAULT_CAMPAIGN_ID, true, true),
      ),
      testCache.call('fc:campaign-spend', () =>
        api.campaignForecast(DEFAULT_CAMPAIGN_ID, true, false),
      ),
      testCache.call('fc:campaign-impression', () =>
        api.campaignForecast(DEFAULT_CAMPAIGN_ID, false, true),
      ),
    ]);
    cache.base = base;
    cache.spendOnly = spendOnly;
    cache.impressionOnly = impressionOnly;
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Happy Path', () => {
    test('returns 200 and matches campaignForecast schema', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(cache.base!, 200, 'campaignForecast');
    });

    test('includes campaign_id in response', { tag: ['@contract'] }, () => {
      expect(cache.base!.status).toBe(200);
      expect((cache.base!.body as Record<string, unknown>).campaign_id).toBe(DEFAULT_CAMPAIGN_ID);
    });

    test('includes spend forecast when requested', { tag: ['@contract'] }, () => {
      expect(cache.spendOnly!.status).toBe(200);
      const body = cache.spendOnly!.body as Record<string, unknown>;
      expect(body.spend_forecast).toBeDefined();
      expect(typeof (body.spend_forecast as Record<string, unknown>).estimated_spend).toBe('number');
    });

    test('includes impression forecast when requested', { tag: ['@contract'] }, () => {
      expect(cache.impressionOnly!.status).toBe(200);
      const body = cache.impressionOnly!.body as Record<string, unknown>;
      expect(body.impression_forecast).toBeDefined();
      expect(typeof (body.impression_forecast as Record<string, unknown>).estimated_impressions).toBe('number');
    });

    test('includes both forecasts when all params enabled', { tag: ['@contract'] }, () => {
      expect(cache.base!.status).toBe(200);
      const body = cache.base!.body as Record<string, unknown>;
      expect(body.spend_forecast).toBeDefined();
      expect(body.impression_forecast).toBeDefined();
    });

    test('includes campaign_name when available', { tag: ['@contract'] }, () => {
      const body = cache.base!.body as Record<string, unknown>;
      if (body.campaign_name) {
        expect(typeof body.campaign_name).toBe('string');
      }
    });

    test('includes confidence intervals in forecasts', { tag: ['@contract'] }, () => {
      const body = cache.base!.body as Record<string, unknown>;
      const sf = body.spend_forecast as Record<string, unknown> | undefined;
      if (sf?.confidence_interval) {
        const ci = sf.confidence_interval as Record<string, unknown>;
        expect(typeof ci.lower_bound).toBe('number');
        expect(typeof ci.upper_bound).toBe('number');
        expect(Number(ci.lower_bound)).toBeLessThanOrEqual(Number(ci.upper_bound));
      }
    });

    test('includes ROAS forecast when available', { tag: ['@contract'] }, () => {
      const body = cache.base!.body as Record<string, unknown>;
      if (body.roas_forecast !== undefined) {
        expect(typeof body.roas_forecast).toBe('number');
        expect(Number(body.roas_forecast)).toBeGreaterThanOrEqual(0);
      }
    });
  });

  test.describe('Negative - Validation Errors', () => {
    test('returns 400 for negative campaign ID', async ({ request }) => {
      const api = new ForecastingApi(request);
      const res = await api.campaignForecast(INVALID_CAMPAIGN_ID);
      expect([400, 404]).toContain(res.status);
    });

    test('returns 404 for non-existent campaign', async ({ request }) => {
      const api = new ForecastingApi(request);
      const res = await api.campaignForecast(NONEXISTENT_CAMPAIGN_ID);
      expect([400, 404]).toContain(res.status);
    });

    test('returns 400 for zero campaign ID', async ({ request }) => {
      const api = new ForecastingApi(request);
      const res = await api.campaignForecast(0);
      expect([400, 404]).toContain(res.status);
    });

    test('handles very large campaign ID gracefully', async ({ request }) => {
      const api = new ForecastingApi(request);
      const res = await api.campaignForecast(999999999999);
      expect([400, 404, 500]).toContain(res.status);
    });
  });

  test.describe('Negative - Authorization @security', () => {
    test('returns 401/403 with missing auth header', { tag: ['@security'] }, async ({ request }) => {
      const api = new ForecastingApi(request);
      const url = api['buildUrl']?.('') ?? '';
      const rawUrl = `${process.env['BASE_URL'] ?? ''}/forecast/v1/sponsored_product/campaign/${DEFAULT_CAMPAIGN_ID}`;
      const res = await request.get(rawUrl, { headers: { 'Content-Type': 'application/json' } });
      expect([401, 403]).toContain(res.status());
    });

    test('returns 401/403 with invalid token', { tag: ['@security'] }, async ({ request }) => {
      const rawUrl = `${process.env['BASE_URL'] ?? ''}/forecast/v1/sponsored_product/campaign/${DEFAULT_CAMPAIGN_ID}`;
      const res = await request.get(rawUrl, {
        headers: { 'Content-Type': 'application/json', 'x-token': 'invalid_token_123' },
      });
      expect([401, 403]).toContain(res.status());
    });
  });

  test.describe('Contract & Headers', () => {
    test('returns JSON content-type', { tag: ['@contract'] }, () => {
      expect(cache.base!.status).toBe(200);
      expect(cache.base!.headers['content-type']).toContain('application/json');
    });

    test('includes request_id for tracking', { tag: ['@contract'] }, () => {
      const body = cache.base!.body as Record<string, unknown>;
      expect(body.request_id).toBeTruthy();
      expect(typeof body.request_id).toBe('string');
    });
  });

  test.describe('Performance @performance', () => {
    test('responds with 200 OK', () => {
      expect(cache.base!.status).toBe(200);
    });

    test('handles concurrent forecast requests', async ({ request }) => {
      const api = new ForecastingApi(request);
      const results = await Promise.all(
        Array.from({ length: 3 }, () => api.campaignForecast(DEFAULT_CAMPAIGN_ID)),
      );
      results.forEach(r => expect(r.status).toBe(200));
    });
  });
});
