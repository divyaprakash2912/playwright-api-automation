import { APIRequestContext } from '@playwright/test';
import * as fs from 'fs';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { CREATIVE_ENDPOINTS } from '@/constants/endpoints';
import type { CreativeUploadPayload } from '@/models/CreativeUpload';
import { COMMON_HEADERS } from '@/constants/headers';
import Logger from '@/helpers/Logger';

const UA_TOKEN = process.env['X_UA_TOKEN'] ?? '';
const UBID = process.env['UBID'] ?? process.env['USER_TAGGING_UBID'] ?? '';

export class CreativeUploadApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, {
      ...COMMON_HEADERS,
      'x-ua-token': UA_TOKEN,
      'x-ubid': UBID,
    });
  }

  async uploadCreative(payload: CreativeUploadPayload, filePath: string): Promise<ApiResponse> {
    Logger.info('Upload creative', { filePath, name: payload.name });

    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    const fileBuffer = fs.readFileSync(filePath);
    const fileName = filePath.split('/').pop() ?? 'creative';

    const formData = new FormData();
    formData.append('clientId', payload.clientId.toString());
    formData.append('name', payload.name);
    formData.append('type', payload.type);
    formData.append('fileMimeType', payload.fileMimeType);
    formData.append('uploadType', payload.uploadType);

    if (payload.width !== undefined) {
      formData.append('width', payload.width.toString());
    }
    if (payload.height !== undefined) {
      formData.append('height', payload.height.toString());
    }
    if (payload.tags && Array.isArray(payload.tags)) {
      payload.tags.forEach((tag, index) => {
        formData.append(`tags[${index}]`, tag);
      });
    }
    if (payload.userTags && Array.isArray(payload.userTags)) {
      payload.userTags.forEach((tag, index) => {
        formData.append(`userTags[${index}]`, tag);
      });
    }
    if (payload.metadata) {
      Object.entries(payload.metadata).forEach(([key, value]) => {
        formData.append(`metadata[${key}]`, String(value));
      });
    }

    const blob = new Blob([fileBuffer], { type: payload.fileMimeType });
    formData.append('creative', blob, fileName);

    return this.post(CREATIVE_ENDPOINTS.UPLOAD_ASSET, { data: formData });
  }

  async searchCreatives(query: Record<string, string | number | boolean> = {}): Promise<ApiResponse> {
    Logger.info('Search creatives', query as unknown as Record<string, unknown>);
    return this.get(CREATIVE_ENDPOINTS.SEARCH_CREATIVE, { params: query });
  }

  async getCreatives(): Promise<ApiResponse> {
    Logger.info('Get creatives');
    return this.get(CREATIVE_ENDPOINTS.LIST_ASSETS);
  }

  async getCreativeById(id: string): Promise<ApiResponse> {
    Logger.info('Get creative by id', { id });
    return this.get(CREATIVE_ENDPOINTS.GET_ASSET, { params: { id } });
  }

  async deleteCreative(id: string): Promise<ApiResponse> {
    Logger.info('Delete creative', { id });
    return this.delete(CREATIVE_ENDPOINTS.DELETE_ASSET, { params: { id } });
  }
}
