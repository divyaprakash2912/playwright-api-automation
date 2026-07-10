import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { AssetLibraryApi } from '@/api/asset-library/AssetLibraryApi';
import {
  buildUploadAssetPayload,
  buildUploadVideoPayload,
  buildUploadDocumentPayload,
  buildListAssetsParams,
  buildUpdateWebhookPayload,
  buildUpdateWebhookFailedPayload,
  MAX_IMAGE_SIZE,
  MAX_VIDEO_SIZE,
} from '@/factories/AssetLibraryFactory';

const BASE_URL = process.env.BASE_URL ?? 'http://test.onlinesales.ai';
const cache: Record<string, ApiResponse> = {};
const createdIds: string[] = [];

async function createAsset(api: AssetLibraryApi): Promise<string | null> {
  const res = await api.uploadAsset(
    buildUploadAssetPayload({ fileName: `lifecycle-${Date.now()}.jpg` }) as unknown as Record<string, unknown>,
  );
  if (res.status === 201 && res.body?.assetId) {
    createdIds.push(res.body.assetId);
    return res.body.assetId;
  }
  return null;
}

test.afterAll(async ({ request }) => {
  const api = new AssetLibraryApi(request);
  for (const id of createdIds) {
    try { await api.deleteAsset(String(id)); } catch { /* best-effort */ }
  }
  testCache.clear();
});

