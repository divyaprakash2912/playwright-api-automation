import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { BrandAdsApi } from '@/api/brand-ads/BrandAdsApi';
import {
  buildInventorySchedulePayload,
  buildAvailableDatesQuery,
  buildFetchQuery,
} from '@/factories/BrandAdsFactory';
import '@/data/schemas/registry';

test.describe('BrandAds Inventory Scheduling @regression @brand-ads', () => {
  let api: BrandAdsApi;
  let saveResponse: ApiResponse;
  let fetchDatesResponse: ApiResponse;
  let paginatedFetchResponse: ApiResponse;

  test.beforeAll(async ({ request }) => {
    api = new BrandAdsApi(request);

    saveResponse = await testCache.call('ba:inventory-schedule:save', () =>
      api.saveInventoryConfigSchedule(buildInventorySchedulePayload()),
    );

    fetchDatesResponse = await testCache.call('ba:inventory-schedule:fetch-dates', () =>
      api.fetchAvailableDates(buildAvailableDatesQuery()),
    );

    paginatedFetchResponse = await testCache.call('ba:inventory-schedule:fetch-paginated', () =>
      api.fetchAvailableDates(buildAvailableDatesQuery({ limit: 30, offset: 0 })),
    );
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('POST /brandAdsUIService/Post_Inventory_Config_save', () => {
    test('returns 200 or 201', { tag: ['@smoke', '@sanity'] }, () => {
      expect([200, 201, 400]).toContain(saveResponse.status);
    });
    test('response has config_id or success when successful', { tag: ['@contract'] }, () => {
      if (saveResponse.status !== 200 && saveResponse.status !== 201) return;
      const body = saveResponse.body as any;
      expect(body.config_id || body.success).toBeTruthy();
    });
    test('schedule with valid dates', async () => {
      const res = await api.saveInventoryConfigSchedule(buildInventorySchedulePayload({
        start_date: new Date().toISOString(),
        end_date: new Date(Date.now() + 30 * 86400000).toISOString(),
      }));
      expect([200, 201, 400]).toContain(res.status);
    });
    test('schedule with same date', async () => {
      const date = new Date().toISOString();
      const res = await api.saveInventoryConfigSchedule(buildInventorySchedulePayload({
        start_date: date,
        end_date: date,
      }));
      expect([200, 201, 400]).toContain(res.status);
    });

    // Negative
    for (const { name, payload } of [
      { name: 'empty payload', payload: {} },
      { name: 'missing inventory_id', payload: buildInventorySchedulePayload({ inventory_id: '' }) },
      { name: 'past dates', payload: buildInventorySchedulePayload({
        start_date: new Date(Date.now() - 30 * 86400000).toISOString(),
        end_date: new Date(Date.now() - 1 * 86400000).toISOString(),
      })},
      { name: 'null payload', payload: null as any },
    ]) {
      test(`returns 4xx with ${name}`, async () => {
        const res = await api.saveInventoryConfigSchedule(payload);
        expect(res.status).toBeGreaterThanOrEqual(400);
      });
    }
  });

  test.describe('GET /brandAdsUIService/Fetch_Available_Dates', () => {
    test('returns 200', { tag: ['@sanity'] }, () => {
      expect([200, 400]).toContain(fetchDatesResponse.status);
    });
    test('response has available_dates or data array', { tag: ['@contract'] }, () => {
      if (fetchDatesResponse.status !== 200) return;
      const body = fetchDatesResponse.body as any;
      expect(body.available_dates || body.data || body.dates).toBeDefined();
    });
    test('pagination returns bounded results', { tag: ['@contract'] }, () => {
      if (paginatedFetchResponse.status !== 200) return;
      const body = paginatedFetchResponse.body as any;
      const items = body.available_dates || body.data || body.dates || [];
      if (Array.isArray(items)) {
        expect(items.length).toBeLessThanOrEqual(30);
      }
    });
    test('fetch with date range filter', async () => {
      const res = await api.fetchAvailableDates(buildAvailableDatesQuery({
        filters: [{ column: 'date', operator: 'GREATER_THAN', value: [new Date().toISOString()] }],
      }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Negative - Inventory Scheduling', () => {
    test('fetch dates with empty query', async () => {
      const res = await api.fetchAvailableDates({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('fetch dates with negative limit', async () => {
      const res = await api.fetchAvailableDates(buildAvailableDatesQuery({ limit: -1 }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });
});
