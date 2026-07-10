import { test, expect, testCache } from '@/fixtures/apiFixture';
import { ENGAGE_ENDPOINTS } from '@/constants/endpoints';

const BASE_URL = process.env['BASE_URL'] ?? 'https://test.onlinesales.ai';

function engageHeaders(): Record<string, string> {
  return {
    'x-ua-token': process.env['X_UA_TOKEN'] ?? 'test-token',
    'x-ubid': process.env['X_UBID'] ?? process.env['UBID'] ?? 'unique12345',
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

test.describe('Engage Service Utility Endpoints @regression @internal @engage', () => {
  test.describe('GET /engageService/ping', () => {
    let pingResponse: { status: number; body: Record<string, unknown> };
    let pingNoAuthResponse: { status: number; body: Record<string, unknown> };

    test.beforeAll(async ({ request }) => {
      const pingUrl = `${BASE_URL}${ENGAGE_ENDPOINTS.PING}?jsonQuery=${encodeURIComponent(JSON.stringify({ application: 'test' }))}`;

      pingResponse = await testCache.call('engage-ping-auth', async () => {
        const res = await request.get(pingUrl, { headers: engageHeaders() });
        return { status: res.status(), body: await res.json() };
      });

      pingNoAuthResponse = await testCache.call('engage-ping-no-auth', async () => {
        const res = await request.get(pingUrl);
        return { status: res.status(), body: await res.json() };
      });
    });

    test('should return health status', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      expect(pingResponse.status).toBe(200);
      expect(pingResponse.body.health).toBe('ok!');
    });

    test('should work without authentication headers', { tag: ['@contract'] }, () => {
      expect(pingNoAuthResponse.status).toBe(200);
      expect(pingNoAuthResponse.body.health).toBe('ok!');
    });

    test('should support JSON query parameter', { tag: ['@regression'] }, async ({ request }) => {
      const url = `${BASE_URL}${ENGAGE_ENDPOINTS.PING}?jsonQuery=${encodeURIComponent(JSON.stringify({ application: 'iristestApplication' }))}`;
      const res = await request.get(url);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.health).toBe('ok!');
    });

    test('should handle missing jsonQuery parameter', { tag: ['@regression'] }, async ({ request }) => {
      const url = `${BASE_URL}${ENGAGE_ENDPOINTS.PING}`;
      const res = await request.get(url);
      expect([200, 400]).toContain(res.status());
    });

    test('should respond quickly', { tag: ['@performance'] }, async ({ request }) => {
      const url = `${BASE_URL}${ENGAGE_ENDPOINTS.PING}?jsonQuery=${encodeURIComponent(JSON.stringify({ application: 'test' }))}`;
      const start = Date.now();
      await request.get(url);
      expect(Date.now() - start).toBeLessThan(1000);
    });
  });

  test.describe('Invalid Endpoints', () => {
    test('should return 404 for non-existent endpoint', { tag: ['@contract'] }, async ({ request }) => {
      const url = `${BASE_URL}/engageService/campaignT`;
      const res = await request.get(url, { headers: engageHeaders() });
      expect(res.status()).toBe(404);
      const body = await res.json();
      expect(body).toHaveProperty('error');
    });

    test('should return ERROR_NOT_FOUND for invalid paths', { tag: ['@contract'] }, async ({ request }) => {
      const url = `${BASE_URL}/engageService/invalidResource`;
      const res = await request.get(url, { headers: engageHeaders() });
      expect(res.status()).toBe(404);
    });

    test('should include requestId in error response', { tag: ['@contract'] }, async ({ request }) => {
      const url = `${BASE_URL}/engageService/nonexistent`;
      const res = await request.get(url, { headers: engageHeaders() });
      expect(res.status()).toBe(404);
      const body = await res.json();
      expect(body.requestId).toBeTruthy();
    });
  });

  test.describe('HTTP Method Validation', () => {
    const campaignUrl = `${BASE_URL}${ENGAGE_ENDPOINTS.CREATE_CAMPAIGN}`;
    const fetchUrl = `${BASE_URL}${ENGAGE_ENDPOINTS.FETCH_CAMPAIGNS}?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: 303, entityType: 'AGENCY' }))}`;

    test('should reject PATCH on campaign endpoint', { tag: ['@contract'] }, async ({ request }) => {
      const res = await request.patch(campaignUrl, { headers: engageHeaders(), data: { test: 'data' } });
      expect([405, 404, 400]).toContain(res.status());
    });

    test('should reject GET on campaign creation', { tag: ['@contract'] }, async ({ request }) => {
      const res = await request.get(campaignUrl, { headers: engageHeaders() });
      expect([405, 404, 400]).toContain(res.status());
    });

    test('should reject DELETE on campaign fetch', { tag: ['@contract'] }, async ({ request }) => {
      const res = await request.delete(fetchUrl, { headers: engageHeaders() });
      expect([405, 404, 400]).toContain(res.status());
    });
  });

  test.describe('Content Type Handling', () => {
    test('should handle JSON content type correctly', { tag: ['@contract'] }, async ({ request }) => {
      const url = `${BASE_URL}${ENGAGE_ENDPOINTS.PING}?jsonQuery=${encodeURIComponent(JSON.stringify({ application: 'test' }))}`;
      const res = await request.get(url, { headers: { ...engageHeaders(), 'Content-Type': 'application/json' } });
      expect(res.status()).toBe(200);
      const ct = res.headers()['content-type'] ?? res.headers()['Content-Type'] ?? '';
      expect(ct).toContain('application/json');
    });
  });

  test.describe('Security Headers', () => {
    test('should include x-content-type-options header', { tag: ['@contract'] }, async ({ request }) => {
      const url = `${BASE_URL}${ENGAGE_ENDPOINTS.PING}?jsonQuery=${encodeURIComponent(JSON.stringify({ application: 'test' }))}`;
      const res = await request.get(url);
      expect(res.status()).toBe(200);
      const h = res.headers();
      expect(h['x-content-type-options']).toBe('nosniff');
    });

    test('should include x-frame-options header', { tag: ['@contract'] }, async ({ request }) => {
      const url = `${BASE_URL}${ENGAGE_ENDPOINTS.PING}?jsonQuery=${encodeURIComponent(JSON.stringify({ application: 'test' }))}`;
      const res = await request.get(url);
      expect(res.status()).toBe(200);
      const h = res.headers();
      expect(h['x-frame-options']).toBeTruthy();
    });

    test('should return no-cache directive', { tag: ['@contract'] }, async ({ request }) => {
      const url = `${BASE_URL}${ENGAGE_ENDPOINTS.PING}?jsonQuery=${encodeURIComponent(JSON.stringify({ application: 'test' }))}`;
      const res = await request.get(url);
      expect(res.status()).toBe(200);
      const cc = res.headers()['cache-control'] ?? '';
      expect(cc).toContain('no-cache');
    });

    test('should include HSTS header', { tag: ['@contract'] }, async ({ request }) => {
      const url = `${BASE_URL}${ENGAGE_ENDPOINTS.PING}?jsonQuery=${encodeURIComponent(JSON.stringify({ application: 'test' }))}`;
      const res = await request.get(url);
      expect(res.status()).toBe(200);
      const hsts = res.headers()['strict-transport-security'];
      expect(hsts).toBeTruthy();
    });
  });
});
