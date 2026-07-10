import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { BRAND_ADS_ENDPOINTS, buildUrl } from '@/constants/endpoints';
import { createBrandAdsHeaders } from '@/constants/headers';
import Logger from '@/helpers/Logger';

const API_PATH = '/brandAdsUIService';

const BRAND_ADS_UBID = process.env['BRAND_ADS_UBID'] ?? process.env['X_UBID'] ?? process.env['UBID'] ?? '';

function brandAdsHeaders(): Record<string, string> {
  return {
    ...createBrandAdsHeaders(),
    'x-ubid': BRAND_ADS_UBID,
  };
}

function jsonQueryParam(query: unknown): Record<string, string> {
  return { jsonQuery: JSON.stringify(query) };
}

export class BrandAdsApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, brandAdsHeaders());
  }

  // Campaign
  async createCampaign(payload: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds create campaign');
    return this.post(BRAND_ADS_ENDPOINTS.CREATE_CAMPAIGN, { data: payload, headers });
  }

  async fetchCampaigns(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch campaigns');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_CAMPAIGNS, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async getCampaignById(id: string | number, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds get campaign', { id });
    return this.get(`${API_PATH}/campaigns/${id}`, { headers });
  }

  async updateCampaign(
    id: string | number,
    payload: unknown,
    headers?: Record<string, string>,
  ): Promise<ApiResponse> {
    Logger.info('BrandAds update campaign', { id });
    return this.put(`${API_PATH}/campaigns/${id}`, { data: payload, headers });
  }

  async deleteCampaign(id: string | number, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds delete campaign', { id });
    return this.delete(`${API_PATH}/campaigns/${id}`, { headers });
  }

  // Campaign Reviewer
  async fetchCampaignReviewers(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch reviewers');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_REVIEWER_CAMPAIGNS, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async assignCampaignReviewer(payload: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds assign reviewer');
    return this.post(BRAND_ADS_ENDPOINTS.ASSIGN_CAMPAIGN_REVIEWER, { data: payload, headers });
  }

  // Creative Templates
  async createCreativeTemplate(payload: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds create template');
    return this.post(BRAND_ADS_ENDPOINTS.CREATE_CREATIVE_TEMPLATE, { data: payload, headers });
  }

  async fetchCreativeTemplates(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch templates');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_CREATIVE_TEMPLATES, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async getCreativeTemplateById(id: string | number, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds get template', { id });
    return this.get(`${API_PATH}/creativeTemplates/${id}`, { headers });
  }

  async updateCreativeTemplate(
    id: string | number,
    payload: unknown,
    headers?: Record<string, string>,
  ): Promise<ApiResponse> {
    Logger.info('BrandAds update template', { id });
    return this.put(`${API_PATH}/creativeTemplates/${id}`, { data: payload, headers });
  }

  async deleteCreativeTemplate(id: string | number, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds delete template', { id });
    return this.delete(`${API_PATH}/creativeTemplates/${id}`, { headers });
  }

  async previewCreativeTemplate(templateId: string | number, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds preview template', { templateId });
    return this.get(`${API_PATH}/creativeTemplates/${templateId}/preview`, { headers });
  }

  async validateCreativeTemplate(payload: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds validate template');
    return this.post(`${API_PATH}/creativeTemplates/validate`, { data: payload, headers });
  }

  // Inventory Configuration
  async createInventoryConfiguration(payload: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds create inventory config');
    return this.post(BRAND_ADS_ENDPOINTS.CREATE_INVENTORY_CONFIG, { data: payload, headers });
  }

  async fetchInventoryConfiguration(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch inventory config');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_INVENTORY_CONFIG, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async getInventoryConfigById(id: string | number, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds get inventory config', { id });
    return this.get(`${API_PATH}/inventory-configuration/${id}`, { headers });
  }

  async updateInventoryConfiguration(
    id: string | number,
    payload: unknown,
    headers?: Record<string, string>,
  ): Promise<ApiResponse> {
    Logger.info('BrandAds update inventory config', { id });
    return this.put(`${API_PATH}/inventory-configuration/${id}`, { data: payload, headers });
  }

  async deleteInventoryConfiguration(id: string | number, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds delete inventory config', { id });
    return this.delete(`${API_PATH}/inventory-configuration/${id}`, { headers });
  }

  async saveInventoryConfiguration(payload: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds save inventory config');
    return this.post(BRAND_ADS_ENDPOINTS.SAVE_INVENTORY_CONFIG, { data: payload, headers });
  }

  // Targeting
  async estimateTags(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds estimate tags');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_MARKETPLACE_WRAPPER, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async fetchProductTargeting(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch product targeting');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_MARKETPLACE_WRAPPER, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async fetchAudience(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch audience');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_MARKETPLACE_WRAPPER, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async fetchRegisteredTags(
    clientId: string | number,
    opts: { entityType?: string; tagType?: string; endpoint?: string } = {},
    headers?: Record<string, string>,
  ): Promise<ApiResponse> {
    Logger.info('BrandAds fetch registered tags');
    const payload = {
      jsonQuery: {
        client_id: clientId,
        entity_type: opts.entityType ?? 'user',
        tag_type: opts.tagType ?? 'native',
      },
      endpoint: opts.endpoint ?? 'registerTags',
      clientId,
    };
    return this.post(BRAND_ADS_ENDPOINTS.FETCH_MARKETPLACE_WRAPPER, { data: payload, headers });
  }

  async fetchDistinctTags(
    opts: { clientId: string | number; tag?: string; endpoint: string },
    headers?: Record<string, string>,
  ): Promise<ApiResponse> {
    Logger.info('BrandAds fetch distinct tags');
    const payload = {
      jsonQuery: { tag: opts.tag ?? '' },
      endpoint: opts.endpoint,
      clientId: opts.clientId,
    };
    return this.post(BRAND_ADS_ENDPOINTS.FETCH_MARKETPLACE_WRAPPER, { data: payload, headers });
  }

  async saveTargetingSettings(payload: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds save targeting settings');
    return this.post(BRAND_ADS_ENDPOINTS.POST_MARKETPLACE_WRAPPER, { data: payload, headers });
  }

  async fetchTargetingDevice(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch targeting device');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_TARGETING_DEVICE, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async fetchGeoLocation(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch geo location');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_GEO_LOCATION, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async fetchCreativesInventory(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch creatives inventory');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_CREATIVES_INVENTORY, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async fetchDimensions(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch dimensions');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_DIMENSIONS, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async fetchInventoryImpressionEstimations(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch impression estimations');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_IMP_ESTIMATIONS, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async saveCreatives(payload: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds save creatives');
    return this.post(BRAND_ADS_ENDPOINTS.SAVE_CREATIVE, { data: payload, headers });
  }

  async fetchInventoryAdUnits(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch ad units');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_AD_UNITS, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async fetchProductCountForMerchandise(payload: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch product count');
    return this.post(BRAND_ADS_ENDPOINTS.FETCH_PRODUCT_COUNT, { data: payload, headers });
  }

  // ---------------------------------------------------------------------------
  // Page Types
  // ---------------------------------------------------------------------------

  async createPageType(payload: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds create page type');
    return this.post(BRAND_ADS_ENDPOINTS.POST_PAGE_TYPE, { data: payload, headers });
  }

  async fetchPageTypesByCategories(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch page types by categories');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_PAGE_TYPE_BY_CATEGORIES, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async fetchPageTypes(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch page types');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_PAGE_TYPE, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  // ---------------------------------------------------------------------------
  // Inventory Scheduling
  // ---------------------------------------------------------------------------

  async saveInventoryConfigSchedule(payload: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds save inventory config schedule');
    return this.post(BRAND_ADS_ENDPOINTS.POST_INVENTORY_CONFIG_SAVE, { data: payload, headers });
  }

  async fetchAvailableDates(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch available dates');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_AVAILABLE_DATES, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  // ---------------------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------------------

  async saveSettings(payload: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds save settings');
    return this.post(BRAND_ADS_ENDPOINTS.SAVE_FETCH_SETTINGS, { data: payload, headers });
  }

  async fetchSettings(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch settings');
    return this.get(BRAND_ADS_ENDPOINTS.SAVE_FETCH_SETTINGS, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  async fetchSettingsById(settingId: string | number, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch settings by id', { settingId });
    const url = buildUrl(BRAND_ADS_ENDPOINTS.FETCH_SETTINGS_BY_ID, { settingId: String(settingId) });
    return this.get(url, { headers });
  }

  async fetchTargetingSettings(query: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch targeting settings');
    return this.get(BRAND_ADS_ENDPOINTS.FETCH_TARGETING_SETTINGS, {
      params: jsonQueryParam(query) as Record<string, string | number | boolean>,
      headers,
    });
  }

  // ---------------------------------------------------------------------------
  // Bug Tracker
  // ---------------------------------------------------------------------------

  async reportBug(payload: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds report bug');
    return this.post(BRAND_ADS_ENDPOINTS.BUG_TRACKER, { data: payload, headers });
  }

  async fetchCampaignIssues(query?: unknown, headers?: Record<string, string>): Promise<ApiResponse> {
    Logger.info('BrandAds fetch campaign issues');
    if (query) {
      return this.get(BRAND_ADS_ENDPOINTS.CAMPAIGN_ISSUES, {
        params: jsonQueryParam(query) as Record<string, string | number | boolean>,
        headers,
      });
    }
    return this.get(BRAND_ADS_ENDPOINTS.CAMPAIGN_ISSUES, { headers });
  }
}
