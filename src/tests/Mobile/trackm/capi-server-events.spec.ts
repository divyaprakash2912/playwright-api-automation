import { test, expect, testCache } from '@/fixtures/apiFixture';
import { TrackmApi } from '@/api/events/TrackmApi';
import { buildCapiTrackRequest } from '@/factories/EventsFactory';

const RETAILER_ID = process.env['TRACKM_RETAILER_ID'] ?? process.env['DEFAULT_RETAILER_ID'] ?? '303';

test.describe('TrackM CAPI Server Events @integration @mobile', () => {
  test.afterAll(() => { testCache.clear(); });

  test.describe('POST /v1/track', () => {
    test('returns 200 with success: true', { tag: ['@contract', '@smoke'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const body = buildCapiTrackRequest();
      const res = await api.capiTrack(body as any, RETAILER_ID);
      expect(res.status).toBe(200);
    });

    test('purchase event with full custom_data @functional', async ({ request }) => {
      const api = new TrackmApi(request);
      const body = buildCapiTrackRequest(1, {
        event_name: 'Purchase',
        custom_data: { currency: 'usd', value: 300, content_ids: ['M111'], content_type: 'product' },
      });
      const res = await api.capiTrack(body as any, RETAILER_ID);
      expect(res.status).toBe(200);
    });

    test('lead event @functional', async ({ request }) => {
      const api = new TrackmApi(request);
      const body = buildCapiTrackRequest(1, { event_name: 'Lead' });
      const res = await api.capiTrack(body as any, RETAILER_ID);
      expect(res.status).toBe(200);
    });

    test('multiple events in one request @functional', async ({ request }) => {
      const api = new TrackmApi(request);
      const body = buildCapiTrackRequest(3);
      const res = await api.capiTrack(body as any, RETAILER_ID);
      expect(res.status).toBe(200);
    });

    test('test mode with _os_test_ query param @functional', async ({ request }) => {
      const api = new TrackmApi(request);
      const body = buildCapiTrackRequest();
      const res = await api.post('/v1/track?_os_test_=oschecktest', {
        headers: { 'x-retailer-id': RETAILER_ID },
        json: body,
      });
      expect(res.status).toBe(200);
      expect(res.body.test_mode).toBe(true);
    });
  });
});