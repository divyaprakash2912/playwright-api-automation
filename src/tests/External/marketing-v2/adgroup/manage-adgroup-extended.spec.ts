import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { CampaignApi } from '@/api/marketing/CampaignApi';
import { AdGroupApi } from '@/api/marketing/AdGroupApi';
import { buildCampaignPayload, buildAdGroupPayload, buildUpdateAdGroupPayload } from '@/factories/MarketingFactory';

const cache: {
  campaignId?: string | number;
  adGroupId1?: string | number;
  adGroupId2?: string | number;
  adGroupId3?: string | number;
  createRes1?: ApiResponse;
  createRes2?: ApiResponse;
  createRes3?: ApiResponse;
  getRes1?: ApiResponse;
  getRes2?: ApiResponse;
  getRes3?: ApiResponse;
  updateRes?: ApiResponse;
  publishRes?: ApiResponse;
  listReportRes?: ApiResponse;
  unpublishRes?: ApiResponse;
  deleteRes1?: ApiResponse;
  deleteRes2?: ApiResponse;
} = {};

const DEFAULT_ADVERTISER_ID = process.env['DEFAULT_ADVERTISER_ID'] ?? '';

test.describe('Marketing V2 AdGroup Extended Lifecycle @regression @marketing', () => {
  test.beforeAll(async ({ request }) => {
    const campaignApi = new CampaignApi(request);
    const adGroupApi = new AdGroupApi(request);

    const campaignRes = await testCache.call('v2:agext:campaign:create', () =>
      campaignApi.create(buildCampaignPayload()),
    );
    cache.campaignId =
      (campaignRes.body as Record<string, unknown>)?.['id'] as string ??
      (campaignRes.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] as string ??
      (campaignRes.body as Record<string, Record<string, unknown>>)?.['result']?.['id'] as string;
    if (!cache.campaignId) throw new Error('Campaign ID missing');

    const basePayload = { campaign_id: String(cache.campaignId) };

    cache.createRes1 = await testCache.call('v2:agext:create1', () =>
      adGroupApi.create(DEFAULT_ADVERTISER_ID, cache.campaignId!, buildAdGroupPayload({ ...basePayload, name: 'AG Delete Test' })),
    );
    cache.createRes2 = await testCache.call('v2:agext:create2', () =>
      adGroupApi.create(DEFAULT_ADVERTISER_ID, cache.campaignId!, buildAdGroupPayload({ ...basePayload, name: 'AG Publish Test' })),
    );
    cache.createRes3 = await testCache.call('v2:agext:create3', () =>
      adGroupApi.create(DEFAULT_ADVERTISER_ID, cache.campaignId!, buildAdGroupPayload({ ...basePayload, name: 'AG Unpublish Test' })),
    );

    cache.adGroupId1 =
      (cache.createRes1!.body as Record<string, unknown>)?.['id'] as string ??
      (cache.createRes1!.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] as string ??
      (cache.createRes1!.body as Record<string, Record<string, unknown>>)?.['result']?.['id'] as string;
    cache.adGroupId2 =
      (cache.createRes2!.body as Record<string, unknown>)?.['id'] as string ??
      (cache.createRes2!.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] as string ??
      (cache.createRes2!.body as Record<string, Record<string, unknown>>)?.['result']?.['id'] as string;
    cache.adGroupId3 =
      (cache.createRes3!.body as Record<string, unknown>)?.['id'] as string ??
      (cache.createRes3!.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] as string ??
      (cache.createRes3!.body as Record<string, Record<string, unknown>>)?.['result']?.['id'] as string;

    if (!cache.adGroupId1 || !cache.adGroupId2 || !cache.adGroupId3) throw new Error('AdGroup IDs missing');

    const [get1, get2, get3] = await Promise.all([
      testCache.call('v2:agext:get1', () => adGroupApi.get(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId1!)),
      testCache.call('v2:agext:get2', () => adGroupApi.get(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId2!)),
      testCache.call('v2:agext:get3', () => adGroupApi.get(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId3!)),
    ]);
    cache.getRes1 = get1;
    cache.getRes2 = get2;
    cache.getRes3 = get3;

    const [updateRes, publishRes, listReportRes] = await Promise.all([
      testCache.call('v2:agext:update', () => adGroupApi.update(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId2!, buildUpdateAdGroupPayload({ name: 'AG Pub Updated' }))),
      testCache.call('v2:agext:publish', () => adGroupApi.publish(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId3!)),
      testCache.call('v2:agext:report', () => adGroupApi.listReport(DEFAULT_ADVERTISER_ID, cache.campaignId!, { dateRange: 'LAST_30_DAYS' })),
    ]);
    cache.updateRes = updateRes;
    cache.publishRes = publishRes;
    cache.listReportRes = listReportRes;
  });

  test.afterAll(async ({ request }) => {
    const adGroupApi = new AdGroupApi(request);
    const campaignApi = new CampaignApi(request);
    if (cache.adGroupId1) await adGroupApi.delete(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId1).catch(() => {});
    if (cache.adGroupId3) await adGroupApi.unpublish(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId3).then(() =>
      adGroupApi.delete(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId3!).catch(() => {})
    ).catch(() => {});
    if (cache.adGroupId2) await adGroupApi.delete(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId2).catch(() => {});
    if (cache.campaignId) await campaignApi.delete(DEFAULT_ADVERTISER_ID, cache.campaignId!).catch(() => {});
    testCache.clear();
  });

  test.describe('Create AdGroups', () => {
    test('create adgroup 1 returns 200', { tag: ['@smoke', '@sanity'] }, () => { expect(cache.createRes1?.status).toBe(200); });
    test('create adgroup 2 returns 200', () => { expect(cache.createRes2?.status).toBe(200); });
    test('create adgroup 3 returns 200', () => { expect(cache.createRes3?.status).toBe(200); });
  });

  test.describe('Get AdGroups', () => {
    test('get adgroup 1 returns 200', { tag: ['@smoke'] }, () => { expect(cache.getRes1?.status).toBe(200); });
    test('get adgroup 2 returns 200', () => { expect(cache.getRes2?.status).toBe(200); });
    test('get adgroup 3 returns 200', () => { expect(cache.getRes3?.status).toBe(200); });
  });

  test.describe('Update AdGroup', () => {
    test('returns 200', { tag: ['@smoke'] }, () => { expect(cache.updateRes?.status).toBe(200); });
  });

  test.describe('Publish AdGroup', () => {
    test('returns 200 or 202', { tag: ['@smoke'] }, () => { expect([200, 202]).toContain(cache.publishRes?.status); });
  });

  test.describe('AdGroup Report', () => {
    test('returns 200', { tag: ['@smoke'] }, () => { expect(cache.listReportRes?.status).toBe(200); });
  });

  test.describe('Delete AdGroup', () => {
    test('returns 200 or 204', { tag: ['@smoke'] }, async ({ request }) => {
      const res = await new AdGroupApi(request).delete(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId1!);
      expect([200, 204]).toContain(res.status);
    });
  });

  test.describe('Unpublish AdGroup', () => {
    test('returns 200 or 202', { tag: ['@smoke'] }, async ({ request }) => {
      if (!cache.adGroupId3) test.fail();
      const res = await new AdGroupApi(request).unpublish(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId3!);
      expect([200, 202]).toContain(res.status);
    });
  });
});
