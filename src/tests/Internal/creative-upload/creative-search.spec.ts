import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { CreativeUploadApi } from '@/api/creative/CreativeUploadApi';

const cache: Record<string, ApiResponse> = {};

test.describe('GET /creativeUploadService/search — Creative Search @regression @internal @creative-upload', () => {
  test.describe('Positive Cases — Valid Search', () => {
    test.beforeAll(async ({ request }) => {
      const api = new CreativeUploadApi(request);

      cache['all-fields'] = await testCache.call('creative-search-all', () =>
        api.searchCreatives({
          clientId: 1234698,
          tags: 'email-template-builder-upload',
          type: 'IMAGE',
          width: 2800,
          height: 1867,
          status: 'READY',
        }),
      );

      cache['required'] = await testCache.call('creative-search-required', () =>
        api.searchCreatives({ clientId: 1234698 }),
      );
    });

    test.afterAll(() => {
      testCache.clear();
    });

    test('CS_001: All valid search fields @smoke @sanity @contract', () => {
      assertApiResponse(cache['all-fields'], 200, 'creativeSearch');
      expect(Array.isArray(cache['all-fields'].body.creatives)).toBe(true);
    });

    test('CS_002: Required fields only @contract', () => {
      expect(cache['required'].status).toBe(200);
      expect(cache['required'].body.creatives).toBeDefined();
      expect(Array.isArray(cache['required'].body.creatives)).toBe(true);
    });
  });

  test.describe('ClientId Validation', () => {
    test('CS_003: Valid clientId 1234698 @contract', () => {
      const res = cache['required'];
      expect(res.status).toBe(200);
      expect(res.body.creatives).toBeDefined();
      expect(Array.isArray(res.body.creatives)).toBe(true);
    });

    test('CS_004: Max int clientId @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 2147483647 });
      expect([200, 400, 404]).toContain(res.status);
    });

    test('CS_005: clientId as 0 @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 0 });
      expect([200, 400, 404]).toContain(res.status);
    });

    test('CS_006: clientId as negative @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: -1 });
      expect([200, 400, 404]).toContain(res.status);
    });

    test('CS_007: clientId as decimal @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698.5 as never });
      expect([200, 400, 404]).toContain(res.status);
    });

    test('CS_008: clientId as string @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: '1234698' as never });
      expect([200, 400, 404]).toContain(res.status);
    });

    test('CS_009: clientId with leading spaces @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: ' 1234698' as never });
      expect([200, 400, 404]).toContain(res.status);
    });

    test('CS_010: clientId with trailing spaces @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: '1234698 ' as never });
      expect([200, 400, 404]).toContain(res.status);
    });

    test('CS_011: Omitting clientId @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: undefined as never });
      expect([200, 400, 404]).toContain(res.status);
    });

    test('CS_012: clientId as special characters @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: '@#$$%' as never });
      expect([200, 400, 404]).toContain(res.status);
    });

    test('CS_013: SQL injection in clientId @security', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: "1' OR '1'='1" as never });
      expect([200, 400, 404]).toContain(res.status);
    });

    test('CS_014: clientId as empty string @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: '' as never });
      expect([200, 400, 404]).toContain(res.status);
    });
  });

  test.describe('Tags Validation', () => {
    test('CS_015: Valid single tag @contract', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: 'email-template-builder-upload' });
      expect(res.status).toBe(200);
    });

    test('CS_016: Tag with uppercase @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: 'EMAIL-TEMPLATE-BUILDER-UPLOAD' });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_017: Tag as single word @contract', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: 'marketing' });
      expect(res.status).toBe(200);
    });

    test('CS_018: Empty string tag @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: '' });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_019: Tag as number @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: 123 as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_020: Tag with special characters @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: '@#$%^&*()' });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_021: Tag with whitespace @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: ' email-template-builder-upload ' });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_022: Tag as boolean @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: true as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_023: SQL injection in tags @security', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: "'; DROP TABLE creatives; --" });
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('UserTags Validation', () => {
    test('CS_024: Valid single userTag as "promo" @contract', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: 'promo' });
      expect(res.status).toBe(200);
    });

    test('CS_025: Multiple userTags comma-separated @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: 'blackFriday,sale' });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_026: Tag longer than 50 chars @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: 'a'.repeat(51) });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_027: userTags as number @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: 123 as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_028: userTags as null @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: null as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_029: userTags as empty string @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: '' });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_030: userTags with uppercase @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: 'USERTAG' });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_031: Omitting userTags @regression', () => {
      expect(cache['required'].status).toBe(200);
    });

    test('CS_032: userTags with special characters @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: '@#$%^&*()' });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_033: userTags as boolean @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: false as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_034: SQL injection in userTags @security', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, tags: "'; DROP TABLE creatives; --" });
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Type Validation', () => {
    test('CS_035: Valid type IMAGE @contract', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, type: 'IMAGE' });
      expect(res.status).toBe(200);
    });

    test('CS_036: Valid type VIDEO @contract', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, type: 'VIDEO' });
      expect(res.status).toBe(200);
    });

    test('CS_037: Invalid type GIF @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, type: 'GIF' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_038: Lowercase type @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, type: 'image' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_039: Type with leading spaces @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, type: ' IMAGE' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_040: Type with trailing spaces @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, type: 'IMAGE ' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_041: Type as numeric @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, type: 123 as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_042: Type as null @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, type: null as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_043: Type with special characters @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, type: '@#$%' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_044: Type as boolean @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, type: true as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_045: Omitting type @regression', () => {
      expect(cache['required'].status).toBe(200);
    });

    test('CS_046: SQL injection in type @security', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, type: "'; DROP TABLE creatives; --" as never });
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Width & Height Validation', () => {
    test('CS_047: Valid width 2800 @contract', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, width: 2800 });
      expect(res.status).toBe(200);
    });

    test('CS_048: width as 0 @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, width: 0 });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_049: width as negative @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, width: -500 });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_050: width as string @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, width: '2800' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_051: width with leading spaces @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, width: ' 2800' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_052: width with trailing spaces @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, width: '2800 ' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_053: width as float @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, width: 123.45 });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_054: width as word string @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, width: 'width' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_055: width with special characters @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, width: '@#%' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_056: SQL injection in width @security', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, width: "'; DROP TABLE creatives; --" as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_057: Omitting width @regression', () => {
      expect(cache['required'].status).toBe(200);
    });

    test('CS_058: Valid height 1867 @contract', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, height: 1867 });
      expect(res.status).toBe(200);
    });

    test('CS_059: height as 0 @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, height: 0 });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_060: height as negative @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, height: -100 });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_061: height as string @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, height: '1867' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_062: height with leading spaces @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, height: ' 1867' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_063: height with trailing spaces @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, height: '1867 ' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_064: height as float @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, height: 456.78 });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_065: height as word string @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, height: 'height' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_066: height as null @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, height: null as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_067: SQL injection in height @security', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, height: "'; DROP TABLE creatives; --" as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_068: Omitting height @regression', () => {
      expect(cache['required'].status).toBe(200);
    });
  });

  test.describe('Status Validation', () => {
    test('CS_069: Valid status READY @contract', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, status: 'READY' });
      expect(res.status).toBe(200);
    });

    test('CS_070: Status PENDING @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, status: 'PENDING' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_071: Invalid status DISABLED @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, status: 'DISABLED' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_072: Lowercase status @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, status: 'ready' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_073: Status with leading spaces @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, status: ' READY' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_074: Status with trailing spaces @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, status: 'READY ' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_075: Status as number @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, status: 123 as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_076: Status as boolean @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, status: false as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_077: Status with special characters @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, status: '@!$' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_078: SQL injection in status @security', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, status: "'; DROP TABLE creatives; --" as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_079: Omitting status @regression', () => {
      expect(cache['required'].status).toBe(200);
    });
  });

  test.describe('SizeInBytes Validation', () => {
    test('CS_080: Valid size 1048576 @contract', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, sizeInBytes: 1048576 });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_081: sizeInBytes as 0 @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, sizeInBytes: 0 });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_082: sizeInBytes as negative @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, sizeInBytes: -2048 });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_083: sizeInBytes as string @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, sizeInBytes: '1024' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_084: sizeInBytes with leading spaces @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, sizeInBytes: ' 1024' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_085: sizeInBytes with trailing spaces @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, sizeInBytes: '1024 ' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_086: sizeInBytes as float @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, sizeInBytes: 1024.50 });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_087: sizeInBytes with special chars @regression', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, sizeInBytes: '@@!!' as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_088: SQL injection in sizeInBytes @security', async ({ request }) => {
      const api = new CreativeUploadApi(request);
      const res = await api.searchCreatives({ clientId: 1234698, sizeInBytes: "'; DROP TABLE creatives; --" as never });
      expect([200, 400]).toContain(res.status);
    });

    test('CS_089: Omitting sizeInBytes @regression', () => {
      expect(cache['required'].status).toBe(200);
    });
  });

  test.describe('Authentication & Security', () => {
    test('CS_090: Missing x-ua-token header @security', async ({ request }) => {
      const url = `${process.env.BASE_URL ?? 'https://test.onlinesales.ai'}/creativeUploadService/search`;
      const res = await request.get(url, {
        headers: { Accept: 'application/json', 'x-ubid': 'unique12345' },
      });
      expect([401, 403, 404]).toContain(res.status());
    });

    test('CS_091: Missing x-ubid header @security', async ({ request }) => {
      const url = `${process.env.BASE_URL ?? 'https://test.onlinesales.ai'}/creativeUploadService/search`;
      const res = await request.get(url, {
        headers: { Accept: 'application/json', 'x-ua-token': '3a0a3d0872605fcdf315a4845947d272' },
      });
      expect([401, 403, 404]).toContain(res.status());
    });

    test('CS_092: Missing both auth headers @security', async ({ request }) => {
      const url = `${process.env.BASE_URL ?? 'https://test.onlinesales.ai'}/creativeUploadService/search`;
      const res = await request.get(url, {
        headers: { Accept: 'application/json' },
      });
      expect([401, 403, 404]).toContain(res.status());
    });
  });
});
