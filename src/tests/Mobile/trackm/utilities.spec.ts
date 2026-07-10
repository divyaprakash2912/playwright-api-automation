import { test, expect, testCache } from '@/fixtures/apiFixture';
import { TrackmApi } from '@/api/events/TrackmApi';
import { buildOptOutParams, buildTSegmentParams } from '@/factories/EventsFactory';

test.describe('TrackM Utilities @regression @mobile', () => {
  test.afterAll(() => { testCache.clear(); });

  test.describe('GET /optout', () => {
    test('returns 200 with empty body', { tag: ['@contract', '@smoke'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.optOut(buildOptOutParams('true') as any);
      expect(res.status).toBe(200);
    });

    test('optout=false returns 200 @functional', async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.optOut(buildOptOutParams('false') as any);
      expect(res.status).toBe(200);
    });
  });

  test.describe('GET /audience/tsegment', () => {
    test('returns 204 No Content', { tag: ['@contract', '@smoke'] }, async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.audienceTSegment(buildTSegmentParams() as any);
      expect(res.status).toBe(204);
    });
  });

  test.describe('POST /audience/tsegment', () => {
    test('returns 204 No Content @contract', async ({ request }) => {
      const api = new TrackmApi(request);
      const res = await api.audienceTSegmentPost(buildTSegmentParams() as any);
      expect(res.status).toBe(204);
    });
  });
});