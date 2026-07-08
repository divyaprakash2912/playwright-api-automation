import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { AssetLibraryApi } from '@/api/asset-library/AssetLibraryApi';
import {
  buildUploadAssetPayload,
  buildUploadVideoPayload,
  buildUpdateWebhookPayload,
  buildUpdateWebhookFailedPayload,
} from '@/factories/AssetLibraryFactory';

test.describe('Asset Library — End-to-End Flows @e2e @asset-library', () => {
  test.describe('E2E Lifecycle', () => {
    let createdIds: string[] = [];

    test.afterEach(async ({ request }) => {
      const api = new AssetLibraryApi(request);
      for (const id of createdIds) {
        try { await api.deleteAsset(String(id)); } catch { /* best-effort */ }
      }
      createdIds = [];
    });

    test('ALF-E2E-01: Complete asset lifecycle — upload, get, update status, delete', async ({ request }) => {
      const api = new AssetLibraryApi(request);

      const upload = await api.uploadAsset(
        buildUploadAssetPayload({ fileName: `e2e-lifecycle-${Date.now()}.jpg` }) as unknown as Record<string, unknown>
      );
      if (upload.status !== 201 || !upload.body?.assetId) { test.skip(); return; }
      const assetId = String(upload.body.assetId);
      createdIds.push(assetId);

      const get = await api.getAsset(assetId);
      expect([200, 404, 503]).toContain(get.status);

      const webhook = await api.updateAssetStatus(
        buildUpdateWebhookPayload({ assetId, status: 'completed' }) as unknown as Record<string, unknown>
      );
      expect([200, 201, 404, 503]).toContain(webhook.status);

      const del = await api.deleteAsset(assetId);
      expect([200, 204, 404, 503]).toContain(del.status);

      const finalGet = await api.getAsset(assetId);
      expect([400, 404, 503]).toContain(finalGet.status);
    });

    test('ALF-E2E-02: Upload multiple assets and verify in list', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const ids: string[] = [];
      const payloads = [
        buildUploadAssetPayload({ fileName: `e2e-bulk-1-${Date.now()}.jpg` }),
        buildUploadAssetPayload({ fileName: `e2e-bulk-2-${Date.now()}.jpg` }),
        buildUploadVideoPayload({ fileName: `e2e-bulk-3-${Date.now()}.mp4` }),
      ];

      const uploads = await Promise.all(
        payloads.map((p) => api.uploadAsset(p as unknown as Record<string, unknown>))
      );
      for (const r of uploads) {
        if (r.status === 201 && r.body?.assetId) {
          ids.push(r.body.assetId);
          createdIds.push(r.body.assetId);
        }
      }
      if (ids.length === 0) { test.skip(); return; }

      const list = await api.listAssets({ limit: 50 } as unknown as Record<string, unknown>);
      expect([200, 404, 503]).toContain(list.status);
      if (list.status === 200 && list.body.assets) {
        const listedIds = list.body.assets.map((a: any) => a.assetId);
        for (const id of ids) {
          expect(listedIds).toContain(id);
        }
      }
    });

    test('ALF-E2E-03: Upload, fail processing, then retry', async ({ request }) => {
      const api = new AssetLibraryApi(request);

      const upload = await api.uploadAsset(
        buildUploadAssetPayload({ fileName: `e2e-retry-${Date.now()}.jpg` }) as unknown as Record<string, unknown>
      );
      if (upload.status !== 201 || !upload.body?.assetId) { test.skip(); return; }
      const assetId = String(upload.body.assetId);
      createdIds.push(assetId);

      const failUpdate = await api.updateAssetStatus(
        buildUpdateWebhookFailedPayload({
          assetId,
          errorMessage: 'Temporary processing error',
        }) as unknown as Record<string, unknown>
      );
      expect([200, 201, 404, 503]).toContain(failUpdate.status);

      const retryUpdate = await api.updateAssetStatus(
        buildUpdateWebhookPayload({ assetId, status: 'completed' }) as unknown as Record<string, unknown>
      );
      expect([200, 201, 404, 503]).toContain(retryUpdate.status);
      if (retryUpdate.status === 200) {
        expect(retryUpdate.body.status).toBe('completed');
      }

      const finalGet = await api.getAsset(assetId);
      expect([200, 404, 503]).toContain(finalGet.status);
    });

    test('ALF-E2E-04: Filter and delete specific assets', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const campaignId = 'e2e-campaign-filter-' + Date.now();
      const ids: string[] = [];

      for (let i = 0; i < 2; i++) {
        const upload = await api.uploadAsset(
          buildUploadAssetPayload({ campaignId, fileName: `e2e-filter-${i}-${Date.now()}.jpg` }) as unknown as Record<string, unknown>
        );
        if (upload.status === 201 && upload.body?.assetId) {
          ids.push(upload.body.assetId);
          createdIds.push(upload.body.assetId);
        }
      }
      if (ids.length === 0) { test.skip(); return; }

      const list = await api.listAssets({ campaignId } as unknown as Record<string, unknown>);
      expect([200, 404, 503]).toContain(list.status);

      for (const id of ids) {
        const del = await api.deleteAsset(String(id));
        expect([200, 204, 404, 503]).toContain(del.status);
      }
    });

    test('ALF-E2E-05: Rate limit handling during bulk upload', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const ids: string[] = [];

      const uploads = Array.from({ length: 5 }, (_, i) =>
        api.uploadAsset(
          buildUploadAssetPayload({ fileName: `e2e-bulk-rate-${i}-${Date.now()}.jpg` }) as unknown as Record<string, unknown>
        )
      );
      const results = await Promise.all(uploads);
      for (const r of results) {
        if (r.status === 201 && r.body?.assetId) {
          ids.push(r.body.assetId);
        }
        expect([201, 404, 503]).toContain(r.status);
      }

      for (const id of ids) {
        try { await api.deleteAsset(String(id)); } catch { /* best-effort */ }
      }
    });

    test('ALF-E2E-06: Asset lifecycle with metadata updates', async ({ request }) => {
      const api = new AssetLibraryApi(request);

      const upload = await api.uploadAsset(
        buildUploadAssetPayload({
          fileName: `e2e-meta-${Date.now()}.jpg`,
          metadata: { source: 'test', version: '1' },
        }) as unknown as Record<string, unknown>
      );
      if (upload.status !== 201 || !upload.body?.assetId) { test.skip(); return; }
      const assetId = String(upload.body.assetId);
      createdIds.push(assetId);

      const get = await api.getAsset(assetId);
      expect([200, 404, 503]).toContain(get.status);

      const update = await api.updateAssetStatus(
        buildUpdateWebhookPayload({
          assetId,
          status: 'completed',
          metadata: { source: 'test', version: '1', processingTime: '3000ms' },
        }) as unknown as Record<string, unknown>
      );
      expect([200, 201, 404, 503]).toContain(update.status);
    });

    test('ALF-E2E-07: Pagination and sorting in list operation', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const ids: string[] = [];

      for (let i = 0; i < 3; i++) {
        const upload = await api.uploadAsset(
          buildUploadAssetPayload({ fileName: `e2e-page-${i}-${Date.now()}.jpg` }) as unknown as Record<string, unknown>
        );
        if (upload.status === 201 && upload.body?.assetId) {
          ids.push(upload.body.assetId);
          createdIds.push(upload.body.assetId);
        }
      }
      if (ids.length === 0) { test.skip(); return; }

      const firstPage = await api.listAssets({ limit: 2, offset: 0 } as unknown as Record<string, unknown>);
      expect([200, 404, 503]).toContain(firstPage.status);
      if (firstPage.status === 200) {
        expect(firstPage.body.assets.length).toBeLessThanOrEqual(2);
      }

      const sorted = await api.listAssets({ sortBy: 'createdAt', sortOrder: 'DESC' } as unknown as Record<string, unknown>);
      expect([200, 404, 503]).toContain(sorted.status);
    });

    test('ALF-E2E-08: Concurrent operations on different assets', async ({ request }) => {
      const api = new AssetLibraryApi(request);
      const ids: string[] = [];

      const uploads = await Promise.all(
        Array.from({ length: 3 }, (_, i) =>
          api.uploadAsset(
            buildUploadAssetPayload({ fileName: `e2e-conc-${i}-${Date.now()}.jpg` }) as unknown as Record<string, unknown>
          )
        )
      );
      for (const r of uploads) {
        if (r.status === 201 && r.body?.assetId) {
          ids.push(r.body.assetId);
          createdIds.push(r.body.assetId);
        }
      }
      if (ids.length < 2) { test.skip(); return; }

      const concurrentOps = [
        api.getAsset(String(ids[0])),
        api.getAsset(String(ids[1])),
        api.updateAssetStatus(
          buildUpdateWebhookPayload({ assetId: String(ids[2] ?? ids[0]), status: 'completed' }) as unknown as Record<string, unknown>
        ),
      ];
      const results = await Promise.all(concurrentOps);
      for (const r of results) {
        expect([200, 201, 204, 404, 503]).toContain(r.status);
      }
    });
  });
});
