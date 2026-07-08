import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { AdGroupApi } from '@/api/marketing/AdGroupApi';
import { CampaignApi } from '@/api/marketing/CampaignApi';
import { buildAdGroupPayload, buildUpdateAdGroupPayload, buildCampaignPayload } from '@/factories/MarketingFactory';

const cache: {
  campaignCreate?: ApiResponse;
  campaignId?: string | number;
  adGroupCreate?: ApiResponse;
  adGroupId?: string | number;
  adGroupGet?: ApiResponse;
  adGroupUpdate?: ApiResponse;
  adGroupList?: ApiResponse;
  adGroupReport?: ApiResponse;
} = {};

const DEFAULT_ADVERTISER_ID = process.env['DEFAULT_ADVERTISER_ID'] ?? '';

test.describe('Marketing V2 AdGroup Lifecycle @smoke @regression @marketing', () => {
  test.beforeAll(async ({ request }) => {
    const campaignApi = new CampaignApi(request);
    const adGroupApi = new AdGroupApi(request);

    cache.campaignCreate = await testCache.call('adg:campaign:create', () =>
      campaignApi.create(buildCampaignPayload()),
    );
    cache.campaignId =
      (cache.campaignCreate!.body as Record<string, unknown>)?.['id'] as string ??
      (cache.campaignCreate!.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] as string ??
      (cache.campaignCreate!.body as Record<string, Record<string, unknown>>)?.['result']?.['id'] as string;

    if (!cache.campaignId) throw new Error('Campaign ID missing');

    cache.adGroupCreate = await testCache.call('adg:create', () =>
      adGroupApi.create(DEFAULT_ADVERTISER_ID, cache.campaignId!, buildAdGroupPayload()),
    );
    cache.adGroupId =
      (cache.adGroupCreate!.body as Record<string, unknown>)?.['id'] as string ??
      (cache.adGroupCreate!.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] as string ??
      (cache.adGroupCreate!.body as Record<string, Record<string, unknown>>)?.['result']?.['id'] as string;

    if (!cache.adGroupId) throw new Error('AdGroup ID missing');

    const [getRes, updateRes, listRes, reportRes] = await Promise.all([
      testCache.call('adg:get', () => adGroupApi.get(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId!)),
      testCache.call('adg:update', () => adGroupApi.update(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId!, buildUpdateAdGroupPayload({ name: 'Updated AdGroup' }))),
      testCache.call('adg:list', () => adGroupApi.list(DEFAULT_ADVERTISER_ID, cache.campaignId!)),
      testCache.call('adg:report', () => adGroupApi.listReport(DEFAULT_ADVERTISER_ID, cache.campaignId!, { dateRange: 'LAST_30_DAYS' })),
    ]);
    cache.adGroupGet = getRes;
    cache.adGroupUpdate = updateRes;
    cache.adGroupList = listRes;
    cache.adGroupReport = reportRes;
  });

  test.afterAll(async ({ request }) => {
    const api = new AdGroupApi(request);
    if (cache.adGroupId) await api.delete(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId).catch(() => {});
    if (cache.campaignId) await new CampaignApi(request).delete(DEFAULT_ADVERTISER_ID, cache.campaignId!).catch(() => {});
    testCache.clear();
  });

  test.describe('Create AdGroup', () => {
    test('returns 200 and matches schema', () => {
      assertApiResponse(cache.adGroupCreate!, 200, 'marketingAdgroup');
    });
  });

  test.describe('Get AdGroup', () => {
    test('returns 200 and matches schema', () => {
      assertApiResponse(cache.adGroupGet!, 200, 'marketingAdgroup');
    });
  });

  test.describe('Update AdGroup', () => {
    test('returns 200 and matches schema', () => {
      assertApiResponse(cache.adGroupUpdate!, 200, 'marketingAdgroup');
    });
  });

  test.describe('List AdGroups', () => {
    test('returns 200', () => {
      expect(cache.adGroupList!.status).toBe(200);
    });
  });

  test.describe('AdGroup Report', () => {
    test('returns 200', () => {
      expect(cache.adGroupReport!.status).toBe(200);
    });

    test('report with limit and offset returns 200', async ({ request }) => {
      const res = await new AdGroupApi(request).listReport(DEFAULT_ADVERTISER_ID, cache.campaignId!, { limit: 10, offset: 0 });
      expect(res.status).toBe(200);
    });
  });

  test.describe('Get Non-Existent AdGroup @regression', () => {
    test('non-existent adgroup returns 400/404', async ({ request }) => {
      if (!cache.campaignId) return;
      const res = await new AdGroupApi(request).get(DEFAULT_ADVERTISER_ID, cache.campaignId!, 999999999);
      expect([400, 404]).toContain(res.status);
    });

    test('non-existent campaign returns 400/404', async ({ request }) => {
      const res = await new AdGroupApi(request).get(DEFAULT_ADVERTISER_ID, 999999999, 999999999);
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Update Validation @regression', () => {
    test('update non-existent adgroup returns 400/404', async ({ request }) => {
      if (!cache.campaignId) return;
      const res = await new AdGroupApi(request).update(DEFAULT_ADVERTISER_ID, cache.campaignId!, 999999999, buildUpdateAdGroupPayload({ name: 'Noop' }));
      expect([400, 404]).toContain(res.status);
    });
  });
});
