export interface AssetMetadata {
  [key: string]: string;
}

export interface UploadAssetPayload {
  fileName: string;
  fileType: string;
  fileSize: number;
  assetType: 'image' | 'video' | 'document';
  campaignId?: string;
  metadata?: AssetMetadata;
}

export interface ListAssetsQueryParams {
  [key: string]: unknown;
  limit?: number;
  offset?: number;
  assetType?: string;
  campaignId?: string;
  createdAfter?: string;
  createdBefore?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'fileName';
  sortOrder?: 'ASC' | 'DESC';
}

export interface UpdateWebhookStatusPayload {
  assetId: string;
  status: 'processing' | 'completed' | 'failed';
  metadata?: AssetMetadata;
  errorMessage?: string;
}
