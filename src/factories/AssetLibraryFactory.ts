import type {
  AssetMetadata,
  UploadAssetPayload,
  ListAssetsQueryParams,
  UpdateWebhookStatusPayload,
} from '@/models/AssetLibrary';

export function assetLibraryHeaders(
  token?: string,
  overrides: Record<string, string> = {},
): Record<string, string> {
  const bearerToken = token ?? process.env['ASSET_LIBRARY_TOKEN'] ?? '';
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${bearerToken}`,
    ...overrides,
  };
}

export function buildUploadAssetPayload(overrides?: Partial<UploadAssetPayload>): UploadAssetPayload {
  return {
    fileName: `test-asset-${Date.now()}.jpg`,
    fileType: 'image/jpeg',
    fileSize: 204800,
    assetType: 'image',
    campaignId: 'campaign_123',
    metadata: { source: 'test', category: 'promotional' },
    ...overrides,
  };
}

export function buildUploadVideoPayload(overrides?: Partial<UploadAssetPayload>): UploadAssetPayload {
  return buildUploadAssetPayload({
    fileName: `test-video-${Date.now()}.mp4`,
    fileType: 'video/mp4',
    fileSize: 5242880,
    assetType: 'video',
    ...overrides,
  });
}

export function buildUploadDocumentPayload(overrides?: Partial<UploadAssetPayload>): UploadAssetPayload {
  return buildUploadAssetPayload({
    fileName: `test-doc-${Date.now()}.pdf`,
    fileType: 'application/pdf',
    fileSize: 1048576,
    assetType: 'document',
    ...overrides,
  });
}

export function buildUpdateWebhookPayload(overrides?: Partial<UpdateWebhookStatusPayload>): UpdateWebhookStatusPayload {
  return {
    assetId: 'asset_12345',
    status: 'completed',
    metadata: { processingTime: '5000', dimensions: '1920x1080' },
    ...overrides,
  };
}

export function buildListAssetsParams(overrides?: Partial<ListAssetsQueryParams>): ListAssetsQueryParams {
  return {
    limit: 20,
    offset: 0,
    assetType: 'image',
    sortBy: 'createdAt',
    sortOrder: 'DESC',
    ...overrides,
  };
}

export function buildUpdateWebhookFailedPayload(
  overrides?: Partial<UpdateWebhookStatusPayload>,
): UpdateWebhookStatusPayload {
  return buildUpdateWebhookPayload({
    status: 'failed',
    errorMessage: 'File format not supported',
    ...overrides,
  });
}

export const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
export const SUPPORTED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/ogg'];
export const SUPPORTED_DOCUMENT_TYPES = ['application/pdf', 'application/msword', 'text/plain'];

export const MAX_IMAGE_SIZE = 10485760;
export const MAX_VIDEO_SIZE = 104857600;
export const MAX_DOCUMENT_SIZE = 52428800;

export const ASSET_TYPES = ['image', 'video', 'document'];
export const WEBHOOK_STATUSES = ['processing', 'completed', 'failed'];
