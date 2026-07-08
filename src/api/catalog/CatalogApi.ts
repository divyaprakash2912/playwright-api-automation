import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { CATALOG_ENDPOINTS } from '@/constants/endpoints';
import { COMMON_HEADERS } from '@/constants/headers';
import Logger from '@/helpers/Logger';

export class CatalogApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, {
      ...COMMON_HEADERS,
      'x-token': process.env['MARKETING_TOKEN'] ?? process.env['BEARER_TOKEN'] ?? '',
      'x-retailer-id': process.env['DEFAULT_RETAILER_ID'] ?? '1',
    });
  }

  async syncProducts(payload: any): Promise<ApiResponse> {
    Logger.info('Catalog sync products');
    return this.post(CATALOG_ENDPOINTS.SYNC_PRODUCTS, { json: payload });
  }

  async syncProductsMultiLang(payload: any): Promise<ApiResponse> {
    Logger.info('Catalog sync products multi-lang');
    return this.post(CATALOG_ENDPOINTS.SYNC_PRODUCTS_MULTILANG, { json: payload });
  }
}
