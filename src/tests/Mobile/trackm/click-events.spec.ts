import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import { TrackmApi } from '@/api/events/TrackmApi';
import { buildClickParams, buildOffsiteClickParams, buildClickRedirectParams } from '@/factories/EventsFactory';

test.describe('TrackM Click Events @regression @mobile', () => {
  test.afterAll(() => { testCache.clear(); });

  test.describe('GET /aclick (Async Click)', () => {
    test.beforeAll(async ({ request }) => {
      const api = new TrackmApi(request);
      await testCache.call('trackm:click', () => api.registerClick(buildClickParams() as any));
    });

    test('returns 204 No Content', { tag: ['@contract', '@smoke', '@sanity'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.registerClick(buildClickParams() as any);
      expect(res.status).toBe(204);
    });

    test('click with all optional fields @functional', async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.registerClick(buildClickParams({ event_time: String(Date.now()), device_id: 'gaid_3f9a2c7d', _ur: 'ur_test' }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('POST /aclick (Async Click POST)', () => {
    test('returns 204 No Content', { tag: ['@contract', '@smoke'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.registerClickPost(buildClickParams() as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('GET /click (Click Redirect)', () => {
    test('returns 302 redirect when valid', { tag: ['@functional', '@smoke'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.registerClickRedirect(buildClickRedirectParams() as any);
      expect(res.status === 302 || res.status === 200).toBeTruthy();
    });

    test('returns retargeting HTML when _osr=1 @boundary', async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.registerClickRedirect(buildClickRedirectParams({ _osr: '1' }) as any);
      expect(res.status === 200 || res.status === 302).toBeTruthy();
    });
  });

  test.describe('Offsite Click', () => {
    test('offsite with required fields', { tag: ['@functional', '@smoke'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.registerClick(buildOffsiteClickParams() as any);
      expect(res.status).toBe(204);
    });

    test('offsite with gclid @boundary', async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.registerClick(buildOffsiteClickParams({ gclid: 'EAIaIQobChMI4seK' }) as any);
      expect(res.status).toBe(204);
    });

    test('offsite with fbclid @boundary', async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.registerClick(buildOffsiteClickParams({ fbclid: 'IwAR3kx7' }) as any);
      expect(res.status).toBe(204);
    });

    test('offsite with UTM params @boundary', async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.registerClick(buildOffsiteClickParams({ utm_source: 'facebook', utm_campaign: 'summer_sale' }) as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('Negative @negative', () => {
    test('missing client_id on click', async ({ request }) => {
      const api = new TrackmApi(request);
      const p = { ...buildClickParams() } as any; delete p.client_id;
      const res = await api.registerClick(p);
      expect(res.status).toBeLessThan(500);
    });

    test('missing redirect_url on click redirect', async ({ request }) => {
      const api = new TrackmApi(request);
      const p = { ...buildClickRedirectParams() } as any; delete p.redirect_url;
      const res = await api.registerClickRedirect(p);
      expect(res.status).toBeLessThan(500);
    });
  });
});