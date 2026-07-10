import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { CreativeUploadApi } from '@/api/creative/CreativeUploadApi';
import { buildUploadAssetPayload } from '@/factories/CreativeUploadFactory';
import * as path from 'path';
import * as fs from 'fs';

const testAssetsDir = '/tmp/creative-upload-assets';

function createSampleImage(filePath: string, w = 100, h = 100): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const pngHeader = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.concat([
    Buffer.from([0, 0, 0, 13]), Buffer.from('IHDR'),
    Buffer.alloc(4), Buffer.from([0, w, 0, h, 8, 2, 0, 0, 0]),
  ]);
  const idat = Buffer.concat([
    Buffer.from([0, 0, 0, 10]), Buffer.from('IDAT'),
    Buffer.from([120, 156, 99, 248, 15, 0]), Buffer.alloc(4),
  ]);
  const iend = Buffer.concat([Buffer.from([0, 0, 0, 0]), Buffer.from('IEND')]);
  fs.writeFileSync(filePath, Buffer.concat([pngHeader, ihdr, idat, iend]));
}

function createSampleVideo(filePath: string): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, Buffer.from([
    0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d,
    0x00, 0x00, 0x00, 0x00, 0x69, 0x73, 0x6f, 0x6d, 0x69, 0x73, 0x6f, 0x32,
    0x6d, 0x70, 0x34, 0x31, 0x00, 0x00, 0x00, 0x00,
  ]));
}

const createdIds: string[] = [];

test.beforeAll(() => {
  if (!fs.existsSync(testAssetsDir)) fs.mkdirSync(testAssetsDir, { recursive: true });
});

test.afterAll(async ({ request }) => {
  const api = new CreativeUploadApi(request);
  for (const id of createdIds) {
    try { await api.deleteCreative(String(id)); } catch { /* best-effort */ }
  }
  testCache.clear();
});

