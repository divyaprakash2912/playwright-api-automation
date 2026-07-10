import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { EventsApi } from '@/api/events/EventsApi';
import { buildVideoProgressParams, shopperUid } from '@/factories/EventsFactory';

let basicResponse: any;

test.describe('GET /events?event_name=funnel_video_progress @regression @events @video-progress', () => {
  test.beforeAll(async ({ request }) => {
    const api = new EventsApi(request);
    basicResponse = await testCache.call('evt:vpr-basic', () =>
      api.videoProgress(buildVideoProgressParams() as any),
    );
  });

  test.afterAll(() => { testCache.clear(); });

  test.describe('Contract Validation', () => {
    test('returns 204 No Content', { tag: ['@contract', '@smoke'] }, () => {
      expect(basicResponse.status).toBe(204);
    });

    test('response body is empty on success', { tag: ['@contract'] }, () => {
      expect(basicResponse.body === null || JSON.stringify(basicResponse.body) === '{}').toBeTruthy();
    });

    test('no authentication required', { tag: ['@contract', '@security'] }, () => {
      expect(basicResponse.status).not.toBe(401);
      expect(basicResponse.status).not.toBe(403);
    });
  });

  test.describe('Happy Path - Progress Milestones', () => {
    test('required fields only @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoProgress({
        uclid: 'uclid_vp_001', client_id: '303', cli_ubid: shopperUid(),
        video_view_sec: 15, video_duration_sec: 30,
      });
      expect(res.status).toBe(204);
    });

    test('progress at 25% milestone @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoProgress(buildVideoProgressParams({ video_view_sec: 8, video_duration_sec: 30 }) as any);
      expect(res.status).toBe(204);
    });

    test('progress at 50% milestone @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoProgress(buildVideoProgressParams({ video_view_sec: 15, video_duration_sec: 30 }) as any);
      expect(res.status).toBe(204);
    });

    test('progress at 75% milestone @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoProgress(buildVideoProgressParams({ video_view_sec: 23, video_duration_sec: 30 }) as any);
      expect(res.status).toBe(204);
    });

    test('video fully watched (view_sec = duration_sec) @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoProgress(buildVideoProgressParams({ video_view_sec: 30, video_duration_sec: 30 }) as any);
      expect(res.status).toBe(204);
    });

    test('progress with explicit event_time @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoProgress(buildVideoProgressParams({ event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Boundary Testing - Edge Cases', () => {
    test('video progress at start (0 seconds) @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoProgress(buildVideoProgressParams({ video_view_sec: 0, video_duration_sec: 60 }) as any);
      expect(res.status).toBe(204);
    });

    test('long-form video (1 hour) @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoProgress(buildVideoProgressParams({ video_view_sec: 1800, video_duration_sec: 3600 }) as any);
      expect(res.status).toBe(204);
    });

    test('short video (5 seconds) @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoProgress(buildVideoProgressParams({ video_view_sec: 3, video_duration_sec: 5 }) as any);
      expect(res.status).toBe(204);
    });

    test('multiple progress events for same video @business-logic', async ({ request }) => {
      const api = new EventsApi(request);
      const shopper = shopperUid();
      const duration = 60;
      for (const viewSec of [15, 30, 45, 60]) {
        const res = await testCache.call(`evt:vpr-multi-${viewSec}`, () =>
          api.videoProgress(buildVideoProgressParams({ cli_ubid: shopper, video_view_sec: viewSec, video_duration_sec: duration }) as any),
        );
        expect(res.status).toBe(204);
      }
    });
  });

  test.describe('Negative Testing', () => {
    test('missing uclid — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildVideoProgressParams() } as any;
      delete p.uclid;
      const res = await api.videoProgress(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing video_view_sec — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildVideoProgressParams() } as any;
      delete p.video_view_sec;
      const res = await api.videoProgress(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing video_duration_sec — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildVideoProgressParams() } as any;
      delete p.video_duration_sec;
      const res = await api.videoProgress(p);
      expect(res.status).toBeLessThan(500);
    });

    test('view_sec greater than duration — must not 5xx @negative @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoProgress(buildVideoProgressParams({ video_view_sec: 60, video_duration_sec: 30 }) as any);
      expect(res.status).toBeLessThan(500);
    });

    test('missing client_id — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildVideoProgressParams() } as any;
      delete p.client_id;
      const res = await api.videoProgress(p);
      expect(res.status).toBeLessThan(500);
    });
  });

  test.describe('Idempotency @idempotency', () => {
    test('same progress event fired twice returns 204 both times', async ({ request }) => {
      const api = new EventsApi(request);
      const params = buildVideoProgressParams({ video_view_sec: 15, video_duration_sec: 30 });
      const s1 = await api.videoProgress(params as any);
      expect(s1.status).toBe(204);
      const s2 = await api.videoProgress(params as any);
      expect(s2.status).toBe(204);
    });
  });

  test.describe('Performance @performance', () => {
    test('responds within 15s', async ({ request }) => {
      const api = new EventsApi(request);
      const start = Date.now();
      await api.videoProgress(buildVideoProgressParams() as any);
      expect(Date.now() - start).toBeLessThan(15000);
    });
  });
});
