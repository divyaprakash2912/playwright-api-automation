export interface UploadAssetPayload {
  file_name: string;
  file_type: string;
  file_size?: number;
  content_type?: string;
  metadata?: Record<string, any>;
}

export interface AssetResponse {
  id: string;
  file_name: string;
  file_type: string;
  file_size?: number;
  content_type?: string;
  url: string;
  status: string;
  metadata?: Record<string, any>;
  uploaded_at: string;
}

export interface ListAssetsResponse {
  assets: AssetResponse[];
  total: number;
  page?: number;
  page_size?: number;
}

export interface CreativeUploadPayload {
  name: string;
  asset_id: string;
  creative_type: string;
  headline?: string;
  description?: string;
  click_url?: string;
  display_url?: string;
  tags?: string[];
  metadata?: Record<string, any>;
}

export interface CreativeSearchResponse {
  creatives: Array<{
    id: string;
    name: string;
    asset_id: string;
    creative_type: string;
    headline?: string;
    description?: string;
    click_url?: string;
    display_url?: string;
    tags?: string[];
    status: string;
    metadata?: Record<string, any>;
    created_at: string;
    updated_at: string;
  }>;
  total: number;
  page?: number;
  page_size?: number;
}
