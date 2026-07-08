import { APIRequestContext } from '@playwright/test';
import { AuthClient } from '@/clients/AuthClient';
import { ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { MARKETING_ENDPOINTS, buildUrl } from '@/constants/endpoints';
import { createMarketingHeaders } from '@/constants/headers';
import type {
  CreateCampaignPayload,
  UpdateCampaignPayload,
} from '@/models/Campaign';

const DEFAULT_ADVERTISER_ID = process.env['DEFAULT_ADVERTISER_ID'] ?? Config.advertiserID;
const DEFAULT_RETAILER_ID   = process.env['DEFAULT_RETAILER_ID']   ?? Config.retailerID;

/** V2 campaign responses wrap the payload under `result` — unwrap it so callers/schemas see a flat object. */
function unwrapResult(response: ApiResponse): ApiResponse {
  const body = response.body;
  if (body && typeof body === 'object' && 'result' in body) {
    return { ...response, body: body.result };
  }
  return response;
}

export class CampaignApi {
  private readonly client: AuthClient;

  constructor(request: APIRequestContext) {
    this.client = new AuthClient(
      request,
      Config.baseUrl,
      process.env['MARKETING_TOKEN'] ?? process.env['BEARER_TOKEN'] ?? '',
    );
    // Attach retailer-id as a default header
    Object.assign(this.client['defaultHeaders'], {
      'x-retailer-id': DEFAULT_RETAILER_ID,
      'Content-Type':  'application/json',
      'Accept':        'application/json',
    });
  }

  /**
   * POST /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns
   */
  async create(
    payload: CreateCampaignPayload,
    advertiserId: string | number = DEFAULT_ADVERTISER_ID,
    headers?: Record<string, string>,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.CREATE_CAMPAIGN, { advertiser_id: advertiserId });
    return unwrapResult(await this.client.post(url, { data: payload, headers: headers ?? createMarketingHeaders() }));
  }

  /**
   * GET /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}
   */
  async get(
    advertiserId: string | number,
    campaignId: string | number,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.GET_CAMPAIGN, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return unwrapResult(await this.client.get(url));
  }

  /**
   * POST /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/report
   * (list — this backend has no plain GET list endpoint; /report doubles as list when called with just limit/offset)
   */
  async list(
    advertiserId: string | number = DEFAULT_ADVERTISER_ID,
    query?: Record<string, unknown>,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.LIST_CAMPAIGNS_REPORT, { advertiser_id: advertiserId });
    const { limit, offset, status, ...rest } = query ?? {};
    const body: Record<string, unknown> = {
      limit: limit ?? 10,
      offset: offset ?? 0,
      ...rest,
    };
    if (status !== undefined) body['status'] = status;
    return unwrapResult(await this.client.post(url, { data: body }));
  }

  /**
   * PUT /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}
   */
  async update(
    advertiserId: string | number,
    campaignId: string | number,
    payload: UpdateCampaignPayload,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.UPDATE_CAMPAIGN, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return unwrapResult(await this.client.put(url, { data: payload }));
  }

  /**
   * DELETE /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/delete
   */
  async delete(
    advertiserId: string | number,
    campaignId: string | number,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.DELETE_CAMPAIGN, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return this.client.delete(url);
  }

  /**
   * PUT /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/publish
   */
  async publish(
    advertiserId: string | number,
    campaignId: string | number,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.PUBLISH_CAMPAIGN, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return this.client.put(url, { data: {} });
  }

  /**
   * PUT /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/unpublish
   */
  async unpublish(
    advertiserId: string | number,
    campaignId: string | number,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.UNPUBLISH_CAMPAIGN, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return this.client.put(url, { data: {} });
  }
}
