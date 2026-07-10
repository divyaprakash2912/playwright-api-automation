import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { CATALOG_ENDPOINTS } from '@/constants/endpoints';
import { createCatalogHeaders } from '@/constants/headers';
import Logger from '@/helpers/Logger';

export class CatalogApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, createCatalogHeaders());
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
