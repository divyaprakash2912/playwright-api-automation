import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { FORECASTING_ENDPOINTS, buildUrl } from '@/constants/endpoints';
import { createForecastingHeaders } from '@/constants/headers';
import {
  AdvertiserForecastPayload,
  InventoryForecastPayload,
  InitiateForecastPayload,
} from '@/models/Forecasting';
import Logger from '@/helpers/Logger';

export class ForecastingApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, createForecastingHeaders());
  }

  async campaignForecast(
    campaignId: number,
    includeSpend = true,
    includeImpression = true,
  ): Promise<ApiResponse> {
    const url = `${FORECASTING_ENDPOINTS.CAMPAIGN_FORECAST}/${campaignId}`;
    Logger.info('Campaign forecast', { campaignId, includeSpend, includeImpression });
    return this.get(url, {
      params: { include_spend: includeSpend, include_impression: includeImpression },
    });
  }

  async advertiserForecast(payload: AdvertiserForecastPayload): Promise<ApiResponse> {
    Logger.info('Advertiser forecast', { advertiser_id: payload.advertiser_id });
    return this.post(FORECASTING_ENDPOINTS.ADVERTISER_FORECAST, { json: payload });
  }

  async advertiserForecastPoll(forecastId: string): Promise<ApiResponse> {
    const url = `${FORECASTING_ENDPOINTS.ADVERTISER_FORECAST_POLLING}/${forecastId}`;
    Logger.info('Advertiser forecast poll', { forecastId });
    return this.get(url);
  }

  async inventoryForecast(payload: InventoryForecastPayload): Promise<ApiResponse> {
    Logger.info('Inventory forecast');
    return this.post(FORECASTING_ENDPOINTS.INVENTORY_FORECAST, { json: payload });
  }

  async initiateForecast(payload: InitiateForecastPayload): Promise<ApiResponse> {
    Logger.info('Initiate forecast', { forecast_type: payload.forecast_type });
    return this.post(FORECASTING_ENDPOINTS.INITIATE_FORECAST, { json: payload });
  }

  async fetchForecast(forecastId: string): Promise<ApiResponse> {
    Logger.info('Fetch forecast', { forecastId });
    return this.get(FORECASTING_ENDPOINTS.FETCH_FORECAST, {
      params: { forecast_id: forecastId },
    });
  }
}