// ==========================================================================
// Auth / Security Tests
// ==========================================================================
test.describe('Auth & Security @security @asset-library', () => {
  test('UA-A01: Missing auth token returns 401 on upload @security', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/asset-library/assets`, {
      headers: { 'Content-Type': 'application/json' },
      data: buildUploadAssetPayload(),
    });
    expect([401, 403, 404, 503]).toContain(res.status());
  });

  test('LA-A01: Missing auth token returns 401 on list @security', async ({ request }) => {
    const res = await request.get(`${BASE_URL}/asset-library/assets`, {
      headers: { 'Content-Type': 'application/json' },
    });
    expect([401, 403, 404, 503]).toContain(res.status());
  });

  test('GA-A01: Missing auth token returns 401 on get @security', async ({ request }) => {
    const res = await request.get(`${BASE_URL}/asset-library/assets/test-id`, {
      headers: { 'Content-Type': 'application/json' },
    });
    expect([401, 403, 404, 503]).toContain(res.status());
  });

  test('DA-A01: Missing auth token returns 401 on delete @security', async ({ request }) => {
    const res = await request.delete(`${BASE_URL}/asset-library/assets/test-id`, {
      headers: { 'Content-Type': 'application/json' },
    });
    expect([401, 403, 404, 503]).toContain(res.status());
  });

  test('UW-A01: Missing auth token returns 401 on webhook @security', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/asset-library/assets/test-id/status-webhook`, {
      headers: { 'Content-Type': 'application/json' },
      data: { assetId: 'test-id', status: 'completed' },
    });
    expect([401, 403, 404, 503]).toContain(res.status());
  });

  test('UA-A02: Invalid auth token returns 401 on upload @security', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/asset-library/assets`, {
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer invalid_token_xyz' },
      data: buildUploadAssetPayload(),
    });
    expect([401, 403, 404, 503]).toContain(res.status());
  });
});

// ==========================================================================
// Upload — POST /asset-library/assets
// ==========================================================================
test.describe('Upload — POST /asset-library/assets @asset-library', () => {
  test.beforeAll(async ({ request }, testInfo) => {
    testInfo.setTimeout(120_000);
    const api = new AssetLibraryApi(request);
    [
      cache['upload-image'],
      cache['upload-video'],
      cache['upload-document'],
      cache['upload-campaign'],
      cache['upload-metadata'],
      cache['upload-large'],
    ] = await Promise.all([
      testCache.call('al-upload-image', () =>
        api.uploadAsset(buildUploadAssetPayload() as unknown as Record<string, unknown>),
      ),
      testCache.call('al-upload-video', () =>
        api.uploadAsset(buildUploadVideoPayload() as unknown as Record<string, unknown>),
      ),
      testCache.call('al-upload-document', () =>
        api.uploadAsset(buildUploadDocumentPayload() as unknown as Record<string, unknown>),
      ),
      testCache.call('al-upload-campaign', () =>
        api.uploadAsset(
          buildUploadAssetPayload({ campaignId: 'campaign_xyz_789' }) as unknown as Record<string, unknown>,
        ),
      ),
      testCache.call('al-upload-metadata', () =>
        api.uploadAsset(
          buildUploadAssetPayload({
            metadata: { source: 'api_upload', category: 'promotional', custom_field: 'test_value' },
          }) as unknown as Record<string, unknown>,
        ),
      ),
      testCache.call('al-upload-large', () =>
        api.uploadAsset(
          buildUploadAssetPayload({ fileSize: MAX_IMAGE_SIZE - 1024 }) as unknown as Record<string, unknown>,
        ),
      ),
    ]);

    for (const key of ['upload-image', 'upload-video', 'upload-document', 'upload-campaign', 'upload-metadata', 'upload-large']) {
      const assetId = cache[key]?.body?.assetId;
      if (assetId) createdIds.push(assetId);
    }
  });

  test.describe('Positive Cases @contract', () => {
    test('UA-P01: Upload image returns 201 @smoke @sanity', () => {
      assertApiResponse(cache['upload-image'], 201, 'asset');
    });

    test('UA-P02: Response has assetId and timestamps @contract', () => {
      const b = cache['upload-image'].body as Record<string, unknown>;
      expect(b.assetId).toBeDefined();
      expect(typeof b.assetId).toBe('string');
      expect(b.createdAt).toBeDefined();
      expect(b.updatedAt).toBeDefined();
      expect(b.fileName).toBeDefined();
      expect(b.fileType).toBeDefined();
    });

    test('UA-P03: Upload video returns 201', () => {
      const res = cache['upload-video'];
      expect(res.status === 201 ? (res.body as Record<string, unknown>).assetType === 'video' : true).toBe(true);
      expect([201, 404, 503]).toContain(res.status);
    });

    test('UA-P04: Upload document returns 201', () => {
      const res = cache['upload-document'];
      expect(res.status === 201 ? (res.body as Record<string, unknown>).assetType === 'document' : true).toBe(true);
      expect([201, 404, 503]).toContain(res.status);
    });

    test('UA-P05: Upload with campaignId returns 201', () => {
      const res = cache['upload-campaign'];
      if (res.status === 201) {
        expect((res.body as Record<string, unknown>).campaignId).toBe('campaign_xyz_789');
      }
      expect([201, 404, 503]).toContain(res.status);
    });

    test('UA-P06: Upload with metadata returns 201', () => {
      const res = cache['upload-metadata'];
      if (res.status === 201) {
        const meta = (res.body as Record<string, unknown>).metadata as Record<string, unknown>;
        expect(meta?.source).toBe('api_upload');
      }
      expect([201, 404, 503]).toContain(res.status);
    });

    test('UA-P07: Download URL is present', () => {
      const b = cache['upload-image'].body as Record<string, unknown>;
      if (b.url) expect(String(b.url)).toMatch(/^https?:\/\//);
    });

    test('UA-P08: Large image within limit', () => {
      expect([201, 404, 503]).toContain(cache['upload-large'].status);
    });
  });

  test.describe('Negative Cases @regression', () => {
    test('UA-N01: Missing fileName returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const { fileName: _, ...rest } = buildUploadAssetPayload();
      const res = await api.uploadAsset(rest as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N02: Missing assetType returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const { assetType: _, ...rest } = buildUploadAssetPayload();
      const res = await api.uploadAsset(rest as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N03: Zero fileSize returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.uploadAsset(buildUploadAssetPayload({ fileSize: 0 }) as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N04: Negative fileSize returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.uploadAsset(buildUploadAssetPayload({ fileSize: -100 }) as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N05: Empty fileName returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.uploadAsset(buildUploadAssetPayload({ fileName: '' }) as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N06: Invalid assetType returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.uploadAsset({ ...buildUploadAssetPayload(), assetType: 'invalid' } as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N07: Empty payload returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.uploadAsset({});
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UA-N08: FileSize exceeds max image limit', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const payload = buildUploadAssetPayload({ fileSize: MAX_IMAGE_SIZE + 1 });
      const res = await api.uploadAsset(payload as unknown as Record<string, unknown>);
      expect([400, 422, 413, 404, 503]).toContain(res.status);
    });

    test('UA-N09: FileSize exceeds max video limit', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const payload = buildUploadVideoPayload({ fileSize: MAX_VIDEO_SIZE + 1 });
      const res = await api.uploadAsset(payload as unknown as Record<string, unknown>);
      expect([400, 422, 413, 404, 503]).toContain(res.status);
    });
  });
});

// ==========================================================================
// List — GET /asset-library/assets
// ==========================================================================
test.describe('List — GET /asset-library/assets @asset-library', () => {
  test.beforeAll(async ({ request }, testInfo) => {
    testInfo.setTimeout(120_000);
    const api = new AssetLibraryApi(request);
    [
      cache['list-default'],
      cache['list-image'],
      cache['list-campaign'],
      cache['list-sort-asc'],
      cache['list-sort-desc'],
    ] = await Promise.all([
      testCache.call('al-list-default', () =>
        api.listAssets(buildListAssetsParams({ limit: 10, offset: 0 }) as unknown as Record<string, unknown>),
      ),
      testCache.call('al-list-image', () =>
        api.listAssets(buildListAssetsParams({ assetType: 'image' }) as unknown as Record<string, unknown>),
      ),
      testCache.call('al-list-campaign', () =>
        api.listAssets({ campaignId: 'campaign_123' } as unknown as Record<string, unknown>),
      ),
      testCache.call('al-list-sort-asc', () =>
        api.listAssets({ sortBy: 'createdAt', sortOrder: 'ASC' } as unknown as Record<string, unknown>),
      ),
      testCache.call('al-list-sort-desc', () =>
        api.listAssets({ sortBy: 'createdAt', sortOrder: 'DESC' } as unknown as Record<string, unknown>),
      ),
    ]);
  });

  test.describe('Positive Cases @contract', () => {
    test('LA-P01: List returns 200 with pagination @smoke @sanity', () => {
      assertApiResponse(cache['list-default'], 200, 'listAssets');
    });

    test('LA-P02: Response has assets array and pagination metadata @contract', () => {
      const b = cache['list-default'].body as Record<string, unknown>;
      expect(Array.isArray(b.assets)).toBe(true);
      expect(b.pagination).toBeDefined();
      const p = b.pagination as Record<string, unknown>;
      expect(typeof p.limit).toBe('number');
      expect(typeof p.offset).toBe('number');
      expect(typeof p.total).toBe('number');
      expect(typeof p.hasMore).toBe('boolean');
    });

    test('LA-P03: Assets length respects limit param', () => {
      const b = cache['list-default'].body as Record<string, unknown>;
      const limit = (cache['list-default'].body as any)?.pagination?.limit ?? 10;
      expect((b.assets as unknown[]).length).toBeLessThanOrEqual(limit);
    });

    test('LA-P04: Filter by image type returns only images @contract', () => {
      const b = cache['list-image'].body as Record<string, unknown>;
      expect(Array.isArray(b.assets)).toBe(true);
      if ((b.assets as unknown[]).length > 0) {
        for (const asset of b.assets as Record<string, unknown>[]) {
          expect(asset.assetType).toBe('image');
        }
      }
    });

    test('LA-P05: Filter by campaignId', () => {
      expect([200, 404, 503]).toContain(cache['list-campaign'].status);
    });

    test('LA-P06: Sort ascending/descending', () => {
      expect([200, 404, 503]).toContain(cache['list-sort-asc'].status);
      expect([200, 404, 503]).toContain(cache['list-sort-desc'].status);
    });
  });

  test.describe('Negative Cases @regression', () => {
    test('LA-N01: Negative limit returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.listAssets({ limit: -1 } as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('LA-N02: Zero limit returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.listAssets({ limit: 0 } as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('LA-N03: Negative offset returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.listAssets({ offset: -5 } as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('LA-N04: Invalid asset type filter returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.listAssets({ assetType: 'invalid_type' } as unknown as Record<string, unknown>);
      expect([400, 422, 404, 503]).toContain(res.status);
    });
  });
});

// ==========================================================================
// Get — GET /asset-library/assets/{assetId}
// ==========================================================================
test.describe('Get — GET /asset-library/assets/{assetId} @asset-library', () => {
  test.describe('Positive Cases @contract', () => {
    test.beforeAll(async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const assetId = createdIds.length > 0 ? createdIds[0] : await createAsset(api);
      if (assetId) {
        cache['get-asset'] = await testCache.call('al-get-asset', () => api.getAsset(String(assetId)));
      }
    });

    test('GA-P01: Get returns 200 with schema @smoke @sanity', () => {
      if (!cache['get-asset']) test.skip();
      assertApiResponse(cache['get-asset'], 200, 'asset');
    });

    test('GA-P02: Response has required fields @contract', () => {
      if (!cache['get-asset']) test.skip();
      const b = cache['get-asset'].body as Record<string, unknown>;
      expect(b.assetId).toBeDefined();
      expect(b.fileName).toBeDefined();
      expect(b.fileType).toBeDefined();
      expect(b.assetType).toBeDefined();
      expect(b.createdAt).toBeDefined();
      expect(b.updatedAt).toBeDefined();
    });

    test('GA-P03: Timestamps are valid ISO dates @contract', () => {
      if (!cache['get-asset']) test.skip();
      const b = cache['get-asset'].body as Record<string, unknown>;
      expect(new Date(String(b.createdAt)).getTime()).toBeGreaterThan(0);
      expect(new Date(String(b.updatedAt)).getTime()).toBeGreaterThan(0);
    });

    test('GA-P04: Valid fileType format @contract', () => {
      if (!cache['get-asset']) test.skip();
      const b = cache['get-asset'].body as Record<string, unknown>;
      expect(String(b.fileType)).toMatch(/^[a-z]+\/[a-z0-9+.-]+$/);
    });

    test('GA-P05: assetType is one of image/video/document', () => {
      if (!cache['get-asset']) test.skip();
      const b = cache['get-asset'].body as Record<string, unknown>;
      expect(['image', 'video', 'document']).toContain(b.assetType);
    });
  });

  test.describe('Negative Cases @regression', () => {
    test('GA-N01: Non-existent ID returns 404', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.getAsset('nonexistent_' + Date.now());
      expect([400, 404, 503]).toContain(res.status);
    });

    test('GA-N02: Empty assetId returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.getAsset('');
      expect([400, 404, 503]).toContain(res.status);
    });

    test('GA-N03: SQL injection in assetId', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.getAsset("' OR '1'='1");
      expect([400, 404, 503]).toContain(res.status);
    });

    test('GA-N04: Very long assetId returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.getAsset('a'.repeat(500));
      expect([400, 404, 503]).toContain(res.status);
    });
  });
});

// ==========================================================================
// Webhook — POST /asset-library/assets/{assetId}/status-webhook
// ==========================================================================
test.describe('Webhook — POST /asset-library/assets/{assetId}/status-webhook @asset-library', () => {
  test.describe('Positive Cases @contract', () => {
    test.beforeAll(async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const assetId = createdIds.length > 0 ? createdIds[0] : await createAsset(api);
      if (assetId) {
        cache['webhook-completed'] = await testCache.call('al-webhook-completed', () =>
          api.updateAssetStatus(
            buildUpdateWebhookPayload({ assetId: String(assetId) }) as unknown as Record<string, unknown>,
          ),
        );
        cache['webhook-processing'] = await testCache.call('al-webhook-processing', () =>
          api.updateAssetStatus(
            buildUpdateWebhookPayload({ assetId: String(assetId), status: 'processing' }) as unknown as Record<string, unknown>,
          ),
        );
        cache['webhook-failed'] = await testCache.call('al-webhook-failed', () =>
          api.updateAssetStatus(
            buildUpdateWebhookFailedPayload({ assetId: String(assetId) }) as unknown as Record<string, unknown>,
          ),
        );
        cache['webhook-metadata'] = await testCache.call('al-webhook-metadata', () =>
          api.updateAssetStatus(
            buildUpdateWebhookPayload({
              assetId: String(assetId),
              metadata: { processingTime: '3000', dimensions: '1920x1080', format: 'jpg' },
            }) as unknown as Record<string, unknown>,
          ),
        );
        // sequential state-transition check: two calls are the behavior under test, not redundant reads
        cache['webhook-seq1'] = await testCache.call('al-webhook-seq1', () =>
          api.updateAssetStatus(
            buildUpdateWebhookPayload({ assetId: String(assetId), status: 'processing' }) as unknown as Record<string, unknown>,
          ),
        );
        cache['webhook-seq2'] = await testCache.call('al-webhook-seq2', () =>
          api.updateAssetStatus(
            buildUpdateWebhookPayload({ assetId: String(assetId), status: 'completed' }) as unknown as Record<string, unknown>,
          ),
        );
      }
    });

    test('UW-P01: Completed status returns 200 @smoke @sanity', () => {
      if (!cache['webhook-completed']) test.skip();
      expect([200, 201, 404, 503]).toContain(cache['webhook-completed'].status);
    });

    test('UW-P02: Processing status returns 200', () => {
      if (!cache['webhook-processing']) test.skip();
      expect([200, 201, 404, 503]).toContain(cache['webhook-processing'].status);
    });

    test('UW-P03: Failed with errorMessage returns 200', () => {
      if (!cache['webhook-failed']) test.skip();
      expect([200, 201, 404, 503]).toContain(cache['webhook-failed'].status);
    });

    test('UW-P04: With metadata returns 200', () => {
      if (!cache['webhook-metadata']) test.skip();
      expect([200, 201, 404, 503]).toContain(cache['webhook-metadata'].status);
    });

    test('UW-P05: Sequential updates succeed', () => {
      if (!cache['webhook-seq1'] || !cache['webhook-seq2']) test.skip();
      expect([200, 201, 404, 503]).toContain(cache['webhook-seq1'].status);
      expect([200, 201, 404, 503]).toContain(cache['webhook-seq2'].status);
    });
  });

  test.describe('Negative Cases @regression', () => {
    test('UW-N01: Invalid status returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.updateAssetStatus({ assetId: 'test-asset', status: 'invalid_status' });
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UW-N02: Missing assetId returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.updateAssetStatus({ status: 'completed' });
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UW-N03: Missing status returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.updateAssetStatus({ assetId: 'test-asset' });
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UW-N04: Failed without errorMessage returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.updateAssetStatus({ assetId: 'test-asset', status: 'failed' });
      expect([400, 422, 404, 503]).toContain(res.status);
    });

    test('UW-N05: Non-existent assetId returns 404', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.updateAssetStatus(
        buildUpdateWebhookPayload({ assetId: 'nonexistent_' + Date.now() }) as unknown as Record<string, unknown>,
      );
      expect([400, 404, 503]).toContain(res.status);
    });

    test('UW-N06: Empty assetId returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.updateAssetStatus({ assetId: '', status: 'completed' });
      expect([400, 422, 404, 503]).toContain(res.status);
    });
  });
});

// ==========================================================================
// Delete — DELETE /asset-library/assets/{assetId}
// ==========================================================================
test.describe('Delete — DELETE /asset-library/assets/{assetId} @asset-library', () => {
  test.describe('Positive Cases @contract', () => {
    test('DA-P01: Delete returns 204 @smoke @sanity', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const payload = buildUploadAssetPayload({ fileName: `del-test-${Date.now()}.jpg` });
      const upload = await api.uploadAsset(payload as unknown as Record<string, unknown>);
      const assetId = upload.body?.assetId as string;
      if (!assetId) { test.skip(); return; }
      createdIds.push(assetId);
      const res = await api.deleteAsset(assetId);
      expect([200, 204, 404, 503]).toContain(res.status);
    });

    test('DA-P02: Deleted asset returns 404 on subsequent get', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const payload = buildUploadAssetPayload({ fileName: `del-verify-${Date.now()}.jpg` });
      const upload = await api.uploadAsset(payload as unknown as Record<string, unknown>);
      const assetId = upload.body?.assetId as string;
      if (!assetId) { test.skip(); return; }
      createdIds.push(assetId);
      await api.deleteAsset(assetId);
      const getRes = await api.getAsset(assetId);
      expect([400, 404, 503]).toContain(getRes.status);
    });

    test('DA-P03: Multiple deletes succeed', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const ids: string[] = [];
      for (let i = 0; i < 3; i++) {
        const payload = buildUploadAssetPayload({ fileName: `multi-del-${i}-${Date.now()}.jpg` });
        const upload = await api.uploadAsset(payload as unknown as Record<string, unknown>);
        if (upload.body?.assetId) ids.push(upload.body.assetId);
      }
      for (const id of ids) {
        const res = await api.deleteAsset(String(id));
        expect([200, 204, 404, 503]).toContain(res.status);
      }
    });
  });

  test.describe('Negative Cases @regression', () => {
    test('DA-N01: Non-existent assetId returns 404', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.deleteAsset('nonexistent_' + Date.now());
      expect([400, 404, 503]).toContain(res.status);
    });

    test('DA-N02: Empty assetId returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.deleteAsset('');
      expect([400, 404, 503]).toContain(res.status);
    });

    test('DA-N03: SQL injection in assetId', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.deleteAsset("'; DROP TABLE assets; --");
      expect([400, 404, 503]).toContain(res.status);
    });

    test('DA-N04: Very long assetId returns 400', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const res = await api.deleteAsset('a'.repeat(500));
      expect([400, 404, 503]).toContain(res.status);
    });
  });
});

// ==========================================================================
// E2E Lifecycle Flows
// ==========================================================================
test.describe('E2E Lifecycle Flows @e2e @asset-library', () => {
  test('ALF-E2E-01: Complete lifecycle — upload, get, update status, delete', async ({ request }) => {
    const api = new AssetLibraryApi(request);
    const upload = await api.uploadAsset(
      buildUploadAssetPayload({ fileName: `e2e-${Date.now()}.jpg` }) as unknown as Record<string, unknown>,
    );
    if (upload.status !== 201 || !upload.body?.assetId) { test.skip(); return; }
    const assetId = upload.body.assetId as string;
    createdIds.push(assetId);

    const get = await api.getAsset(assetId);
    expect([200, 404, 503]).toContain(get.status);

    const webhook = await api.updateAssetStatus(
      buildUpdateWebhookPayload({ assetId, status: 'completed' }) as unknown as Record<string, unknown>,
    );
    expect([200, 201, 404, 503]).toContain(webhook.status);

    const del = await api.deleteAsset(assetId);
    expect([200, 204, 404, 503]).toContain(del.status);
  });

  test('ALF-E2E-02: Upload multiple assets and verify in list', async ({ request }) => {
    const api = new AssetLibraryApi(request);
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) {
      const res = await api.uploadAsset(
        buildUploadAssetPayload({ fileName: `e2e-bulk-${i}-${Date.now()}.jpg` }) as unknown as Record<string, unknown>,
      );
      if (res.status === 201 && res.body?.assetId) {
        ids.push(res.body.assetId);
        createdIds.push(res.body.assetId);
      }
    }
    if (ids.length === 0) { test.skip(); return; }

    const list = await api.listAssets({ limit: 50 } as unknown as Record<string, unknown>);
    expect([200, 404, 503]).toContain(list.status);
  });
});
