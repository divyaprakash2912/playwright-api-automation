import { APIRequestContext } from '@playwright/test';
import { AuthClient } from '@/clients/AuthClient';
import { ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { MARKETING_ENDPOINTS, buildUrl } from '@/constants/endpoints';
import { createMarketingHeaders } from '@/constants/headers';


const DEFAULT_ADVERTISER_ID = process.env['DEFAULT_ADVERTISER_ID'] ?? Config.advertiserID;
const DEFAULT_RETAILER_ID   = process.env['DEFAULT_RETAILER_ID']   ?? Config.retailerID;

/** V2 responses wrap the payload under `result` — unwrap it so callers/schemas see a flat object. */
function unwrapResult(response: ApiResponse): ApiResponse {
  const body = response.body;
  if (body && typeof body === 'object' && 'result' in body) {
    return { ...response, body: body.result };
  }
  return response;
}

export class CreativeApi {
  private readonly client: AuthClient;

  constructor(request: APIRequestContext) {
    this.client = new AuthClient(
      request,
      Config.baseUrl,
      process.env['MARKETING_TOKEN'] ?? process.env['BEARER_TOKEN'] ?? '',
    );
    Object.assign(this.client['defaultHeaders'], {
      'x-retailer-id': DEFAULT_RETAILER_ID,
      'Content-Type':  'application/json',
      'Accept':        'application/json',
    });
  }

  /**
   * POST /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}/creatives
   * Source reference: /marketing/v2/advertiser/{id}/sponsored_display/campaigns/{cid}/adgroups/{aid}/ad_creative
   */
  async create(
    advertiserId: string | number = DEFAULT_ADVERTISER_ID,
    campaignId: string | number,
    adgroupId: string | number,
    payload: any,
    headers?: Record<string, string>,
  ): Promise<ApiResponse> {
    const url = this.creativeListUrl(advertiserId, campaignId, adgroupId);
    return unwrapResult(await this.client.post(url, { data: payload, headers: headers ?? createMarketingHeaders() }));
  }

  /**
   * GET .../ad_creative/{creative_id}
   */
  async get(
    advertiserId: string | number,
    campaignId: string | number,
    adgroupId: string | number,
    creativeId: string | number,
  ): Promise<ApiResponse> {
    const url = this.creativeItemUrl(advertiserId, campaignId, adgroupId, creativeId);
    return unwrapResult(await this.client.get(url));
  }

  /**
   * PUT .../ad_creative/{creative_id}
   */
  async update(
    advertiserId: string | number,
    campaignId: string | number,
    adgroupId: string | number,
    creativeId: string | number,
    payload: any,
  ): Promise<ApiResponse> {
    const url = this.creativeItemUrl(advertiserId, campaignId, adgroupId, creativeId);
    return unwrapResult(await this.client.put(url, { data: payload }));
  }

  /**
   * GET /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/targeting/adgroups/{adgroup_id}
   */
  async getTargeting(
    advertiserId: string | number,
    campaignId: string | number,
    adgroupId: string | number,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.GET_TARGETING, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
      adgroup_id:    adgroupId,
    });
    return this.client.get(url);
  }

  /**
   * POST /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/targeting/adgroups/{adgroup_id}
   */
  async setTargeting(
    advertiserId: string | number,
    campaignId: string | number,
    adgroupId: string | number,
    payload: any,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.SET_TARGETING, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
      adgroup_id:    adgroupId,
    });
    return this.client.post(url, { data: payload });
  }

  /**
   * PUT /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/targeting/adgroups/{adgroup_id}
   */
  async updateTargeting(
    advertiserId: string | number,
    campaignId: string | number,
    adgroupId: string | number,
    payload: any,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.UPDATE_TARGETING, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
      adgroup_id:    adgroupId,
    });
    return this.client.put(url, { data: payload });
  }

  // ---------------------------------------------------------------------------
  // V1 Creative
  // ---------------------------------------------------------------------------

  async getV1Creative(
    advertiserId: string | number,
    campaignId: string | number,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.GET_V1_CREATIVE, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return this.client.get(url);
  }

  // ---------------------------------------------------------------------------
  // V1 Targeting
  // ---------------------------------------------------------------------------

  async getV1Targeting(
    advertiserId: string | number,
    campaignId: string | number,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.GET_V1_TARGETING, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return this.client.get(url);
  }

  async updateV1Targeting(
    advertiserId: string | number,
    campaignId: string | number,
    payload: any,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.UPDATE_V1_TARGETING, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return this.client.put(url, { data: payload });
  }

  // ---------------------------------------------------------------------------
  // Private helpers — inline URL builders matching source creative.factory.ts
  // /marketing/v2/advertiser/{id}/sponsored_display/campaigns/{cid}/adgroups/{aid}/ad_creative
  // ---------------------------------------------------------------------------

  private creativeListUrl(
    advertiserId: string | number,
    campaignId: string | number,
    adgroupId: string | number,
  ): string {
    return `/marketing/v2/advertiser/${advertiserId}/sponsored_display/campaigns/${campaignId}/adgroups/${adgroupId}/ad_creative`;
  }

  private creativeItemUrl(
    advertiserId: string | number,
    campaignId: string | number,
    adgroupId: string | number,
    creativeId: string | number,
  ): string {
    return `/marketing/v2/advertiser/${advertiserId}/sponsored_display/campaigns/${campaignId}/adgroups/${adgroupId}/ad_creative/${creativeId}`;
  }
}
