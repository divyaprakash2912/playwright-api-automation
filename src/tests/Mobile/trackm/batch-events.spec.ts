import { test, expect, testCache } from '@/fixtures/apiFixture';
import { TrackmApi } from '@/api/events/TrackmApi';
import { buildBatchEvent, buildBatchEventsRequest } from '@/factories/EventsFactory';

test.describe('TrackM Batch Events @regression @mobile', () => {
  test.afterAll(() => { testCache.clear(); });

  test.describe('POST /events/batch', () => {
    test('returns 200 with success: true', { tag: ['@contract', '@smoke', '@sanity'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const body = buildBatchEventsRequest([
        buildBatchEvent('funnel_impression'),
        buildBatchEvent('viewproduct', { sku_id: 'SKU_TEST' }),
      ]);
      const res = await api.batchEvents(body as any);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test('accepts up to 50 events @functional', async ({ request }) => {
      const api = new TrackmApi(request);
      const events = Array.from({ length: 50 }, (_, i) => buildBatchEvent('funnel_impression', { sku_id: `SKU_${i}` }));
      const res = await api.batchEvents(buildBatchEventsRequest(events) as any);
      expect(res.status).toBe(200);
    });

    test('single event in batch @functional', async ({ request }) => {
      const api = new TrackmApi(request);
      const body = buildBatchEventsRequest([buildBatchEvent('funnel_impression')]);
      const res = await api.batchEvents(body as any);
      expect(res.status).toBe(200);
    });
  });

  test.describe('Negative @negative', () => {
    test('empty events array returns 400', async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.batchEvents({ events: [] } as any);
      expect(res.status).toBe(400);
    });

    test('missing client_id in event returns 400', async ({ request }) => {
      const api = new TrackmApi(request);
      const body = { events: [{ event_name: 'funnel_impression' }] };
      const res = await api.batchEvents(body as any);
      expect(res.status).toBe(400);
    });
  });
});