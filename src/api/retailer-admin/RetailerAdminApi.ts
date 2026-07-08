import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { RETAILER_ADMIN_ENDPOINTS, buildUrl } from '@/constants/endpoints';
import { createRetailerAdminHeaders } from '@/constants/headers';
import type { AdFormatPayload, AdUnitPayload, PageTypePayload } from '@/models/RetailerAdmin';
import Logger from '@/helpers/Logger';

export class RetailerAdminApi extends ApiClient {
  constructor(request: APIRequestContext, headers?: Record<string, string>) {
    super(request, Config.baseUrl, headers ?? createRetailerAdminHeaders());
  }

  // ---------------------------------------------------------------------------
  // Ad Formats
  // ---------------------------------------------------------------------------

  async createAdFormat(payload: AdFormatPayload, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('Create ad format', { name: payload.name });
    return this.post(RETAILER_ADMIN_ENDPOINTS.CREATE_AD_FORMAT, { json: payload, headers });
  }

  async updateAdFormat(adFormatId: number | string, payload: Partial<AdFormatPayload>, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('Update ad format', { adFormatId });
    const url = buildUrl(RETAILER_ADMIN_ENDPOINTS.UPDATE_AD_FORMAT, { ad_format_id: String(adFormatId) });
    return this.put(url, { json: payload, headers });
  }

  async fetchAdFormats(params: Record<string, string | number | boolean> = {}, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('Fetch ad formats');
    return this.get(RETAILER_ADMIN_ENDPOINTS.FETCH_AD_FORMATS, { params, headers });
  }

  async fetchAdFormatById(adFormatId: number | string, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('Fetch ad format by id', { adFormatId });
    const url = buildUrl(RETAILER_ADMIN_ENDPOINTS.GET_AD_FORMAT, { ad_format_id: String(adFormatId) });
    return this.get(url, { headers });
  }

  // ---------------------------------------------------------------------------
  // Ad Units
  // ---------------------------------------------------------------------------

  async createAdUnit(payload: AdUnitPayload, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('Create ad unit', { name: payload.name });
    return this.post(RETAILER_ADMIN_ENDPOINTS.CREATE_AD_UNIT, { json: payload, headers });
  }

  async updateAdUnit(adUnitId: number | string, payload: Partial<AdUnitPayload>, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('Update ad unit', { adUnitId });
    const url = buildUrl(RETAILER_ADMIN_ENDPOINTS.UPDATE_AD_UNIT, { ad_unit_id: String(adUnitId) });
    return this.put(url, { json: payload, headers });
  }

  async fetchAdUnits(params: Record<string, string | number | boolean> = {}, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('Fetch ad units');
    return this.get(RETAILER_ADMIN_ENDPOINTS.FETCH_AD_UNITS, { params, headers });
  }

  // ---------------------------------------------------------------------------
  // Page Types
  // ---------------------------------------------------------------------------

  async createPageType(payload: PageTypePayload, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('Create page type', { name: payload.name });
    return this.post(RETAILER_ADMIN_ENDPOINTS.CREATE_PAGE_TYPE, { json: payload, headers });
  }

  async fetchPageTypes(params: Record<string, string | number | boolean> = {}, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('Fetch page types');
    return this.get(RETAILER_ADMIN_ENDPOINTS.FETCH_PAGE_TYPES, { params, headers });
  }
}
