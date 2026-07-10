import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { CampaignApi } from '@/api/marketing/CampaignApi';
import { AdGroupApi } from '@/api/marketing/AdGroupApi';
import {
  buildCampaignPayload,
  buildAdGroupPayload,
  buildUpdateAdGroupPayload,
} from '@/factories/MarketingFactory';

test.describe('POST /marketing/v2/advertiser/{id}/sponsored_display/campaigns/{campaignId}/adgroups @regression @marketing', () => {
  const DEFAULT_ADVERTISER_ID = process.env['DEFAULT_ADVERTISER_ID'] ?? '';
  const DEFAULT_RETAILER_ID   = process.env['DEFAULT_RETAILER_ID'] ?? '';

  const cache: {
    campaignCreate?: ApiResponse;
    adGroupCreate?:  ApiResponse;
    adGroupGet?:     ApiResponse;
    adGroupList?:    ApiResponse;
    adGroupUpdate?:  ApiResponse;
    campaignId?:     string;
    adGroupId?:      string;
  } = {};

  test.beforeAll(async ({ request }) => {
    const campaignApi = new CampaignApi(request);
    const adGroupApi  = new AdGroupApi(request);

    // Step 1: Create a campaign to get a valid campaignId
    const campaignRes = await testCache.call('adgroup:campaign:create', () =>
      campaignApi.create(buildCampaignPayload()),
    );
    cache.campaignCreate = campaignRes;

    const campaignId =
      (campaignRes.body as Record<string, unknown>)?.['id'] as string ??
      (campaignRes.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] as string ??
      (campaignRes.body as Record<string, Record<string, unknown>>)?.['result']?.['id'] as string;

    if (!campaignId) throw new Error('Campaign creation response missing "id"');

    cache.campaignId = campaignId;

    // Step 2: Create an adgroup with the campaign ID
    const adGroupRes = await testCache.call('adgroup:create', () =>
      adGroupApi.create(DEFAULT_ADVERTISER_ID, campaignId,
        buildAdGroupPayload(),
      ),
    );
    cache.adGroupCreate = adGroupRes;

    const adGroupId =
      (adGroupRes.body as Record<string, unknown>)?.['id'] as string ??
      (adGroupRes.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] as string ??
      (adGroupRes.body as Record<string, Record<string, unknown>>)?.['result']?.['id'] as string;

    if (!adGroupId) throw new Error('AdGroup creation response missing "id"');

    cache.adGroupId = adGroupId;

    // Step 3: Get, list, update using the IDs
    const [getRes, listRes, updateRes] = await Promise.all([
      testCache.call('adgroup:get', () =>
        adGroupApi.get(DEFAULT_ADVERTISER_ID, campaignId, adGroupId),
      ),
      testCache.call('adgroup:list', () =>
        adGroupApi.list(DEFAULT_ADVERTISER_ID, campaignId),
      ),
      testCache.call('adgroup:update', () =>
        adGroupApi.update(DEFAULT_ADVERTISER_ID, campaignId, adGroupId,
          buildUpdateAdGroupPayload(),
        ),
      ),
    ]);

    cache.adGroupGet    = getRes;
    cache.adGroupList   = listRes;
    cache.adGroupUpdate = updateRes;
  });

  test.afterAll(async ({ request }) => {
    if (cache.adGroupId && cache.campaignId) {
      await new AdGroupApi(request)
        .delete(DEFAULT_ADVERTISER_ID, cache.campaignId, cache.adGroupId)
        .catch(() => {});
    }
    if (cache.campaignId) {
      await new CampaignApi(request)
        .delete(DEFAULT_ADVERTISER_ID, cache.campaignId)
        .catch(() => {});
    }
    testCache.clear();
  });

  test.describe('Happy Path', () => {
    test('create returns 200', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(cache.adGroupCreate!, 200);
    });

    test('create validates marketingAdgroup schema', { tag: ['@contract'] }, () => {
      assertApiResponse(cache.adGroupCreate!, 200, 'marketingAdgroup');
    });

    test('get returns 200', { tag: ['@contract'] }, () => {
      assertApiResponse(cache.adGroupGet!, 200);
    });

    test('list returns 200', { tag: ['@contract'] }, () => {
      assertApiResponse(cache.adGroupList!, 200);
    });

    test('update returns 200', { tag: ['@contract'] }, () => {
      assertApiResponse(cache.adGroupUpdate!, 200);
    });

    test('create with daily budget capping', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new AdGroupApi(request).create(DEFAULT_ADVERTISER_ID, cache.campaignId ?? '', buildAdGroupPayload({
        budget_capping: { daily: { spend: 500 }, lifetime: { spend: 15000 } },
      } as any));
      expect([200, 201]).toContain(res.status);
    });

    test('create with start and end dates', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const res = await new AdGroupApi(request).create(DEFAULT_ADVERTISER_ID, cache.campaignId ?? '', buildAdGroupPayload({
        group_date_range: { start_date: '2026-08-01', end_date: '2026-12-31' },
      } as any));
      expect([200, 201]).toContain(res.status);
    });

    test('create with long name (200 chars)', { tag: ['@regression', '@contract'] }, async ({ request }) => {
      const longName = 'AG_' + 'A'.repeat(196);
      const res = await new AdGroupApi(request).create(DEFAULT_ADVERTISER_ID, cache.campaignId ?? '', buildAdGroupPayload({ name: longName }));
      expect([200, 201]).toContain(res.status);
    });
  });

  test.describe('Validation Errors', () => {
    test('missing "name" returns 400', { tag: ['@contract'] }, async ({ request }) => {
      // inline call: needs unique invalid payload
      const payload = buildAdGroupPayload();
      delete (payload as any)['name'];
      const res = await new AdGroupApi(request)
        .create(DEFAULT_ADVERTISER_ID, cache.campaignId ?? '', payload);
      assertApiResponse(res, 400);
    });

    test('missing bidding_strategy returns 400', { tag: ['@contract'] }, async ({ request }) => {
      // inline call: needs unique invalid payload
      const payload = buildAdGroupPayload();
      delete (payload as any)['bidding_strategy'];
      const res = await new AdGroupApi(request)
        .create(DEFAULT_ADVERTISER_ID, cache.campaignId ?? '', payload);
      assertApiResponse(res, 400);
    });

    test('empty payload returns 400', { tag: ['@contract'] }, async ({ request }) => {
      // inline call: needs unique invalid payload
      const res = await new AdGroupApi(request)
        .create(DEFAULT_ADVERTISER_ID, cache.campaignId ?? '', {});
      assertApiResponse(res, 400);
    });
  });

  test.describe('Authorization', () => {
    test('missing x-token returns 401/403', { tag: ['@security'] }, async ({ request }) => {
      // inline call: needs unique headers with no token
      const res = await new AdGroupApi(request)
        .create(DEFAULT_ADVERTISER_ID, cache.campaignId ?? '',
          buildAdGroupPayload(),
          {
            'x-token': '', 'x-retailer-id': DEFAULT_RETAILER_ID,
            'Content-Type': 'application/json', 'Accept': 'application/json',
          },
        );
      assertAuthError(res);
    });

    test('invalid x-token returns 401/403', { tag: ['@security'] }, async ({ request }) => {
      // inline call: needs unique headers with bad token
      const res = await new AdGroupApi(request)
        .create(DEFAULT_ADVERTISER_ID, cache.campaignId ?? '',
          buildAdGroupPayload(),
          {
            'x-token': 'invalid-token-xyz', 'x-retailer-id': DEFAULT_RETAILER_ID,
            'Content-Type': 'application/json', 'Accept': 'application/json',
          },
        );
      assertAuthError(res);
    });
  });
});
