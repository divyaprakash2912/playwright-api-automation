import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { ASSET_LIBRARY_ENDPOINTS, buildUrl } from '@/constants/endpoints';
import { assetLibraryHeaders } from '@/factories/AssetLibraryFactory';
import Logger from '@/helpers/Logger';

export class AssetLibraryApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, assetLibraryHeaders());
  }

  async uploadAsset(payload: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('Upload asset', payload);
    return this.post(ASSET_LIBRARY_ENDPOINTS.UPLOAD_ASSET, { data: payload });
  }

  async listAssets(params?: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('List assets');
    return this.get(ASSET_LIBRARY_ENDPOINTS.LIST_ASSETS, { params: params as Record<string, string | number | boolean> });
  }

  async getAsset(assetId: string): Promise<ApiResponse> {
    Logger.info('Get asset', { assetId });
    const url = buildUrl(ASSET_LIBRARY_ENDPOINTS.GET_ASSET, { assetId });
    return this.get(url);
  }

  async deleteAsset(assetId: string): Promise<ApiResponse> {
    Logger.info('Delete asset', { assetId });
    const url = buildUrl(ASSET_LIBRARY_ENDPOINTS.DELETE_ASSET, { assetId });
    return this.delete(url);
  }

  async updateAssetStatus(payload: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('Update asset status', payload);
    const assetId = String(payload.assetId ?? '');
    const url = buildUrl(ASSET_LIBRARY_ENDPOINTS.UPDATE_ASSET_WEBHOOK, { assetId });
    return this.post(url, { data: payload });
  }
}
