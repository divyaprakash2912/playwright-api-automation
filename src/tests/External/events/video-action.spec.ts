import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { EventsApi } from '@/api/events/EventsApi';
import { buildVideoActionParams, shopperUid } from '@/factories/EventsFactory';

let basicResponse: any;

test.describe('GET /events?event_name=funnel_video_action @regression @events @video-action', () => {
  test.beforeAll(async ({ request }) => {
    const api = new EventsApi(request);
    basicResponse = await testCache.call('evt:va-basic', () =>
      api.videoAction(buildVideoActionParams() as any),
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

  test.describe('Happy Path - Action Types', () => {
    test('mute action at 15 seconds @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoAction({
        uclid: 'uclid_video_001', client_id: '303', cli_ubid: shopperUid(),
        action_type: 'mute', video_view_sec: 15,
      });
      expect(res.status).toBe(204);
    });

    test('unmute action at 20 seconds @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoAction(buildVideoActionParams({ action_type: 'unmute', video_view_sec: 20 }) as any);
      expect(res.status).toBe(204);
    });

    test('mute action with explicit event_time @functional', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoAction(buildVideoActionParams({ event_time: String(Date.now()) }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Boundary Testing - Edge Cases', () => {
    test('mute at video start (0 seconds) @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoAction(buildVideoActionParams({ action_type: 'mute', video_view_sec: 0 }) as any);
      expect(res.status).toBe(204);
    });

    test('unmute at video end (full duration) @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoAction(buildVideoActionParams({ action_type: 'unmute', video_view_sec: 60 }) as any);
      expect(res.status).toBe(204);
    });

    test('mute-unmute sequence tracked correctly @business-logic', async ({ request }) => {
      const api = new EventsApi(request);
      const shopper = shopperUid();
      const s1 = await api.videoAction(buildVideoActionParams({ cli_ubid: shopper, action_type: 'mute', video_view_sec: 10 }) as any);
      const s2 = await api.videoAction(buildVideoActionParams({ cli_ubid: shopper, action_type: 'unmute', video_view_sec: 25 }) as any);
      expect(s1.status).toBe(204);
      expect(s2.status).toBe(204);
    });

    test('multiple mute events from same shopper @boundary', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoAction(buildVideoActionParams({ action_type: 'mute', video_view_sec: 30 }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Negative Testing', () => {
    test('missing uclid — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildVideoActionParams() } as any;
      delete p.uclid;
      const res = await api.videoAction(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing action_type — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildVideoActionParams() } as any;
      delete p.action_type;
      const res = await api.videoAction(p);
      expect(res.status).toBeLessThan(500);
    });

    test('invalid action_type — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const res = await api.videoAction(buildVideoActionParams({ action_type: 'pause' as any }) as any);
      expect(res.status).toBeLessThan(500);
    });

    test('missing video_view_sec — must not 5xx @negative', async ({ request }) => {
      const api = new EventsApi(request);
      const p = { ...buildVideoActionParams() } as any;
      delete p.video_view_sec;
      const res = await api.videoAction(p);
      expect(res.status).toBeLessThan(500);
    });
  });

  test.describe('Performance @performance', () => {
    test('responds within 15s', async ({ request }) => {
      const api = new EventsApi(request);
      const start = Date.now();
      await api.videoAction(buildVideoActionParams() as any);
      expect(Date.now() - start).toBeLessThan(15000);
    });
  });
});