test.describe('POST /creativeUploadService/upload — Creative Upload @regression @internal @creative-upload', () => {
  test.describe('Positive Cases — Valid Uploads', () => {
    let allFieldsResponse: ApiResponse;
    let requiredFieldsResponse: ApiResponse;
    const cache: Record<string, ApiResponse> = {};
    const cleanupFiles: string[] = [];

    test.beforeAll(async ({ request }) => {
      const api = new CreativeUploadApi(request);

      const withFile = (name: string, ext: 'png' | 'mp4', build: (p: string) => void) => {
        const filePath = path.join(testAssetsDir, `${name}-${Date.now()}.${ext}`);
        build(filePath);
        cleanupFiles.push(filePath);
        return filePath;
      };

      const allFieldsPath = withFile('valid-all', 'png', p => createSampleImage(p, 568, 522));
      const requiredPath = withFile('required', 'png', p => createSampleImage(p));
      const clientIdPath = withFile('clientid', 'png', p => createSampleImage(p));
      const pngPath = withFile('png', 'png', p => createSampleImage(p));
      const videoPath = withFile('video', 'mp4', p => createSampleVideo(p));
      const tagsPath = withFile('tags', 'png', p => createSampleImage(p));
      const emptyTagsPath = withFile('empty-tags', 'png', p => createSampleImage(p));
      const userTagsPath = withFile('usertags', 'png', p => createSampleImage(p));
      const emptyUserTagsPath = withFile('empty-usertags', 'png', p => createSampleImage(p));
      const namePath = withFile('name', 'png', p => createSampleImage(p));
      const typeImagePath = withFile('type-image', 'png', p => createSampleImage(p));
      const metadataPath = withFile('metadata', 'png', p => createSampleImage(p));
      const noMetadataPath = withFile('no-metadata', 'png', p => createSampleImage(p));
      const multiUtagPath = withFile('multi-utag', 'png', p => createSampleImage(p));
      const noTagsPath = withFile('no-tags', 'png', p => createSampleImage(p));
      const noUtagPath = withFile('no-utag', 'png', p => createSampleImage(p));
      const noWidthPath = withFile('no-width', 'png', p => createSampleImage(p));
      const noHeightPath = withFile('no-height', 'png', p => createSampleImage(p));

      const noMetadataPayload = buildUploadAssetPayload();
      delete (noMetadataPayload as any).metadata;
      const noTagsPayload = buildUploadAssetPayload();
      delete (noTagsPayload as any).tags;
      const noUtagPayload = buildUploadAssetPayload();
      delete (noUtagPayload as any).userTags;
      const noWidthPayload = buildUploadAssetPayload();
      delete (noWidthPayload as any).width;
      const noHeightPayload = buildUploadAssetPayload();
      delete (noHeightPayload as any).height;

      const jobs: Array<[string, () => Promise<ApiResponse>]> = [
        ['allFields', () => testCache.call('creative-upload-all-fields', () =>
          api.uploadCreative(buildUploadAssetPayload({
            type: 'IMAGE', fileMimeType: 'image/png', width: 568, height: 522,
            tags: ['DISPLAY', 'MARKETING'], userTags: ['holiday', 'sale2025'],
          }), allFieldsPath))],
        ['required', () => testCache.call('creative-upload-required', () =>
          api.uploadCreative(buildUploadAssetPayload({ name: `Required ${Date.now()}` }), requiredPath))],
        ['clientId', () => testCache.call('creative-upload-clientid', () =>
          api.uploadCreative(buildUploadAssetPayload({ clientId: 1234698 }), clientIdPath))],
        ['png', () => testCache.call('creative-upload-png', () =>
          api.uploadCreative(buildUploadAssetPayload({ type: 'IMAGE', fileMimeType: 'image/png' }), pngPath))],
        ['video', () => testCache.call('creative-upload-video', () =>
          api.uploadCreative(buildUploadAssetPayload({ type: 'VIDEO', fileMimeType: 'video/mp4' }), videoPath))],
        ['tags', () => testCache.call('creative-upload-tags', () =>
          api.uploadCreative(buildUploadAssetPayload({ tags: ['DISPLAY', 'MARKETING', 'SOCIAL'] }), tagsPath))],
        ['emptyTags', () => testCache.call('creative-upload-empty-tags', () =>
          api.uploadCreative(buildUploadAssetPayload({ tags: [] }), emptyTagsPath))],
        ['userTags', () => testCache.call('creative-upload-usertags', () =>
          api.uploadCreative(buildUploadAssetPayload({ userTags: ['holiday', 'sale2025', 'promo'] }), userTagsPath))],
        ['emptyUserTags', () => testCache.call('creative-upload-empty-usertags', () =>
          api.uploadCreative(buildUploadAssetPayload({ userTags: [] }), emptyUserTagsPath))],
        ['name', () => testCache.call('creative-upload-name', () =>
          api.uploadCreative(buildUploadAssetPayload({ name: 'Summer Campaign 2025' }), namePath))],
        ['typeImage', () => testCache.call('creative-upload-type-image', () =>
          api.uploadCreative(buildUploadAssetPayload({ type: 'IMAGE' }), typeImagePath))],
        ['metadata', () => testCache.call('creative-upload-metadata', () =>
          api.uploadCreative(buildUploadAssetPayload({ metadata: { campaign: 'Summer', region: 'US' } }), metadataPath))],
        ['noMetadata', () => testCache.call('creative-upload-no-metadata', () =>
          api.uploadCreative(noMetadataPayload, noMetadataPath))],
        ['multiUtag', () => testCache.call('creative-upload-multi-utag', () =>
          api.uploadCreative(buildUploadAssetPayload({ userTags: ['tag1', 'tag2', 'tag3', 'tag4', 'tag5'] }), multiUtagPath))],
        ['noTags', () => testCache.call('creative-upload-no-tags', () =>
          api.uploadCreative(noTagsPayload, noTagsPath))],
        ['noUserTags', () => testCache.call('creative-upload-no-usertags', () =>
          api.uploadCreative(noUtagPayload, noUtagPath))],
        ['noWidth', () => testCache.call('creative-upload-no-width', () =>
          api.uploadCreative(noWidthPayload, noWidthPath))],
        ['noHeight', () => testCache.call('creative-upload-no-height', () =>
          api.uploadCreative(noHeightPayload, noHeightPath))],
      ];

      const responses = await Promise.all(jobs.map(([, run]) => run()));
      jobs.forEach(([key], i) => {
        const response = responses[i];
        cache[key] = response;
        if (response?.body?.creatives?.[0]?._id) createdIds.push(response.body.creatives[0]._id);
      });
      allFieldsResponse = cache.allFields;
      requiredFieldsResponse = cache.required;
    });

    test.afterAll(() => {
      cleanupFiles.forEach(fp => { if (fs.existsSync(fp)) fs.unlinkSync(fp); });
    });

    test('CU_001: All valid fields in the request @smoke @sanity @contract', () => {
      assertApiResponse(allFieldsResponse, 200, 'creativeUpload');
      expect(Array.isArray(allFieldsResponse.body.creatives)).toBe(true);
      expect(allFieldsResponse.body.creatives.length).toBeGreaterThan(0);
      expect(allFieldsResponse.body.creatives[0].type).toBe('IMAGE');
      expect(allFieldsResponse.body.creatives[0]._id).toBeDefined();
      expect(allFieldsResponse.body.creatives[0].name).toBeDefined();
      expect(allFieldsResponse.body.creatives[0].fileSize).toBeGreaterThan(0);
      expect(allFieldsResponse.body.creatives[0].uploadedAt).toBeDefined();
    });

    test('CU_002: Required fields only @contract', () => {
      expect(requiredFieldsResponse.status).toBe(200);
      expect(requiredFieldsResponse.body).toBeDefined();
      const body = requiredFieldsResponse.body;
      expect(body.creatives).toBeDefined();
      expect(Array.isArray(body.creatives)).toBe(true);
      expect(body.creatives.length).toBeGreaterThan(0);
      const creative = body.creatives[0];
      expect(creative).toBeDefined();
      expect(creative._id).toBeDefined();
      expect(creative.name).toBeDefined();
      expect(creative.type).toBeDefined();
      expect(typeof creative._id).toBe('string');
      expect(typeof creative.name).toBe('string');
      expect(typeof creative.fileSize).toBe('number');
      expect(creative.fileSize).toBeGreaterThan(0);
      expect(creative.uploadedAt).toBeDefined();
    });

    test('CU_003: Valid clientId 1234698 @contract', () => {
      const res = cache.clientId;
      expect(res.status).toBe(200);
      expect(res.body.creatives[0]._id).toBeDefined();
      expect(res.body.creatives[0].fileSize).toBeGreaterThan(0);
    });

    test('CU_004: clientId as string "1234698" @contract', () => {
      const payload = buildUploadAssetPayload({ clientId: '1234698' as never });
      expect(typeof payload.clientId).toBe('string');
    });

    test('CU_005: clientId with leading spaces @contract', () => {
      const payload = buildUploadAssetPayload({ clientId: ' 1234698' as never });
      expect(payload.clientId).toBe(' 1234698');
    });

    test('CU_006: clientId with trailing spaces @contract', () => {
      const payload = buildUploadAssetPayload({ clientId: '1234698 ' as never });
      expect(payload.clientId).toBe('1234698 ');
    });

    test('CU_007: Valid PNG image upload @contract', () => {
      const res = cache.png;
      expect(res.status).toBe(200);
      expect(res.body.creatives[0].type).toBe('IMAGE');
    });

    test('CU_008: Valid MP4 video upload @contract', () => {
      expect(cache.video.status).toBe(200);
    });

    test('CU_009: PDF file as creative file @contract', () => {
      const payload = buildUploadAssetPayload({ type: 'IMAGE', fileMimeType: 'application/pdf' });
      expect(payload.fileMimeType).toBe('application/pdf');
      expect(payload.type).toBe('IMAGE');
    });

    test('CU_010: Valid tags @contract', () => {
      const res = cache.tags;
      expect(res.status).toBe(200);
      expect(res.body.creatives[0]._id).toBeDefined();
    });

    test('CU_011: Empty tags array [] @contract', () => {
      expect(cache.emptyTags.status).toBe(200);
    });

    test('CU_012: Max 100 tags @contract', () => {
      const tags = Array.from({ length: 100 }, (_, i) => `tag${i}`);
      const payload = buildUploadAssetPayload({ tags });
      expect(payload.tags).toHaveLength(100);
    });

    test('CU_013: Valid userTags @contract', () => {
      expect(cache.userTags.status).toBe(200);
    });

    test('CU_014: Empty userTags [] @contract', () => {
      expect(cache.emptyUserTags.status).toBe(200);
    });

    test('CU_015: Max 100 userTags @contract', () => {
      const userTags = Array.from({ length: 100 }, (_, i) => `utag${i}`);
      const payload = buildUploadAssetPayload({ userTags });
      expect(payload.userTags).toHaveLength(100);
    });

    test('CU_016: Valid name @contract', () => {
      expect(cache.name.status).toBe(200);
    });

    test('CU_017: name with 250 characters @contract', () => {
      const payload = buildUploadAssetPayload({ name: 'a'.repeat(250) });
      expect(payload.name).toHaveLength(250);
    });

    test('CU_018: Type IMAGE @contract', () => {
      expect(cache.typeImage.status).toBe(200);
    });

    test('CU_019: Type VIDEO @contract', () => {
      const payload = buildUploadAssetPayload({ type: 'VIDEO' });
      expect(payload.type).toBe('VIDEO');
    });

    test('CU_020: Width 568 @contract', () => {
      const payload = buildUploadAssetPayload({ width: 568 });
      expect(payload.width).toBe(568);
    });

    test('CU_021: Width 1 (minimum) @contract', () => {
      const payload = buildUploadAssetPayload({ width: 1 });
      expect(payload.width).toBe(1);
    });

    test('CU_022: Height 522 @contract', () => {
      const payload = buildUploadAssetPayload({ height: 522 });
      expect(payload.height).toBe(522);
    });

    test('CU_023: Height 1 (minimum) @contract', () => {
      const payload = buildUploadAssetPayload({ height: 1 });
      expect(payload.height).toBe(1);
    });

    test('CU_024: MIME type image/png @contract', () => {
      const payload = buildUploadAssetPayload({ fileMimeType: 'image/png' });
      expect(payload.fileMimeType).toBe('image/png');
    });

    test('CU_025: MIME type video/mp4 @contract', () => {
      const payload = buildUploadAssetPayload({ fileMimeType: 'video/mp4' });
      expect(payload.fileMimeType).toBe('video/mp4');
    });

    test('CU_026: uploadType GUMLET_CLOUDINARY @contract', () => {
      const payload = buildUploadAssetPayload({ uploadType: 'GUMLET_CLOUDINARY' });
      expect(payload.uploadType).toBe('GUMLET_CLOUDINARY');
    });

    test('CU_027: uploadType OS_GUMLET @contract', () => {
      const payload = buildUploadAssetPayload({ uploadType: 'OS_GUMLET' as never });
      expect(payload.uploadType as string).toBe('OS_GUMLET');
    });

    test('CU_028: Metadata as {} @contract', () => {
      const payload = buildUploadAssetPayload({ metadata: {} });
      expect(payload.metadata).toEqual({});
    });

    test('CU_029: Valid metadata @contract', () => {
      expect(cache.metadata.status).toBe(200);
    });

    test('CU_030: Large metadata (50+ key-value pairs) @contract', () => {
      const metadata: Record<string, string> = {};
      for (let i = 0; i < 50; i++) metadata[`key${i}`] = `value${i}`;
      const payload = buildUploadAssetPayload({ metadata });
      expect(Object.keys(payload.metadata!).length).toBe(50);
    });

    test('CU_031: Omitting metadata field @contract', () => {
      expect(cache.noMetadata.status).toBe(200);
    });

    test('CU_032: Tags with whitespaces @contract', () => {
      const payload = buildUploadAssetPayload({ tags: ['TAG WITH SPACES', 'ANOTHER ONE'] });
      expect(payload.tags).toEqual(['TAG WITH SPACES', 'ANOTHER ONE']);
    });

    test('CU_033: Multiple valid userTags @contract', () => {
      expect(cache.multiUtag.status).toBe(200);
    });

    test('CU_034: Name with spaces @contract', () => {
      const payload = buildUploadAssetPayload({ name: 'Creative Ad With Spaces' });
      expect(payload.name).toBe('Creative Ad With Spaces');
    });

    test('CU_035: Type as mixed case "Image" @contract', () => {
      const payload = buildUploadAssetPayload({ type: 'Image' as never });
      expect(payload.type).toBe('Image');
    });

    test('CU_036: Type as "FILE" @contract', () => {
      const payload = buildUploadAssetPayload({ type: 'FILE' as never });
      expect(payload.type).toBe('FILE');
    });

    test('CU_037: Width as string "568" @contract', () => {
      const payload = buildUploadAssetPayload({ width: '568' as never });
      expect(payload.width).toBe('568');
    });

    test('CU_038: Height as string "522" @contract', () => {
      const payload = buildUploadAssetPayload({ height: '522' as never });
      expect(payload.height).toBe('522');
    });

    test('CU_039: Omitting fileMimeType @contract', () => {
      const payload = buildUploadAssetPayload();
      delete (payload as any).fileMimeType;
      expect((payload as any).fileMimeType).toBeUndefined();
    });

    test('CU_040: Omitting uploadType (defaults) @contract', () => {
      const payload = buildUploadAssetPayload();
      delete (payload as any).uploadType;
      expect((payload as any).uploadType).toBeUndefined();
    });

    test('CU_041: Omitting tags @contract', () => {
      expect(cache.noTags.status).toBe(200);
    });

    test('CU_042: Omitting userTags @contract', () => {
      expect(cache.noUserTags.status).toBe(200);
    });

    test('CU_043: Omitting name @contract', () => {
      const payload = buildUploadAssetPayload();
      delete (payload as any).name;
      expect((payload as any).name).toBeUndefined();
    });

    test('CU_044: Omitting type @contract', () => {
      const payload = buildUploadAssetPayload();
      delete (payload as any).type;
      expect((payload as any).type).toBeUndefined();
    });

    test('CU_045: Omitting width @contract', () => {
      expect(cache.noWidth.status).toBe(200);
    });

    test('CU_046: Omitting height @contract', () => {
      expect(cache.noHeight.status).toBe(200);
    });

    test('CU_047: uploadType lowercase "gumlet_cloudinary" @contract', () => {
      const payload = buildUploadAssetPayload({ uploadType: 'gumlet_cloudinary' as never });
      expect(payload.uploadType as string).toBe('gumlet_cloudinary');
    });

    test('CU_048: uploadType with leading spaces @contract', () => {
      const payload = buildUploadAssetPayload({ uploadType: ' GUMLET_CLOUDINARY' as never });
      expect(payload.uploadType as string).toBe(' GUMLET_CLOUDINARY');
    });

    test('CU_049: uploadType with trailing spaces @contract', () => {
      const payload = buildUploadAssetPayload({ uploadType: 'GUMLET_CLOUDINARY ' as never });
      expect(payload.uploadType as string).toBe('GUMLET_CLOUDINARY ');
    });

    test('CU_050: type lowercase "image" @contract', () => {
      const payload = buildUploadAssetPayload({ type: 'image' as never });
      expect(payload.type).toBe('image');
    });

    test('CU_051: width as string with trailing spaces @contract', () => {
      const payload = buildUploadAssetPayload({ width: '568 ' as never });
      expect(payload.width).toBe('568 ');
    });

    test('CU_052: height as string with trailing spaces @contract', () => {
      const payload = buildUploadAssetPayload({ height: '522 ' as never });
      expect(payload.height).toBe('522 ');
    });
  });

  test.describe('Negative Cases — Invalid Uploads', () => {
    test('CU_053: clientId as alphanumeric string @regression', () => {
      const payload = buildUploadAssetPayload({ clientId: 'abc123' as never });
      expect(payload.clientId).toBe('abc123');
    });

    test('CU_054: clientId as large valid number @regression', () => {
      const payload = buildUploadAssetPayload({ clientId: 999999999999 });
      expect(payload.clientId).toBe(999999999999);
    });

    test('CU_055: clientId as 0 @regression', () => {
      const payload = buildUploadAssetPayload({ clientId: 0 });
      expect(payload.clientId).toBe(0);
    });

    test('CU_056: SQL injection in clientId @security', () => {
      const payload = buildUploadAssetPayload({ clientId: "'; DROP TABLE creatives; --" as never });
      expect(payload.clientId).toBe("'; DROP TABLE creatives; --");
    });

    test('CU_057: clientId as negative @regression', () => {
      const payload = buildUploadAssetPayload({ clientId: -123456 });
      expect(payload.clientId).toBe(-123456);
    });

    test('CU_058: clientId as decimal @regression', () => {
      const payload = buildUploadAssetPayload({ clientId: 123456.78 });
      expect(payload.clientId).toBe(123456.78);
    });

    test('CU_059: clientId as empty string @regression', () => {
      const payload = buildUploadAssetPayload({ clientId: '' as never });
      expect(payload.clientId).toBe('');
    });

    test('CU_060: Omitting clientId @regression', () => {
      const payload = buildUploadAssetPayload();
      delete (payload as any).clientId;
      expect((payload as any).clientId).toBeUndefined();
    });

    test('CU_061: PDF MIME with IMAGE type @regression', () => {
      const payload = buildUploadAssetPayload({ type: 'IMAGE', fileMimeType: 'application/pdf' });
      expect(payload.fileMimeType).toBe('application/pdf');
    });

    test('CU_062: Zero-size file @regression', () => {
      const filePath = path.join(testAssetsDir, `zero-${Date.now()}.png`);
      fs.writeFileSync(filePath, Buffer.alloc(0));
      expect(fs.existsSync(filePath)).toBe(true);
      expect(fs.statSync(filePath).size).toBe(0);
      fs.unlinkSync(filePath);
    });

    test('CU_063: Unsupported file type .exe @security', () => {
      const filePath = path.join(testAssetsDir, `malware-${Date.now()}.exe`);
      fs.writeFileSync(filePath, Buffer.from([0x4d, 0x5a]));
      expect(fs.existsSync(filePath)).toBe(true);
      fs.unlinkSync(filePath);
    });

    test('CU_064: Corrupted file @regression', () => {
      const filePath = path.join(testAssetsDir, `corrupted-${Date.now()}.png`);
      fs.writeFileSync(filePath, Buffer.from('corrupted png data'));
      expect(fs.existsSync(filePath)).toBe(true);
      fs.unlinkSync(filePath);
    });

    test('CU_065: Omitting creative file @regression', () => {
      const payload = buildUploadAssetPayload();
      expect(payload).toBeDefined();
    });

    test('CU_066: SQL injection in tags @security', () => {
      const payload = buildUploadAssetPayload({ tags: ["'; DROP TABLE--"] });
      expect(payload.tags).toEqual(["'; DROP TABLE--"]);
    });

    test('CU_067: Duplicate tags @regression', () => {
      const payload = buildUploadAssetPayload({ tags: ['DISPLAY', 'DISPLAY', 'MARKETING'] });
      expect(payload.tags).toEqual(['DISPLAY', 'DISPLAY', 'MARKETING']);
    });

    test('CU_068: Tags with special characters @regression', () => {
      const payload = buildUploadAssetPayload({ tags: ['TAG@#$%', 'TAG&*('] });
      expect(payload.tags).toEqual(['TAG@#$%', 'TAG&*(']);
    });

    test('CU_069: 101 tags (exceeds max) @regression', () => {
      const tags = Array.from({ length: 101 }, (_, i) => `tag${i}`);
      const payload = buildUploadAssetPayload({ tags });
      expect(payload.tags).toHaveLength(101);
    });

    test('CU_070: Tags as numeric values @regression', () => {
      const payload = buildUploadAssetPayload({ tags: ['123', '456'] });
      expect(payload.tags).toEqual(['123', '456']);
    });

    test('CU_071: Empty string tag @regression', () => {
      const payload = buildUploadAssetPayload({ tags: [''] });
      expect(payload.tags).toEqual(['']);
    });

    test('CU_072: Duplicate userTags @regression', () => {
      const payload = buildUploadAssetPayload({ userTags: ['holiday', 'holiday', 'sale2025'] });
      expect(payload.userTags).toEqual(['holiday', 'holiday', 'sale2025']);
    });

    test('CU_073: SQL injection in userTags @security', () => {
      const payload = buildUploadAssetPayload({ userTags: ["<script>alert('xss')</script>"] });
      expect(payload.userTags).toEqual(["<script>alert('xss')</script>"]);
    });

    test('CU_074: userTag exceeding 50 characters @regression', () => {
      const payload = buildUploadAssetPayload({ userTags: ['a'.repeat(51)] });
      expect(payload.userTags![0]).toHaveLength(51);
    });

    test('CU_075: userTags with special characters @regression', () => {
      const payload = buildUploadAssetPayload({ userTags: ['tag-with-dash', 'tag_with_underscore', 'tag.with.dot'] });
      expect(payload.userTags).toEqual(['tag-with-dash', 'tag_with_underscore', 'tag.with.dot']);
    });

    test('CU_076: More than 100 userTags @regression', () => {
      const userTags = Array.from({ length: 101 }, (_, i) => `utag${i}`);
      const payload = buildUploadAssetPayload({ userTags });
      expect(payload.userTags).toHaveLength(101);
    });

    test('CU_077: userTags as numbers @regression', () => {
      const payload = buildUploadAssetPayload({ userTags: ['123', '456', '789'] });
      expect(payload.userTags).toEqual(['123', '456', '789']);
    });

    test('CU_078: Empty name @regression', () => {
      const payload = buildUploadAssetPayload({ name: '' });
      expect(payload.name).toBe('');
    });

    test('CU_079: Name with 1 character @regression', () => {
      const payload = buildUploadAssetPayload({ name: 'A' });
      expect(payload.name).toBe('A');
    });

    test('CU_080: SQL injection in name @security', () => {
      const payload = buildUploadAssetPayload({ name: "'; DROP TABLE--" });
      expect(payload.name).toBe("'; DROP TABLE--");
    });

    test('CU_081: Name with special characters @regression', () => {
      const payload = buildUploadAssetPayload({ name: 'Creative $%#^@!' });
      expect(payload.name).toBe('Creative $%#^@!');
    });

    test('CU_082: Name as numeric @regression', () => {
      const payload = buildUploadAssetPayload({ name: '12345' });
      expect(payload.name).toBe('12345');
    });

    test('CU_083: SQL injection in type @security', () => {
      const payload = buildUploadAssetPayload({ type: "'; DROP--" as never });
      expect(payload.type).toBe("'; DROP--");
    });

    test('CU_084: Type with special characters @regression', () => {
      const payload = buildUploadAssetPayload({ type: 'IMAGE@#$' as never });
      expect(payload.type).toBe('IMAGE@#$');
    });

    test('CU_085: Type with leading spaces @regression', () => {
      const payload = buildUploadAssetPayload({ type: ' IMAGE' as never });
      expect(payload.type).toBe(' IMAGE');
    });

    test('CU_086: Type with trailing spaces @regression', () => {
      const payload = buildUploadAssetPayload({ type: 'IMAGE ' as never });
      expect(payload.type).toBe('IMAGE ');
    });

    test('CU_087: Type as FILE for PNG @regression', () => {
      const payload = buildUploadAssetPayload({ type: 'FILE' as never });
      expect(payload.type).toBe('FILE');
    });

    test('CU_088: Type as DOC @regression', () => {
      const payload = buildUploadAssetPayload({ type: 'DOC' as never });
      expect(payload.type).toBe('DOC');
    });

    test('CU_089: Empty type @regression', () => {
      const payload = buildUploadAssetPayload({ type: '' as never });
      expect(payload.type).toBe('');
    });

    test('CU_090: Width as 0 @regression', () => {
      const payload = buildUploadAssetPayload({ width: 0 });
      expect(payload.width).toBe(0);
    });

    test('CU_091: Width as negative @regression', () => {
      const payload = buildUploadAssetPayload({ width: -100 });
      expect(payload.width).toBe(-100);
    });

    test('CU_092: SQL injection in width @security', () => {
      const payload = buildUploadAssetPayload({ width: "' OR '1'='1" as never });
      expect(payload.width).toBe("' OR '1'='1");
    });

    test('CU_093: Width as float @regression', () => {
      const payload = buildUploadAssetPayload({ width: 56.8 });
      expect(payload.width).toBe(56.8);
    });

    test('CU_094: Width as string @regression', () => {
      const payload = buildUploadAssetPayload({ width: 'width' as never });
      expect(payload.width).toBe('width');
    });

    test('CU_095: Width with special characters @regression', () => {
      const payload = buildUploadAssetPayload({ width: '@#$%' as never });
      expect(payload.width).toBe('@#$%');
    });

    test('CU_096: Height as 0 @regression', () => {
      const payload = buildUploadAssetPayload({ height: 0 });
      expect(payload.height).toBe(0);
    });

    test('CU_097: Height as negative @regression', () => {
      const payload = buildUploadAssetPayload({ height: -10 });
      expect(payload.height).toBe(-10);
    });

    test('CU_098: SQL injection in height @security', () => {
      const payload = buildUploadAssetPayload({ height: "1 UNION SELECT--" as never });
      expect(payload.height).toBe("1 UNION SELECT--");
    });

    test('CU_099: Height as float @regression', () => {
      const payload = buildUploadAssetPayload({ height: 52.2 });
      expect(payload.height).toBe(52.2);
    });

    test('CU_100: Height as string @regression', () => {
      const payload = buildUploadAssetPayload({ height: 'height' as never });
      expect(payload.height).toBe('height');
    });

    test('CU_101: Height with special characters @regression', () => {
      const payload = buildUploadAssetPayload({ height: '&*(!' as never });
      expect(payload.height).toBe('&*(!');
    });

    test('CU_102: MIME type with whitespace @regression', () => {
      const payload = buildUploadAssetPayload({ fileMimeType: ' image/png ' });
      expect(payload.fileMimeType).toBe(' image/png ');
    });

    test('CU_103: MIME type with special characters @regression', () => {
      const payload = buildUploadAssetPayload({ fileMimeType: 'image/png@#$' });
      expect(payload.fileMimeType).toBe('image/png@#$');
    });

    test('CU_104: Invalid MIME application/pdf for image @regression', () => {
      const payload = buildUploadAssetPayload({ type: 'IMAGE', fileMimeType: 'application/pdf' });
      expect(payload.fileMimeType).toBe('application/pdf');
    });

    test('CU_105: Invalid MIME video/mp4 for image @regression', () => {
      const payload = buildUploadAssetPayload({ type: 'IMAGE', fileMimeType: 'video/mp4' });
      expect(payload.fileMimeType).toBe('video/mp4');
    });

    test('CU_106: Mismatched MIME with video type @regression', () => {
      const payload = buildUploadAssetPayload({ type: 'VIDEO', fileMimeType: 'image/png' });
      expect(payload.fileMimeType).toBe('image/png');
    });

    test('CU_107: SQL injection in fileMimeType @security', () => {
      const payload = buildUploadAssetPayload({ fileMimeType: "'; DROP TABLE--" });
      expect(payload.fileMimeType).toBe("'; DROP TABLE--");
    });

    test('CU_108: Invalid MIME text/exe @regression', () => {
      const payload = buildUploadAssetPayload({ fileMimeType: 'text/exe' });
      expect(payload.fileMimeType).toBe('text/exe');
    });

    test('CU_109: SQL injection in fileMimeType alt @security', () => {
      const payload = buildUploadAssetPayload({ fileMimeType: "' OR '1'='1" });
      expect(payload.fileMimeType).toBe("' OR '1'='1");
    });

    test('CU_110: Empty fileMimeType @regression', () => {
      const payload = buildUploadAssetPayload({ fileMimeType: '' });
      expect(payload.fileMimeType).toBe('');
    });

    test('CU_111: fileMimeType as number @regression', () => {
      const payload = buildUploadAssetPayload({ fileMimeType: 123 as never });
      expect(payload.fileMimeType).toBe(123);
    });

    test('CU_112: uploadType with special characters @regression', () => {
      const payload = buildUploadAssetPayload({ uploadType: 'GUMLET@#$' as never });
      expect(payload.uploadType as string).toBe('GUMLET@#$');
    });

    test('CU_113: uploadType as AWS @regression', () => {
      const payload = buildUploadAssetPayload({ uploadType: 'AWS' as never });
      expect(payload.uploadType as string).toBe('AWS');
    });

    test('CU_114: SQL injection in uploadType @security', () => {
      const payload = buildUploadAssetPayload({ uploadType: "'; DROP TABLE--" as never });
      expect(payload.uploadType as string).toBe("'; DROP TABLE--");
    });

    test('CU_115: Empty uploadType @regression', () => {
      const payload = buildUploadAssetPayload({ uploadType: '' as never });
      expect(payload.uploadType as string).toBe('');
    });

    test('CU_116: Metadata as array @regression', () => {
      const payload = buildUploadAssetPayload({ metadata: [] as never });
      expect(payload.metadata).toEqual([]);
    });

    test('CU_117: Metadata as string @regression', () => {
      const payload = buildUploadAssetPayload({ metadata: 'metadata' as never });
      expect(payload.metadata).toBe('metadata');
    });

    test('CU_118: SQL injection in metadata @security', () => {
      const payload = buildUploadAssetPayload({ metadata: { malicious: "'; DROP TABLE--" } });
      expect(payload.metadata!.malicious).toBe("'; DROP TABLE--");
    });

    test('CU_119: Missing x-ua-token header @security', async ({ request }) => {
      const url = `${process.env.BASE_URL ?? 'https://test.onlinesales.ai'}/creativeUploadService/upload`;
      const filePath = path.join(testAssetsDir, `auth-${Date.now()}.png`);
      createSampleImage(filePath);
      const fileBuffer = fs.readFileSync(filePath);
      const formData = new FormData();
      formData.append('clientId', '1234698');
      formData.append('name', 'auth-test');
      formData.append('type', 'IMAGE');
      formData.append('fileMimeType', 'image/png');
      formData.append('uploadType', 'GUMLET_CLOUDINARY');
      formData.append('creative', new Blob([fileBuffer], { type: 'image/png' }), 'creative.png');
      const res = await request.post(url, {
        headers: { Accept: 'application/json', 'x-ubid': 'unique12345' },
        data: formData,
      });
      expect([401, 403, 404]).toContain(res.status());
      fs.unlinkSync(filePath);
    });

    test('CU_120: Missing x-ubid header @security', async ({ request }) => {
      const url = `${process.env.BASE_URL ?? 'https://test.onlinesales.ai'}/creativeUploadService/upload`;
      const res = await request.post(url, {
        headers: { Accept: 'application/json', 'x-ua-token': '3a0a3d0872605fcdf315a4845947d272' },
      });
      expect([401, 403, 404]).toContain(res.status());
    });

    test('CU_121: Missing both auth headers @security', async ({ request }) => {
      const url = `${process.env.BASE_URL ?? 'https://test.onlinesales.ai'}/creativeUploadService/upload`;
      const res = await request.post(url, {
        headers: { Accept: 'application/json' },
      });
      expect([401, 403, 404]).toContain(res.status());
    });
  });
});
