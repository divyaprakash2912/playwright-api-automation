import { APIRequestContext } from '@playwright/test';
import { AuthClient } from '@/clients/AuthClient';
import { ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { MARKETING_ENDPOINTS, buildUrl } from '@/constants/endpoints';
import { createMarketingHeaders } from '@/constants/headers';
import type { UpdateAdGroupPayload } from '@/models/Campaign';

const DEFAULT_ADVERTISER_ID = process.env['DEFAULT_ADVERTISER_ID'] ?? Config.advertiserID;
const DEFAULT_RETAILER_ID   = process.env['DEFAULT_RETAILER_ID']   ?? Config.retailerID;

/** V2 adgroup responses wrap the payload under `result` — unwrap it so callers/schemas see a flat object. */
function unwrapResult(response: ApiResponse): ApiResponse {
  const body = response.body;
  if (body && typeof body === 'object' && 'result' in body) {
    return { ...response, body: body.result };
  }
  return response;
}

export class AdGroupApi {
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
   * POST /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups
   */
  async create(
    advertiserId: string | number = DEFAULT_ADVERTISER_ID,
    campaignId: string | number,
    payload: any,
    headers?: Record<string, string>,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.CREATE_ADGROUP, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return unwrapResult(await this.client.post(url, { data: payload, headers: headers ?? createMarketingHeaders() }));
  }

  /**
   * GET /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}
   */
  async get(
    advertiserId: string | number,
    campaignId: string | number,
    adgroupId: string | number,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.GET_ADGROUP, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
      adgroup_id:    adgroupId,
    });
    return unwrapResult(await this.client.get(url));
  }

  /**
   * GET /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups
   */
  async list(
    advertiserId: string | number = DEFAULT_ADVERTISER_ID,
    campaignId: string | number,
    query?: Record<string, unknown>,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.LIST_ADGROUPS, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    if (!query || Object.keys(query).length === 0) {
      return unwrapResult(await this.client.get(url));
    }
    const qs = new URLSearchParams(
      Object.entries(query).map(([k, v]): [string, string] => [k, String(v)]),
    ).toString();
    return unwrapResult(await this.client.get(qs ? `${url}?${qs}` : url));
  }

  /**
   * PUT /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}
   */
  async update(
    advertiserId: string | number,
    campaignId: string | number,
    adgroupId: string | number,
    payload: UpdateAdGroupPayload,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.UPDATE_ADGROUP, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
      adgroup_id:    adgroupId,
    });
    return unwrapResult(await this.client.put(url, { data: payload }));
  }

  /**
   * DELETE /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}/delete
   */
  async delete(
    advertiserId: string | number,
    campaignId: string | number,
    adgroupId: string | number,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.DELETE_ADGROUP, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
      adgroup_id:    adgroupId,
    });
    return this.client.delete(url);
  }

  /**
   * PUT /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}/publish
   */
  async publish(
    advertiserId: string | number,
    campaignId: string | number,
    adgroupId: string | number,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.PUBLISH_ADGROUP, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
      adgroup_id:    adgroupId,
    });
    return this.client.put(url, { data: {} });
  }

  /**
   * PUT /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}/unpublish
   */
  async unpublish(
    advertiserId: string | number,
    campaignId: string | number,
    adgroupId: string | number,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.UNPUBLISH_ADGROUP, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
      adgroup_id:    adgroupId,
    });
    return this.client.put(url, { data: {} });
  }

  /**
   * POST /marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/report
   */
  async listReport(
    advertiserId: string | number = DEFAULT_ADVERTISER_ID,
    campaignId: string | number,
    payload: Record<string, unknown>,
    headers?: Record<string, string>,
  ): Promise<ApiResponse> {
    const url = buildUrl(MARKETING_ENDPOINTS.LIST_ADGROUPS_REPORT, {
      advertiser_id: advertiserId,
      campaign_id:   campaignId,
    });
    return unwrapResult(await this.client.post(url, { data: payload, headers: headers ?? createMarketingHeaders() }));
  }
}
