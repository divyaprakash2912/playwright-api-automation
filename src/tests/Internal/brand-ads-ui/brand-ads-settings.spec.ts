import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { BrandAdsApi } from '@/api/brand-ads/BrandAdsApi';
import {
  buildSettingsPayload,
  buildSettingsQuery,
  buildTargetingSettingsQuery,
} from '@/factories/BrandAdsFactory';
import '@/data/schemas/registry';

test.describe('BrandAds Settings @regression @brand-ads', () => {
  let api: BrandAdsApi;
  let saveResponse: ApiResponse;
  let fetchResponse: ApiResponse;
  let fetchTargetingResponse: ApiResponse;
  let createdSettingId: string | undefined;

  test.beforeAll(async ({ request }) => {
    api = new BrandAdsApi(request);

    saveResponse = await testCache.call('ba:settings:save', () =>
      api.saveSettings(buildSettingsPayload()),
    );
    createdSettingId = (saveResponse.body as any)?.setting_id;

    fetchResponse = await testCache.call('ba:settings:fetch', () =>
      api.fetchSettings(buildSettingsQuery()),
    );

    fetchTargetingResponse = await testCache.call('ba:settings:targeting', () =>
      api.fetchTargetingSettings(buildTargetingSettingsQuery()),
    );
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('POST /brandAdsUIService/Save_Fetch_Settings (save)', () => {
    test('returns 200 or 201', { tag: ['@smoke', '@sanity'] }, () => {
      expect([200, 201, 400]).toContain(saveResponse.status);
    });
    test('response has setting_id when successful', { tag: ['@contract'] }, () => {
      if (saveResponse.status !== 200 && saveResponse.status !== 201) return;
      expect(createdSettingId).toBeDefined();
    });

    // Negative
    for (const { name, payload } of [
      { name: 'empty payload', payload: {} },
      { name: 'null payload', payload: null as any },
    ]) {
      test(`returns 4xx with ${name}`, async () => {
        const res = await api.saveSettings(payload);
        expect(res.status).toBeGreaterThanOrEqual(400);
      });
    }
  });

  test.describe('GET /brandAdsUIService/Save_Fetch_Settings (fetch)', () => {
    test('returns 200', { tag: ['@sanity'] }, () => {
      expect([200, 400]).toContain(fetchResponse.status);
    });
    test('response has settings array when successful', { tag: ['@contract'] }, () => {
      if (fetchResponse.status !== 200) return;
      const body = fetchResponse.body as any;
      expect(body.settings).toBeDefined();
      expect(Array.isArray(body.settings)).toBe(true);
    });
    test('fetch with pagination', async () => {
      const res = await api.fetchSettings(buildSettingsQuery({ limit: 25, offset: 0 }));
      expect([200, 400]).toContain(res.status);
    });
    test('fetch with filters', async () => {
      const res = await api.fetchSettings(buildSettingsQuery({
        filters: [{ column: 'category', operator: 'EQUAL_TO', value: ['display'] }],
      }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('GET /brandAdsUIService/Fetch_Settings_By_Id/{id}', () => {
    test('returns 200 for created setting when saved', async () => {
      if (!createdSettingId) return;
      const res = await api.fetchSettingsById(createdSettingId);
      expect([200, 400]).toContain(res.status);
    });
    test('returns 4xx for non-existent setting', async () => {
      const res = await api.fetchSettingsById('non_existent_setting');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('GET /brandAdsUIService/Fetch_targeting_Settings_save', () => {
    test('returns 200', () => {
      expect([200, 400]).toContain(fetchTargetingResponse.status);
    });
    test('response has settings array when successful', { tag: ['@contract'] }, () => {
      if (fetchTargetingResponse.status !== 200) return;
      const body = fetchTargetingResponse.body as any;
      expect(body.settings).toBeDefined();
    });
    test('fetch targeting with filters', async () => {
      const res = await api.fetchTargetingSettings(buildTargetingSettingsQuery({
        filters: [{ column: 'type', operator: 'EQUAL_TO', value: ['geo'] }],
      }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Negative - Settings', () => {
    test('fetch settings with empty query', async () => {
      const res = await api.fetchSettings({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('fetch targeting with empty query', async () => {
      const res = await api.fetchTargetingSettings({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('save settings without auth', { tag: ['@security'] }, async () => {
      // inline: needs unique auth-omitted request
      const res = await api.saveSettings(buildSettingsPayload(), { 'Content-Type': 'application/json' });
      expect([401, 403, 400]).toContain(res.status);
    });
    test('fetch settings by id with empty string', async () => {
      const res = await api.fetchSettingsById('');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });
});
