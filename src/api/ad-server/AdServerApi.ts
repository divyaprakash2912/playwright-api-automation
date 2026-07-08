import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { AD_SERVER_ENDPOINTS } from '@/constants/endpoints';
import Logger from '@/helpers/Logger';

const AD_SERVER_URL = process.env['AD_SERVER_URL'] ?? '';
const AUTH_TOKEN    = process.env['AD_SERVER_X_TOKEN'] ?? '';
const C2O_AUTH_TOKEN = process.env['AD_SERVER_AUTH_TOKEN'] ?? '';
const RETAILER_ID   = process.env['AD_SERVER_RETAILER_ID'] ?? '';
const CLI_UBID      = process.env['AD_SERVER_CLI_UBID'] ?? '';

export class AdServerApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, AD_SERVER_URL);
  }

  async getSda(url: string): Promise<ApiResponse> {
    Logger.info('AdServer SDA GET', { url });
    return this.get(url, {
      headers: {
        'x-token':       AUTH_TOKEN,
        'x-retailer-id': RETAILER_ID,
        'x-ubid':        CLI_UBID,
      },
    });
  }

  async postC2o(url: string, payload: any): Promise<ApiResponse> {
    Logger.info('AdServer C2O POST', { url });
    return this.post(url, {
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': C2O_AUTH_TOKEN,
      },
      json: payload,
    });
  }
}
