import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { BILLING_ENDPOINTS, buildUrl } from '@/constants/endpoints';
import type { CreateTransactionPayload } from '@/models/Billing';
import { COMMON_HEADERS } from '@/constants/headers';
import Logger from '@/helpers/Logger';

const X_TOKEN = process.env['X_TOKEN'] ?? '';
const RETAILER_ID = process.env['DEFAULT_RETAILER_ID'] ?? '303';

function billingHeaders(): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': X_TOKEN,
    'x-retailer-id': RETAILER_ID,
  };
}

export class TransactionApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, billingHeaders());
  }

  create(
    advertiserId: string | number,
    payload: CreateTransactionPayload,
  ): Promise<ApiResponse> {
    Logger.info('Create transaction', { advertiserId });
    const url = buildUrl(BILLING_ENDPOINTS.CREATE_TRANSACTION, {
      advertiser_id: advertiserId,
    });
    return this.post(url, { data: payload });
  }

  getById(advertiserId: string | number, transactionId: string): Promise<ApiResponse> {
    Logger.info('Get transaction', { advertiserId, transactionId });
    const url = buildUrl(BILLING_ENDPOINTS.GET_TRANSACTION, {
      advertiser_id: advertiserId,
      transaction_id: transactionId,
    });
    return this.get(url);
  }

  list(
    advertiserId: string | number,
    query?: Record<string, unknown>,
  ): Promise<ApiResponse> {
    Logger.info('List transactions', { advertiserId });
    const url = buildUrl(BILLING_ENDPOINTS.LIST_TRANSACTIONS, {
      advertiser_id: advertiserId,
    });
    return this.get(url, {
      params: query as Record<string, string | number | boolean> | undefined,
    });
  }
}
