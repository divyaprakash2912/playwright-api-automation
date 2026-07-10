import { test, expect, assertApiResponse, assertAuthError, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { CampaignApi } from '@/api/marketing/CampaignApi';
import { buildCampaignPayload, buildUpdateCampaignPayload } from '@/factories/MarketingFactory';

const cache: {
  defaultCreate?: ApiResponse;
  optionalFieldsCreate?: ApiResponse;
  authError?: ApiResponse;
  createdId?: string | number;
} = {};

const DEFAULT_ADVERTISER_ID = process.env['DEFAULT_ADVERTISER_ID'] ?? '';

test.describe('POST /marketing/v2/advertiser/{id}/sponsored_display/campaigns @regression @marketing', () => {
  test.beforeAll(async ({ request }) => {
    const api = new CampaignApi(request);

    const [defaultCreate, optionalFieldsCreate, authError] = await Promise.all([
      testCache.call('campaign:create:default', () => api.create(buildCampaignPayload())),
      testCache.call('campaign:create:optional', () =>
        api.create(buildCampaignPayload({
          campaign_end_date: new Date(Date.now() + 30 * 86400000).toISOString().replace(/\.\d{3}Z$/, 'Z'),
        } as Parameters<typeof buildCampaignPayload>[0]),
        ),
      ),
      testCache.call('campaign:create:authError', () =>
        api.create(buildCampaignPayload(), DEFAULT_ADVERTISER_ID, {
          'x-token': '', 'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '',
          'Content-Type': 'application/json', Accept: 'application/json',
        }),
      ),
    ]);

    cache.defaultCreate = defaultCreate;
    cache.optionalFieldsCreate = optionalFieldsCreate;
    cache.authError = authError;
    cache.createdId =
      (defaultCreate.body as Record<string, unknown>)?.['id'] as string ??
      (defaultCreate.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] as string ??
      (defaultCreate.body as Record<string, Record<string, unknown>>)?.['result']?.['id'] as string;
  });

  test.afterAll(async ({ request }) => {
    if (cache.createdId) {
      await new CampaignApi(request).delete(DEFAULT_ADVERTISER_ID, cache.createdId).catch(() => {});
    }
    testCache.clear();
  });

  test.describe('Happy Path', () => {
    test('default create returns 200 and validates schema', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      assertApiResponse(cache.defaultCreate!, 200, 'marketingCampaign');
    });

    test('create response contains id', { tag: ['@contract'] }, () => {
      const id =
        (cache.defaultCreate!.body as Record<string, unknown>)?.['id'] ??
        (cache.defaultCreate!.body as Record<string, Record<string, unknown>>)?.['data']?.['id'] ??
        (cache.defaultCreate!.body as Record<string, Record<string, unknown>>)?.['result']?.['id'];
      if (!id) throw new Error('Response missing "id"');
    });

    test('create with optional fields returns 200', { tag: ['@regression', '@contract'] }, () => {
      assertApiResponse(cache.optionalFieldsCreate!, 200, 'marketingCampaign');
    });

    test('get created campaign returns 200', { tag: ['@contract'] }, async ({ request }) => {
      if (!cache.createdId) test.skip();
      const res = await new CampaignApi(request).get(DEFAULT_ADVERTISER_ID, cache.createdId!);
      assertApiResponse(res, 200, 'marketingCampaign');
    });

    test('update created campaign returns 200', { tag: ['@contract'] }, async ({ request }) => {
      if (!cache.createdId) test.skip();
      const res = await new CampaignApi(request).update(
        DEFAULT_ADVERTISER_ID, cache.createdId!,
        buildUpdateCampaignPayload({ budget_setting: { daily_budget: 150 } as any }),
      );
      assertApiResponse(res, 200);
    });
  });

  test.describe('Budget Variants @functional', () => {
    test('LIFETIME_BUDGET with max_limit returns 200', { tag: ['@integration'] }, async ({ request }) => {
      const res = await new CampaignApi(request).create(buildCampaignPayload({
        budget_setting: { budget_type: 'LIFETIME_BUDGET', max_limit: 5000, budget_pacing: 'BACKLOAD' } as any,
        campaign_end_date: new Date(Date.now() + 30 * 86400000).toISOString().replace(/\.\d{3}Z$/, 'Z'),
      } as Parameters<typeof buildCampaignPayload>[0]));
      expect([200, 201]).toContain(res.status);
      const id = (res.body as any)?.['id'] ?? (res.body as any)?.['result']?.['id'];
      if (id) {
        await new CampaignApi(request).delete(DEFAULT_ADVERTISER_ID, id).catch(() => {});
      }
    });

    test('LIFETIME_BUDGET with EVEN pacing returns 200', { tag: ['@integration'] }, async ({ request }) => {
      const res = await new CampaignApi(request).create(buildCampaignPayload({
        budget_setting: { budget_type: 'LIFETIME_BUDGET', max_limit: 3000, budget_pacing: 'EVEN' } as any,
        campaign_end_date: new Date(Date.now() + 30 * 86400000).toISOString().replace(/\.\d{3}Z$/, 'Z'),
      } as Parameters<typeof buildCampaignPayload>[0]));
      expect([200, 201]).toContain(res.status);
      const id = (res.body as any)?.['id'] ?? (res.body as any)?.['result']?.['id'];
      if (id) {
        await new CampaignApi(request).delete(DEFAULT_ADVERTISER_ID, id).catch(() => {});
      }
    });

    test('daily_budget_multiplier 2.0 returns 200', { tag: ['@functional', '@integration'] }, async ({ request }) => {
      const res = await new CampaignApi(request).create(buildCampaignPayload({
        budget_setting: { budget_type: 'AVERAGE_DAILY_BUDGET', daily_budget: 100, budget_pacing: 'ACCELERATED', daily_budget_multiplier: 2.0 },
      }));
      expect([200, 201]).toContain(res.status);
      const id = (res.body as any)?.['id'] ?? (res.body as any)?.['result']?.['id'];
      if (id) await new CampaignApi(request).delete(DEFAULT_ADVERTISER_ID, id).catch(() => {});
    });

    test('EVEN budget pacing returns 200', { tag: ['@functional', '@integration'] }, async ({ request }) => {
      const res = await new CampaignApi(request).create(buildCampaignPayload({
        budget_setting: { budget_type: 'AVERAGE_DAILY_BUDGET', daily_budget: 100, budget_pacing: 'EVEN' },
      }));
      expect([200, 201]).toContain(res.status);
      const id = (res.body as any)?.['id'] ?? (res.body as any)?.['result']?.['id'];
      if (id) await new CampaignApi(request).delete(DEFAULT_ADVERTISER_ID, id).catch(() => {});
    });

    test('daily_budget_multiplier 1.3 returns 200', { tag: ['@integration'] }, async ({ request }) => {
      const res = await new CampaignApi(request).create(buildCampaignPayload({
        budget_setting: { budget_type: 'AVERAGE_DAILY_BUDGET', daily_budget: 100, budget_pacing: 'ACCELERATED', daily_budget_multiplier: 1.3 },
      }));
      expect([200, 201]).toContain(res.status);
      const id = (res.body as any)?.['id'] ?? (res.body as any)?.['result']?.['id'];
      if (id) {
        await new CampaignApi(request).delete(DEFAULT_ADVERTISER_ID, id).catch(() => {});
      }
    });

    test('STANDARD budget pacing returns 200', { tag: ['@integration'] }, async ({ request }) => {
      const res = await new CampaignApi(request).create(buildCampaignPayload({
        budget_setting: { budget_type: 'AVERAGE_DAILY_BUDGET', daily_budget: 100, budget_pacing: 'STANDARD' },
      }));
      expect([200, 201]).toContain(res.status);
      const id = (res.body as any)?.['id'] ?? (res.body as any)?.['result']?.['id'];
      if (id) {
        await new CampaignApi(request).delete(DEFAULT_ADVERTISER_ID, id).catch(() => {});
      }
    });
  });

  test.describe('Validation Errors', () => {
    test('missing required field "name" returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const payload = buildCampaignPayload();
      delete (payload as any)['name'];
      const res = await new CampaignApi(request).create(payload);
      assertApiResponse(res, 400);
    });

    test('invalid budget_type returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new CampaignApi(request).create(
        buildCampaignPayload({ budget_setting: { budget_type: 'INVALID_TYPE', daily_budget: 100, max_limit: 1000, budget_pacing: 'ACCELERATED' } }),
      );
      assertApiResponse(res, 400);
    });

    test('past start date returns 400', { tag: ['@contract'] }, async ({ request }) => {
      const res = await new CampaignApi(request).create(
        buildCampaignPayload({ campaign_start_date: '2020-01-01T00:00:00Z' }),
      );
      assertApiResponse(res, 400);
    });
  });

  test.describe('Authorization', () => {
    test('missing token returns 401 or 403', { tag: ['@security'] }, () => {
      assertAuthError(cache.authError!);
    });

    test('invalid token returns 401 or 403', { tag: ['@security'] }, async ({ request }) => {
      const res = await new CampaignApi(request).create(
        buildCampaignPayload(), DEFAULT_ADVERTISER_ID, {
          'x-token': 'invalid-token-xyz', 'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '',
          'Content-Type': 'application/json', Accept: 'application/json',
        },
      );
      assertAuthError(res);
    });
  });
});
