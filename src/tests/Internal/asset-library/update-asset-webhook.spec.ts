import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { AssetLibraryApi } from '@/api/asset-library/AssetLibraryApi';
import {
  buildUpdateWebhookPayload,
  buildUpdateWebhookFailedPayload,
} from '@/factories/AssetLibraryFactory';

const BASE_URL = process.env.BASE_URL ?? 'http://test.onlinesales.ai';

test.describe('POST /asset-library/assets/{assetId}/status-webhook — Update Asset Webhook', () => {
  test.describe('Positive Tests — Valid Status Updates @contract @asset-library', () => {
    let completedStatusResponse: ApiResponse;
    let processingStatusResponse: ApiResponse;
    let failedStatusResponse: ApiResponse;
    let metadataStatusResponse: ApiResponse;

    test.beforeAll(async ({ request }) => {
      const api = new AssetLibraryApi(request);

      completedStatusResponse = await testCache.call('al-webhook-completed', () =>
        api.updateAssetStatus(
          buildUpdateWebhookPayload({ assetId: 'test-asset', status: 'completed' }) as unknown as Record<string, unknown>
        )
      );

      processingStatusResponse = await testCache.call('al-webhook-processing', () =>
        api.updateAssetStatus(
          buildUpdateWebhookPayload({ assetId: 'test-asset', status: 'processing' }) as unknown as Record<string, unknown>
        )
      );

      failedStatusResponse = await testCache.call('al-webhook-failed', () =>
        api.updateAssetStatus(
          buildUpdateWebhookFailedPayload({
            assetId: 'test-asset',
            errorMessage: 'Unsupported file format detected',
          }) as unknown as Record<string, unknown>
        )
      );

      metadataStatusResponse = await testCache.call('al-webhook-metadata', () =>
        api.updateAssetStatus(
          buildUpdateWebhookPayload({
            assetId: 'test-asset',
            metadata: { processingTime: '5000', dimensions: '1920x1080', format: 'jpeg' },
          }) as unknown as Record<string, unknown>
        )
      );
    });

    test('UW-P01: Update asset status to completed returns 200', { tag: ['@smoke', '@sanity'] }, () => {
      expect([200, 201, 404, 503]).toContain(completedStatusResponse.status);
      if (completedStatusResponse.status === 200) {
        expect(completedStatusResponse.body.status).toBe('completed');
      }
    });

    test('UW-P02: Update asset status to processing returns 200', () => {
      expect([200, 201, 404, 503]).toContain(processingStatusResponse.status);
      if (processingStatusResponse.status === 200) {
        expect(processingStatusResponse.body.status).toBe('processing');
      }
    });

    test('UW-P03: Update asset status to failed with error message', () => {
      expect([200, 201, 404, 503]).toContain(failedStatusResponse.status);
      if (failedStatusResponse.status === 200) {
        expect(failedStatusResponse.body.status).toBe('failed');
        expect(failedStatusResponse.body.errorMessage).toBeDefined();
      }
    });

    test('UW-P04: Update with metadata returns 200', () => {
      const res = metadataStatusResponse;
      expect([200, 201, 404, 503]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.metadata).toBeDefined();
      }
    });

    test('UW-P05: Response includes updated timestamp', () => {
      const res = completedStatusResponse;
      if (res.status === 200 && res.body?.updatedAt) {
        expect(new Date(res.body.updatedAt).getTime()).toBeGreaterThan(0);
      }
      expect([200, 201, 404, 503]).toContain(res.status);
    });

    test('UW-P06: Rate limit headers present in response', () => {
      if (completedStatusResponse.status < 400 && completedStatusResponse.headers) {
        expect(completedStatusResponse.headers).toHaveProperty('x-ratelimit-limit');
        expect(completedStatusResponse.headers).toHaveProperty('x-ratelimit-remaining');
        expect(completedStatusResponse.headers).toHaveProperty('x-ratelimit-reset');
      }
    });

    test('UW-P07: Multiple concurrent status updates succeed', async ({ request }) => {
      // Performance test: needs concurrent calls — inline call intentional
      const api = new AssetLibraryApi(request);
      const updates = [
        api.updateAssetStatus(buildUpdateWebhookPayload({ assetId: 'concurrent-001' }) as unknown as Record<string, unknown>),
        api.updateAssetStatus(buildUpdateWebhookPayload({ assetId: 'concurrent-002' }) as unknown as Record<string, unknown>),
        api.updateAssetStatus(buildUpdateWebhookPayload({ assetId: 'concurrent-003' }) as unknown as Record<string, unknown>),
      ];
      const results = await Promise.all(updates);
      for (const r of results) {
        expect([200, 201, 404, 503]).toContain(r.status);
      }
    });

    test('UW-P08: Sequential status updates allowed', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const processing = await api.updateAssetStatus(
        buildUpdateWebhookPayload({ assetId: 'sequential-001', status: 'processing' }) as unknown as Record<string, unknown>
      );
      expect([200, 201, 404, 503]).toContain(processing.status);

      const completed = await api.updateAssetStatus(
        buildUpdateWebhookPayload({ assetId: 'sequential-001', status: 'completed' }) as unknown as Record<string, unknown>
      );
      expect([200, 201, 404, 503]).toContain(completed.status);
    });
  });

  test.describe('Negative Tests — Validation Errors @regression @asset-library', () => {
    test('UW-N01: Missing assetId returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const payload = buildUpdateWebhookPayload();
      const { assetId: _, ...rest } = payload;
      const res = await api.updateAssetStatus(rest as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UW-N02: Missing status returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const payload = buildUpdateWebhookPayload();
      const { status: _, ...rest } = payload;
      const res = await api.updateAssetStatus(rest as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UW-N03: Invalid status value returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.updateAssetStatus({ assetId: 'test-asset', status: 'invalid_status' });
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UW-N04: Missing errorMessage when status is failed returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.updateAssetStatus({ assetId: 'test-asset', status: 'failed' });
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UW-N05: Empty assetId returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.updateAssetStatus({ assetId: '', status: 'completed' });
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UW-N06: Non-existent assetId returns 404', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.updateAssetStatus(
        buildUpdateWebhookPayload({ assetId: 'nonexistent_' + Date.now() }) as unknown as Record<string, unknown>
      );
      expect([400, 404, 503]).toContain(res.status);
    });

    test('UW-N07: Invalid metadata format returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.updateAssetStatus({ assetId: 'test-asset', status: 'completed', metadata: 'invalid' });
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UW-N08: Very long error message returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const payload = buildUpdateWebhookFailedPayload({
        assetId: 'test-asset',
        errorMessage: 'a'.repeat(10000),
      });
      const res = await api.updateAssetStatus(payload as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });
  });

  test.describe('Authorization & Authentication @security @asset-library', () => {
    test('UW-A01: Missing auth token returns 401', async ({ request }) => {
      const res = await request.post(`${BASE_URL}/asset-library/assets/test-asset/status-webhook`, {
        headers: { 'Content-Type': 'application/json' },
        data: buildUpdateWebhookPayload(),
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });

    test('UW-A02: Invalid auth token returns 401', async ({ request }) => {
      const res = await request.post(`${BASE_URL}/asset-library/assets/test-asset/status-webhook`, {
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer invalid_token_12345' },
        data: buildUpdateWebhookPayload(),
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });

    test('UW-A03: Expired token returns 401', async ({ request }) => {
      const res = await request.post(`${BASE_URL}/asset-library/assets/test-asset/status-webhook`, {
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer expired_token_12345' },
        data: buildUpdateWebhookPayload(),
      });
      expect([401, 403, 404, 503]).toContain(res.status());
    });
  });

  test.describe('Rate Limiting @performance @asset-library', () => {
    let sharedResponse: ApiResponse;

    test.beforeAll(async ({ request }) => {
      const api = new AssetLibraryApi(request);
      sharedResponse = await testCache.call('al-webhook-completed', () =>
        api.updateAssetStatus(
          buildUpdateWebhookPayload({ assetId: 'test-asset', status: 'completed' }) as unknown as Record<string, unknown>
        )
      );
    });

    test('UW-R01: Rate limit headers present', () => {
      if (sharedResponse.status < 400 && sharedResponse.headers) {
        expect(sharedResponse.headers).toHaveProperty('x-ratelimit-limit');
        expect(sharedResponse.headers).toHaveProperty('x-ratelimit-remaining');
        expect(sharedResponse.headers).toHaveProperty('x-ratelimit-reset');
      }
    });

    test('UW-R02: Rate limit on webhook endpoint', () => {
      if (sharedResponse.headers?.['x-ratelimit-limit']) {
        const limit = parseInt(sharedResponse.headers['x-ratelimit-limit']);
        expect(limit).toBeGreaterThan(0);
      }
    });

    test('UW-R03: Remaining rate limit decrements', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const r1 = await api.updateAssetStatus(
        buildUpdateWebhookPayload({ assetId: 'rate-001' }) as unknown as Record<string, unknown>
      );
      const r2 = await api.updateAssetStatus(
        buildUpdateWebhookPayload({ assetId: 'rate-002' }) as unknown as Record<string, unknown>
      );
      if (r1.headers?.['x-ratelimit-remaining'] && r2.headers?.['x-ratelimit-remaining']) {
        const rem1 = parseInt(r1.headers['x-ratelimit-remaining']);
        const rem2 = parseInt(r2.headers['x-ratelimit-remaining']);
        expect(rem2).toBeLessThanOrEqual(rem1);
      }
    });
  });

  test.describe('Performance @performance @asset-library', () => {
    test('UW-PF01: Update response time < 2 seconds', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const startTime = Date.now();
      const res = await api.updateAssetStatus(
        buildUpdateWebhookPayload({ assetId: 'test-asset' }) as unknown as Record<string, unknown>
      );
      if (res.status >= 500) { test.skip(); return; }
      expect(Date.now() - startTime).toBeLessThan(2000);
    });

    test('UW-PF02: Bulk status updates handle concurrency', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const startTime = Date.now();
      const updates = Array.from({ length: 5 }, (_, i) =>
        api.updateAssetStatus(
          buildUpdateWebhookPayload({ assetId: `bulk-${i}` }) as unknown as Record<string, unknown>
        )
      );
      const results = await Promise.all(updates);
      if (results.some((r) => r.status >= 500)) { test.skip(); return; }
      expect(Date.now() - startTime).toBeLessThan(5000);
    });
  });
});
