import { test, assertAuthError, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { CampaignApi } from '@/api/marketing/CampaignApi';
import { AdGroupApi } from '@/api/marketing/AdGroupApi';
import { AudienceSegmentApi } from '@/api/audience/AudienceSegmentApi';
import { UserTagsApi } from '@/api/audience/UserTagsApi';
import { ApiClient } from '@/clients/ApiClient';
import { AUDIENCE_ENDPOINTS } from '@/constants/endpoints';
import { buildCampaignPayload, buildAdGroupPayload } from '@/factories/MarketingFactory';
import { buildAudienceSegmentPayload, buildRegisterTagPayload } from '@/factories/AudienceFactory';

test.describe('Campaign Auth @security @marketing', () => {
  const DEFAULT_ADVERTISER_ID = process.env['DEFAULT_ADVERTISER_ID'] ?? '';
  const DEFAULT_RETAILER_ID   = process.env['DEFAULT_RETAILER_ID'] ?? '';
  const FAKE_ID = '999999999';

  const cache: {
    campaignCreateMissingToken?: ApiResponse;
    campaignCreateInvalidToken?: ApiResponse;
    adGroupCreateMissingToken?: ApiResponse;
    adGroupCreateInvalidToken?: ApiResponse;
    audienceSegmentCreateMissingToken?: ApiResponse;
    audienceSegmentCreateInvalidToken?: ApiResponse;
    userTagsRegisterMissingToken?: ApiResponse;
    userTagsRegisterInvalidToken?: ApiResponse;
  } = {};

  test.beforeAll(async ({ request }) => {
    const campaignApi = new CampaignApi(request);
    const adGroupApi  = new AdGroupApi(request);

    // Audience API client with no auth token for missing-token tests
    const audienceClient = new ApiClient(request, '', {
      'x-retailer-id': DEFAULT_RETAILER_ID,
      'Content-Type':  'application/json',
      'Accept':        'application/json',
    });

    const userTagsApi    = new UserTagsApi(request);

    const [
      campaignMissing, campaignInvalid,
      adGroupMissing,  adGroupInvalid,
      audienceMissing, audienceInvalid,
      userTagsMissing, userTagsInvalid,
    ] = await Promise.all([
      testCache.call('auth:campaign:create:missingToken', () =>
        campaignApi.create(buildCampaignPayload(), DEFAULT_ADVERTISER_ID, {
          'x-token': '', 'x-retailer-id': DEFAULT_RETAILER_ID,
          'Content-Type': 'application/json', 'Accept': 'application/json',
        }),
      ),
      testCache.call('auth:campaign:create:invalidToken', () =>
        campaignApi.create(buildCampaignPayload(), DEFAULT_ADVERTISER_ID, {
          'x-token': 'invalid-token-xyz', 'x-retailer-id': DEFAULT_RETAILER_ID,
          'Content-Type': 'application/json', 'Accept': 'application/json',
        }),
      ),
      testCache.call('auth:adgroup:create:missingToken', () =>
        adGroupApi.create(DEFAULT_ADVERTISER_ID, FAKE_ID,
          buildAdGroupPayload(), {
            'x-token': '', 'x-retailer-id': DEFAULT_RETAILER_ID,
            'Content-Type': 'application/json', 'Accept': 'application/json',
          },
        ),
      ),
      testCache.call('auth:adgroup:create:invalidToken', () =>
        adGroupApi.create(DEFAULT_ADVERTISER_ID, FAKE_ID,
          buildAdGroupPayload(), {
            'x-token': 'invalid-token-xyz', 'x-retailer-id': DEFAULT_RETAILER_ID,
            'Content-Type': 'application/json', 'Accept': 'application/json',
          },
        ),
      ),
      testCache.call('auth:audience:segment:create:missingToken', () =>
        audienceClient.post(AUDIENCE_ENDPOINTS.CREATE_SEGMENT, {
          data: buildAudienceSegmentPayload(),
        }),
      ),
      testCache.call('auth:audience:segment:create:invalidToken', () =>
        audienceClient.post(AUDIENCE_ENDPOINTS.CREATE_SEGMENT, {
          data: buildAudienceSegmentPayload(),
          headers: {
            'x-token': 'invalid-token-xyz', 'x-retailer-id': DEFAULT_RETAILER_ID,
            'Content-Type': 'application/json', 'Accept': 'application/json',
          },
        }),
      ),
      testCache.call('auth:tags:register:missingToken', () =>
        userTagsApi.registerTag(buildRegisterTagPayload(), {
          'x-ua-token': '',
          'x-ubid': process.env['UBID'] ?? process.env['USER_TAGGING_UBID'] ?? 'unique12345',
          'Content-Type': 'application/json', 'Accept': 'application/json',
        }),
      ),
      testCache.call('auth:tags:register:invalidToken', () =>
        userTagsApi.registerTag(buildRegisterTagPayload(), {
          'x-ua-token': 'invalid-token-xyz',
          'x-ubid': process.env['UBID'] ?? process.env['USER_TAGGING_UBID'] ?? 'unique12345',
          'Content-Type': 'application/json', 'Accept': 'application/json',
        }),
      ),
    ]);

    Object.assign(cache, {
      campaignCreateMissingToken:         campaignMissing,
      campaignCreateInvalidToken:         campaignInvalid,
      adGroupCreateMissingToken:          adGroupMissing,
      adGroupCreateInvalidToken:          adGroupInvalid,
      audienceSegmentCreateMissingToken:  audienceMissing,
      audienceSegmentCreateInvalidToken:  audienceInvalid,
      userTagsRegisterMissingToken:       userTagsMissing,
      userTagsRegisterInvalidToken:       userTagsInvalid,
    });
  });

  test.afterAll(() => { testCache.clear(); });

  test('create: missing x-token returns 401/403', { tag: ['@security'] }, () => {
    assertAuthError(cache.campaignCreateMissingToken!);
  });

  test('create: invalid x-token returns 401/403', { tag: ['@security'] }, () => {
    assertAuthError(cache.campaignCreateInvalidToken!);
  });

  test('AdGroup create: missing x-token returns 401/403', { tag: ['@security'] }, () => {
    assertAuthError(cache.adGroupCreateMissingToken!);
  });

  test('AdGroup create: invalid x-token returns 401/403', { tag: ['@security'] }, () => {
    assertAuthError(cache.adGroupCreateInvalidToken!);
  });

  test('Audience segment create: missing x-token returns 401/403', { tag: ['@security'] }, () => {
    assertAuthError(cache.audienceSegmentCreateMissingToken!);
  });

  test('Audience segment create: invalid x-token returns 401/403', { tag: ['@security'] }, () => {
    assertAuthError(cache.audienceSegmentCreateInvalidToken!);
  });

  test('UserTags registerTag: missing x-ua-token returns 401/403', { tag: ['@security'] }, () => {
    assertAuthError(cache.userTagsRegisterMissingToken!);
  });

  test('UserTags registerTag: invalid x-ua-token returns 401/403', { tag: ['@security'] }, () => {
    assertAuthError(cache.userTagsRegisterInvalidToken!);
  });
});
