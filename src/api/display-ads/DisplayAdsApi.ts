import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { BSDA_ENDPOINTS, buildUrl } from '@/constants/endpoints';
import { createBsdaHeaders } from '@/constants/headers';
import Logger from '@/helpers/Logger';

const BSDA_BASE_URL = process.env['BSDA_BASE_URL'] ?? 'https://demo-ba.o-s.io/v2/bsda';

export class DisplayAdsApi extends ApiClient {
  private defaultAdvertiserId: string;

  constructor(request: APIRequestContext) {
    super(request, BSDA_BASE_URL, createBsdaHeaders());
    this.defaultAdvertiserId = process.env['BSDA_ADVERTISER_ID'] ?? process.env['DEFAULT_ADVERTISER_ID'] ?? '10065130';
  }

  private auth(): Record<string, string> {
    return createBsdaHeaders();
  }

  // ---------------------------------------------------------------------------
  // Campaigns
  // ---------------------------------------------------------------------------

  async createCampaign(
    payload: Record<string, unknown>,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA create campaign');
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.CREATE_CAMPAIGN, { advertiser_id: id });
    return this.post(url, { json: payload, headers: this.auth() });
  }

  async getCampaign(
    campaignId: string | number,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA get campaign', { campaignId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.GET_CAMPAIGN, { advertiser_id: id, campaign_id: String(campaignId) });
    return this.get(url, { headers: this.auth() });
  }

  async updateCampaign(
    campaignId: string | number,
    payload: Record<string, unknown>,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA update campaign', { campaignId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.UPDATE_CAMPAIGN, { advertiser_id: id, campaign_id: String(campaignId) });
    return this.put(url, { json: payload, headers: this.auth() });
  }

  async deleteCampaign(
    campaignId: string | number,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA delete campaign', { campaignId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.DELETE_CAMPAIGN, { advertiser_id: id, campaign_id: String(campaignId) });
    return this.delete(url, { headers: this.auth() });
  }

  async publishCampaign(
    campaignId: string | number,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA publish campaign', { campaignId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.PUBLISH_CAMPAIGN, { advertiser_id: id, campaign_id: String(campaignId) });
    return this.put(url, { json: {}, headers: this.auth() });
  }

  async unpublishCampaign(
    campaignId: string | number,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA unpublish campaign', { campaignId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.UNPUBLISH_CAMPAIGN, { advertiser_id: id, campaign_id: String(campaignId) });
    return this.put(url, { json: {}, headers: this.auth() });
  }

  async listCampaigns(
    payload: Record<string, unknown>,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA list campaigns');
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.LIST_CAMPAIGNS_REPORT, { advertiser_id: id });
    return this.post(url, { json: payload, headers: this.auth() });
  }

  // ---------------------------------------------------------------------------
  // AdGroups
  // ---------------------------------------------------------------------------

  async createAdGroup(
    campaignId: string | number,
    payload: Record<string, unknown>,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA create adgroup', { campaignId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.CREATE_ADGROUP, {
      advertiser_id: id, campaign_id: String(campaignId),
    });
    return this.post(url, { json: payload, headers: this.auth() });
  }

  async getAdGroup(
    campaignId: string | number,
    adgroupId: string | number,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA get adgroup', { campaignId, adgroupId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.GET_ADGROUP, {
      advertiser_id: id, campaign_id: String(campaignId), adgroup_id: String(adgroupId),
    });
    return this.get(url, { headers: this.auth() });
  }

  async updateAdGroup(
    campaignId: string | number,
    adgroupId: string | number,
    payload: Record<string, unknown>,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA update adgroup', { campaignId, adgroupId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.UPDATE_ADGROUP, {
      advertiser_id: id, campaign_id: String(campaignId), adgroup_id: String(adgroupId),
    });
    return this.put(url, { json: payload, headers: this.auth() });
  }

  async deleteAdGroup(
    campaignId: string | number,
    adgroupId: string | number,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA delete adgroup', { campaignId, adgroupId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.DELETE_ADGROUP, {
      advertiser_id: id, campaign_id: String(campaignId), adgroup_id: String(adgroupId),
    });
    return this.delete(url, { headers: this.auth() });
  }

  async publishAdGroup(
    campaignId: string | number,
    adgroupId: string | number,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA publish adgroup', { campaignId, adgroupId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.PUBLISH_ADGROUP, {
      advertiser_id: id, campaign_id: String(campaignId), adgroup_id: String(adgroupId),
    });
    return this.put(url, { json: {}, headers: this.auth() });
  }

  async unpublishAdGroup(
    campaignId: string | number,
    adgroupId: string | number,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA unpublish adgroup', { campaignId, adgroupId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.UNPUBLISH_ADGROUP, {
      advertiser_id: id, campaign_id: String(campaignId), adgroup_id: String(adgroupId),
    });
    return this.put(url, { json: {}, headers: this.auth() });
  }

  async listAdGroups(
    campaignId: string | number,
    payload: Record<string, unknown>,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA list adgroups', { campaignId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.LIST_ADGROUPS_REPORT, {
      advertiser_id: id, campaign_id: String(campaignId),
    });
    return this.post(url, { json: payload, headers: this.auth() });
  }

  // ---------------------------------------------------------------------------
  // Creatives
  // ---------------------------------------------------------------------------

  async createCreative(
    campaignId: string | number,
    adgroupId: string | number,
    payload: Record<string, unknown>,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA create creative', { campaignId, adgroupId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.CREATE_CREATIVE, {
      advertiser_id: id, campaign_id: String(campaignId), adgroup_id: String(adgroupId),
    });
    return this.post(url, { json: payload, headers: this.auth() });
  }

  async getCreatives(
    campaignId: string | number,
    adgroupId: string | number,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA get creatives', { campaignId, adgroupId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.GET_CREATIVE, {
      advertiser_id: id, campaign_id: String(campaignId), adgroup_id: String(adgroupId),
    });
    return this.get(url, { headers: this.auth() });
  }

  async updateCreativeStatus(
    campaignId: string | number,
    adgroupId: string | number,
    payload: Record<string, unknown>,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA update creative status', { campaignId, adgroupId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.UPDATE_CREATIVE_STATUS, {
      advertiser_id: id, campaign_id: String(campaignId), adgroup_id: String(adgroupId),
    });
    return this.put(url, { json: payload, headers: this.auth() });
  }

  // ---------------------------------------------------------------------------
  // Targeting
  // ---------------------------------------------------------------------------

  async setTargeting(
    campaignId: string | number,
    adgroupId: string | number,
    payload: Record<string, unknown>,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA set targeting', { campaignId, adgroupId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.SET_TARGETING, {
      advertiser_id: id, campaign_id: String(campaignId), adgroup_id: String(adgroupId),
    });
    return this.put(url, { json: payload, headers: this.auth() });
  }

  async getTargeting(
    campaignId: string | number,
    adgroupId: string | number,
    advertiserId?: string,
  ): Promise<ApiResponse> {
    Logger.info('BSDA get targeting', { campaignId, adgroupId });
    const id = advertiserId ?? this.defaultAdvertiserId;
    const url = buildUrl(BSDA_ENDPOINTS.GET_TARGETING, {
      advertiser_id: id, campaign_id: String(campaignId), adgroup_id: String(adgroupId),
    });
    return this.get(url, { headers: this.auth() });
  }
}