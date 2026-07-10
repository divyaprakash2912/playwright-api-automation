import { test, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { CampaignApi } from '@/api/marketing/CampaignApi';
import { AdGroupApi } from '@/api/marketing/AdGroupApi';
import { buildCampaignPayload, buildAdGroupPayload } from '@/factories/MarketingFactory';

const cache: {
  campaignCreate?: ApiResponse;
  campaignGet?: ApiResponse;
  campaignList?: ApiResponse;
  campaignUpdate?: ApiResponse;
  adGroupCreate?: ApiResponse;
  adGroupGet?: ApiResponse;
  campaignId?: string | number;
  adGroupId?: string | number;
} = {};

const DEFAULT_ADVERTISER_ID = process.env['DEFAULT_ADVERTISER_ID'] ?? '';

test.describe('GET /marketing/v2/advertiser/{id}/sponsored_display/campaigns/{campaign_id} @marketing', () => {
  test.beforeAll(async ({ request }) => {
    const campaignApi = new CampaignApi(request);
    const adGroupApi = new AdGroupApi(request);

    const campaignCreate = await testCache.call('contract:campaign:create', () =>
      campaignApi.create(buildCampaignPayload()),
    );
    cache.campaignCreate = campaignCreate;
    cache.campaignId =
      (campaignCreate.body as Record<string, unknown>)?.['id'] as string ??
      (campaignCreate.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] as string ??
      (campaignCreate.body as Record<string, Record<string, unknown>>)?.['result']?.['id'] as string;

    if (!cache.campaignId) throw new Error('Campaign ID missing — cannot run contract suite');

    const [campaignGet, campaignList, adGroupCreate] = await Promise.all([
      testCache.call('contract:campaign:get', () => campaignApi.get(DEFAULT_ADVERTISER_ID, cache.campaignId!)),
      testCache.call('contract:campaign:list', () => campaignApi.list(DEFAULT_ADVERTISER_ID)),
      testCache.call('contract:adgroup:create', () =>
        adGroupApi.create(DEFAULT_ADVERTISER_ID, cache.campaignId!, buildAdGroupPayload()),
      ),
    ]);

    cache.campaignGet = campaignGet;
    cache.campaignList = campaignList;
    cache.adGroupCreate = adGroupCreate;
    cache.adGroupId =
      (adGroupCreate.body as Record<string, unknown>)?.['id'] as string ??
      (adGroupCreate.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] as string ??
      (adGroupCreate.body as Record<string, Record<string, unknown>>)?.['result']?.['id'] as string;

    const [campaignUpdate, adGroupGet] = await Promise.all([
      cache.campaignId
        ? testCache.call('contract:campaign:update', () =>
            // budget_type is immutable on update — only fields like daily_budget/budget_pacing may change.
            campaignApi.update(DEFAULT_ADVERTISER_ID, cache.campaignId!, {
              budget_setting: { daily_budget: 120 } as any,
            }),
          )
        : Promise.resolve(undefined),
      cache.adGroupId
        ? testCache.call('contract:adgroup:get', () =>
            adGroupApi.get(DEFAULT_ADVERTISER_ID, cache.campaignId!, cache.adGroupId!),
          )
        : Promise.resolve(undefined),
    ]);

    if (campaignUpdate) cache.campaignUpdate = campaignUpdate;
    if (adGroupGet) cache.adGroupGet = adGroupGet;
  });

  test.afterAll(async ({ request }) => {
    if (cache.campaignId) {
      await new CampaignApi(request).delete(DEFAULT_ADVERTISER_ID, cache.campaignId).catch(() => {});
    }
    testCache.clear();
  });

  test('GET campaign returns 200 and validates schema', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
    assertApiResponse(cache.campaignGet!, 200, 'marketingCampaign');
  });

  test('GET campaigns list returns 200 and validates schema', { tag: ['@contract'] }, () => {
    assertApiResponse(cache.campaignList!, 200, 'marketingCampaign');
  });

  test('PUT campaign returns 200 and validates schema', { tag: ['@contract'] }, () => {
    if (!cache.campaignUpdate) test.skip();
    assertApiResponse(cache.campaignUpdate!, 200, 'marketingCampaign');
  });

  test('POST adgroup returns 201 and validates schema', { tag: ['@contract'] }, () => {
    assertApiResponse(cache.adGroupCreate!, 201, 'marketingAdgroup');
  });

  test('GET adgroup returns 200 and validates schema', { tag: ['@contract'] }, () => {
    if (!cache.adGroupGet) test.skip();
    assertApiResponse(cache.adGroupGet!, 200, 'marketingAdgroup');
  });
});
