import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { ENGAGE_ENDPOINTS } from '@/constants/endpoints';
import type {
  AudiencePayload,
  UpdateAudiencePayload,
  AudienceAttachPayload,
  FetchAudienceParams,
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

export class EngageAudienceApi extends ApiClient {
  constructor(request: APIRequestContext) {
    const token =
      process.env['ENGAGE_TOKEN'] ??
      process.env['X_UA_TOKEN'] ??
      process.env['UA_TOKEN'] ??
      '';
    super(request, Config.baseUrl, engageHeaders(token));
  }

  create(payload: AudiencePayload): Promise<ApiResponse> {
    Logger.info('Create engage audience', { name: payload.audience.name });
    return this.post(ENGAGE_ENDPOINTS.CREATE_AUDIENCE, { data: payload });
  }

  fetchAll(params: FetchAudienceParams = {}): Promise<ApiResponse> {
    Logger.info('Fetch engage audiences');
    const jsonQuery = {
      entityId: params.entityId ?? 303,
      entityType: params.entityType ?? 'AGENCY',
      ...(params.audienceId && { audienceId: params.audienceId }),
      allAudiences: params.allAudiences ?? false,
      selectors: params.selectors ?? ['name', 'audienceId'],
      limit: params.limit ?? 100,
      offset: params.offset ?? 0,
    };
    const url = `${ENGAGE_ENDPOINTS.FETCH_AUDIENCE}?jsonQuery=${encodeURIComponent(JSON.stringify(jsonQuery))}`;
    return this.get(url);
  }

  update(payload: UpdateAudiencePayload): Promise<ApiResponse> {
    Logger.info('Update engage audience', { audienceId: payload.audience.audienceId });
    return this.put(ENGAGE_ENDPOINTS.UPDATE_AUDIENCE, { data: payload });
  }

  attach(payload: AudienceAttachPayload): Promise<ApiResponse> {
    Logger.info('Attach audience to campaign', { campaignId: payload.campaignId });
    return this.post(ENGAGE_ENDPOINTS.ATTACH_AUDIENCE, { data: payload });
  }

  fetchByCampaign(
    campaignId: number,
    entityId: string | number = 303,
    entityType: 'AGENCY' | 'CLIENT' = 'AGENCY',
  ): Promise<ApiResponse> {
    Logger.info('Fetch campaign audiences', { campaignId });
    const jsonQuery = {
      entityId,
      entityType,
      campaignId,
      selectors: ['name', 'audienceId'],
    };
    const url = `${ENGAGE_ENDPOINTS.FETCH_CAMPAIGN_AUDIENCE}?jsonQuery=${encodeURIComponent(JSON.stringify(jsonQuery))}`;
    return this.get(url);
  }
}
