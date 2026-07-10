import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { TRACKM_ENDPOINTS } from '@/constants/endpoints';
import Logger from '@/helpers/Logger';

const TRACKM_BASE_URL = process.env['TRACKM_BASE_URL'] ?? 'https://t.o-s.io';

export class TrackmApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, TRACKM_BASE_URL);
  }

  async registerClick(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM click', { uclid: params.uclid });
    return this.get(TRACKM_ENDPOINTS.REGISTER_CLICK, { params: params as any });
  }

  async registerClickPost(params: Record<string, unknown>, body?: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM click POST', { uclid: params.uclid });
    return this.post(TRACKM_ENDPOINTS.REGISTER_CLICK, { params: params as any, json: body });
  }

  async registerClickRedirect(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM click redirect', { redirect_url: params.redirect_url });
    return this.get(TRACKM_ENDPOINTS.REGISTER_CLICK_REDIRECT, { params: params as any });
  }

  async registerImpression(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM impression', { uclid: params.uclid });
    return this.post(TRACKM_ENDPOINTS.REGISTER_IMPRESSION, { params: params as any });
  }

  async addToCart(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM addToCart', { sku_id: params.sku_id });
    return this.post(TRACKM_ENDPOINTS.ADD_TO_CART, { params: params as any });
  }

  async purchase(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM purchase', { order: params.item_identifier });
    return this.post(TRACKM_ENDPOINTS.PURCHASE, { params: params as any });
  }

  async viewProduct(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM viewProduct', { sku_id: params.sku_id });
    return this.post(TRACKM_ENDPOINTS.VIEW_PRODUCT, { params: params as any });
  }

  async videoAction(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM videoAction', { action_type: params.action_type });
    return this.get(TRACKM_ENDPOINTS.VIDEO_ACTION, { params: params as any });
  }

  async videoProgress(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM videoProgress', { view_sec: params.video_view_sec });
    return this.get(TRACKM_ENDPOINTS.VIDEO_PROGRESS, { params: params as any });
  }

  async leadEvent(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM leadEvent', { client_id: params.client_id });
    return this.get(TRACKM_ENDPOINTS.LEAD_EVENT, { params: params as any });
  }

  async siteEvent(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM siteEvent', { client_id: params.client_id });
    return this.get(TRACKM_ENDPOINTS.SITE_EVENT, { params: params as any });
  }

  async batchEvents(body: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM batchEvents');
    return this.post(TRACKM_ENDPOINTS.BATCH_EVENTS, { json: body });
  }

  async capiTrack(body: Record<string, unknown>, retailerId: string): Promise<ApiResponse> {
    Logger.info('TrackM CAPI track');
    return this.post(TRACKM_ENDPOINTS.CAPI_TRACK, {
      headers: { 'x-retailer-id': retailerId },
      json: body,
    });
  }

  async appsFlyerGet(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM appsFlyer GET');
    return this.get(TRACKM_ENDPOINTS.APPSFLYER, { params: params as any });
  }

  async appsFlyerPost(body: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM appsFlyer POST');
    return this.post(TRACKM_ENDPOINTS.APPSFLYER, { json: body });
  }

  async c2oOrders(body: Record<string, unknown>, retailerId?: string): Promise<ApiResponse> {
    Logger.info('TrackM C2O orders');
    const headers: Record<string, string> = {};
    if (retailerId) headers['x-retailer-id'] = retailerId;
    return this.post(TRACKM_ENDPOINTS.C2O_ORDERS, { headers, json: body });
  }

  async optOut(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM optOut');
    return this.get(TRACKM_ENDPOINTS.OPTOUT, { params: params as any });
  }

  async audienceTSegment(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM tsegment GET');
    return this.get(TRACKM_ENDPOINTS.AUDIENCE_TSEGMENT, { params: params as any });
  }

  async audienceTSegmentPost(params: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('TrackM tsegment POST');
    return this.post(TRACKM_ENDPOINTS.AUDIENCE_TSEGMENT, { params: params as any });
  }
}