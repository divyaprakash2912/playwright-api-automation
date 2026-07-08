import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { ENGAGE_ENDPOINTS } from '@/constants/endpoints';
import type {
  CampaignPayload,
  UpdateCampaignPayload,
  UpdateCampaignStatusPayload,
  FetchCampaignsParams,
} from '@/models/Engage';
import Logger from '@/helpers/Logger';

function engageHeaders(token: string): Record<string, string> {
  return {
    'x-ua-token': token,
    'x-ubid': process.env['X_UBID'] ?? process.env['UBID'] ?? 'unique12345',
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

export class EngageCampaignApi extends ApiClient {
  constructor(request: APIRequestContext) {
    const token =
      process.env['ENGAGE_TOKEN'] ??
      process.env['X_UA_TOKEN'] ??
      process.env['UA_TOKEN'] ??
      '';
    super(request, Config.baseUrl, engageHeaders(token));
  }

  create(payload: CampaignPayload): Promise<ApiResponse> {
    Logger.info('Create engage campaign', { name: payload.campaign.name });
    return this.post(ENGAGE_ENDPOINTS.CREATE_CAMPAIGN, { data: payload });
  }

  fetchAll(params: FetchCampaignsParams): Promise<ApiResponse> {
    Logger.info('Fetch engage campaigns', { entityId: params.entityId });
    const jsonQuery = {
      entityId: params.entityId,
      entityType: params.entityType,
      ...(params.campaignId !== undefined && { campaignId: params.campaignId }),
      ...(params.selectors && { selectors: params.selectors }),
      ...(params.filters && { filters: params.filters }),
      limit: params.limit ?? 100,
      offset: params.offset ?? 0,
      ...(params.orderBy && { orderBy: params.orderBy }),
    };
    const url = `${ENGAGE_ENDPOINTS.FETCH_CAMPAIGNS}?jsonQuery=${encodeURIComponent(JSON.stringify(jsonQuery))}`;
    return this.get(url);
  }

  update(payload: UpdateCampaignPayload): Promise<ApiResponse> {
    Logger.info('Update engage campaign', { campaignId: payload.campaign.campaignId });
    return this.put(ENGAGE_ENDPOINTS.UPDATE_CAMPAIGN, { data: payload });
  }

  updateStatus(payload: UpdateCampaignStatusPayload): Promise<ApiResponse> {
    Logger.info('Update engage campaign status', { campaignId: payload.campaign.campaignId });
    return this.post(ENGAGE_ENDPOINTS.UPDATE_STATUS, { data: payload });
  }
}
