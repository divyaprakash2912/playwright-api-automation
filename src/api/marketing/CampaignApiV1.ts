import { APIRequestContext } from '@playwright/test';
import { AuthClient } from '@/clients/AuthClient';
import { ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { MARKETING_ENDPOINTS, buildUrl } from '@/constants/endpoints';

const DEFAULT_ADVERTISER_ID = process.env['MARKETING_V1_ADVERTISER_ID'] ?? process.env['DEFAULT_ADVERTISER_ID'] ?? Config.advertiserID;
const DEFAULT_RETAILER_ID   =
  process.env['MARKETING_V1_RETAILER_ID'] ?? process.env['DEFAULT_RETAILER_ID'] ?? Config.retailerID;

/** V1 campaign create/get/update responses wrap the payload under `result` — unwrap it so callers/schemas see a flat object. */
function unwrapResult(response: ApiResponse): ApiResponse {
  const body = response.body;
  if (body && typeof body === 'object' && 'result' in body) {
    return { ...response, body: body.result };
  }
  return response;
}

export class CampaignApiV1 {
  private readonly client: AuthClient;

  constructor(request: APIRequestContext) {
    this.client = new AuthClient(
      request,
      Config.baseUrl,
      process.env['MARKETING_V1_TOKEN'] ?? process.env['MARKETING_TOKEN'] ?? process.env['BEARER_TOKEN'] ?? '',
    );
    Object.assign(this.client['defaultHeaders'], {
      'x-retailer-id': DEFAULT_RETAILER_ID,
      'Content-Type':  'application/json',
      'Accept':        'application/json',
    });
  }

  /**
   * POST /marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns
   */
  async create(
    payload: any,
    advertiserId: string | number = DEFAULT_ADVERTISER_ID,
    headers?: Record<string, string>,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.CREATE_V1_CAMPAIGN, { advertiser_id: advertiserId });
    return unwrapResult(await this.client.post(url, { data: payload, headers }));
  }

  /**
   * GET /marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}
   */
  async get(
    advertiserId: string | number,
    campaignId: string | number,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.GET_V1_CAMPAIGN, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return unwrapResult(await this.client.get(url));
  }

  /**
   * GET /marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns
   */
  async list(
    advertiserId: string | number = DEFAULT_ADVERTISER_ID,
    query?: Record<string, unknown>,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.LIST_V1_CAMPAIGNS, { advertiser_id: advertiserId });
    if (!query || Object.keys(query).length === 0) {
      return unwrapResult(await this.client.get(url));
    }
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (Array.isArray(v)) {
        for (const item of v) params.append(`${k}[]`, String(item));
      } else {
        params.append(k, String(v));
      }
    }
    const qs = params.toString();
    return unwrapResult(await this.client.get(qs ? `${url}?${qs}` : url));
  }

  /**
   * PUT /marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}
   */
  async update(
    advertiserId: string | number,
    campaignId: string | number,
    payload: any,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.UPDATE_V1_CAMPAIGN, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return unwrapResult(await this.client.put(url, { data: payload }));
  }

  /**
   * PUT /marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/publish
   */
  async publish(
    advertiserId: string | number,
    campaignId: string | number,
    userId: string | number = process.env['MARKETING_V1_USER_ID'] ?? '6030',
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.PUBLISH_V1_CAMPAIGN, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return this.client.put(url, { data: { userId } });
  }

  /**
   * PUT /marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/unpublish
   */
  async unpublish(
    advertiserId: string | number,
    campaignId: string | number,
    userId: string | number = process.env['MARKETING_V1_USER_ID'] ?? '6030',
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.UNPUBLISH_V1_CAMPAIGN, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return this.client.put(url, { data: { userId } });
  }

  /**
   * DELETE /marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}
   */
  async delete(
    advertiserId: string | number,
    campaignId: string | number,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.DELETE_V1_CAMPAIGN, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return this.client.delete(url);
  }

  /**
   * POST /marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/report
   */
  async report(
    advertiserId: string | number = DEFAULT_ADVERTISER_ID,
    payload: any = {},
    headers?: Record<string, string>,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.LIST_V1_CAMPAIGNS_REPORT, { advertiser_id: advertiserId });
    return this.client.post(url, { data: payload, headers });
  }
}
