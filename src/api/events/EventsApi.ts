import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { EVENTS_ENDPOINTS } from '@/constants/endpoints';
import { COMMON_HEADERS } from '@/constants/headers';
import Logger from '@/helpers/Logger';

export class EventsApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, COMMON_HEADERS);
  }

  async registerClick(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('Register click', { uclid: params.uclid });
    return this.get(EVENTS_ENDPOINTS.REGISTER_CLICK, { params: params as any });
  }

  async registerOffsiteClick(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('Register offsite click', { atag: params.atag });
    return this.get(EVENTS_ENDPOINTS.REGISTER_CLICK, { params: params as any });
  }

  async registerImpression(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('Register impression', { uclid: params.uclid });
    return this.post(EVENTS_ENDPOINTS.REGISTER_IMPRESSION, { params: params as any });
  }

  async addToCart(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('Add to cart', { sku_id: params.sku_id });
    return this.post(EVENTS_ENDPOINTS.ADD_TO_CART, { params: params as any });
  }

  async purchase(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('Purchase', { order: params.item_identifier });
    return this.post(EVENTS_ENDPOINTS.PURCHASE, { params: params as any });
  }

  async viewProduct(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('View product', { sku_id: params.sku_id });
    return this.post(EVENTS_ENDPOINTS.VIEW_PRODUCT, { params: params as any });
  }

  async videoAction(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('Video action', { action_type: params.action_type });
    return this.get(EVENTS_ENDPOINTS.VIDEO_ACTION, { params: params as any });
  }

  async videoProgress(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('Video progress', { view_sec: params.video_view_sec });
    return this.get(EVENTS_ENDPOINTS.VIDEO_PROGRESS, { params: params as any });
  }
}
