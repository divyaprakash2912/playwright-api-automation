/**
 * CreativeUploadFactory
 *
 * Builder functions and auth headers for the Creative Upload Service API.
 * Shapes extracted from the source creative-upload.factory.ts.
 */

import type {
  CreativeType,
  CreativeStatus,
  CreativeUploadPayload,
  CreativeSearchPayload,
} from '@/models/CreativeUpload';

// ---------------------------------------------------------------------------
// Auth headers
// ---------------------------------------------------------------------------

export function creativeAuthHeaders(
  token?: string,
  ubid?: string,
  overrides: Record<string, string> = {},
): Record<string, string> {
  const uaToken = token
    ?? process.env['UA_TOKEN']
    ?? process.env['USER_TAGGING_UA_TOKEN']
    ?? '3a0a3d0872605fcdf315a4845947d272';
  const ubidValue = ubid
    ?? process.env['UBID']
    ?? process.env['USER_TAGGING_UBID']
    ?? 'unique12345';
  return {
    'Accept':      'application/json',
    'x-ua-token':  uaToken,
    'x-ubid':      ubidValue,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Upload asset payload
// ---------------------------------------------------------------------------

export function buildUploadAssetPayload(overrides?: Partial<CreativeUploadPayload>): CreativeUploadPayload {
  return {
    clientId:     1234698,
    name:         `Creative Ad ${Date.now()}`,
    type:         'IMAGE',
    width:        568,
    height:       522,
    fileMimeType: 'image/png',
    uploadType:   'GUMLET_CLOUDINARY',
    tags:         ['DISPLAY', 'MARKETING'],
    userTags:     ['holiday', 'sale2025'],
    metadata: {
      campaign: 'Summer Sale',
      region:   'US',
    },
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Creative search / query payload
// ---------------------------------------------------------------------------

export function buildCreativeSearchPayload(overrides?: Partial<CreativeSearchPayload>): CreativeSearchPayload {
  return {
    clientId: 1234698,
    limit:    50,
    offset:   0,
    ...overrides,
  };
}
