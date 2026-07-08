import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { BILLING_ENDPOINTS, buildUrl } from '@/constants/endpoints';
import type { CreateTransactionPayload } from '@/models/Billing';
import Logger from '@/helpers/Logger';

function billingHeaders(): Record<string, string> {
  const token = process.env['BILLING_TOKEN'] ?? process.env['BEARER_TOKEN'] ?? '';
  const retailerId = process.env['DEFAULT_RETAILER_ID'] ?? '303';
  return {
    'x-token': token,
    'x-retailer-id': retailerId,
    'Content-Type': 'application/json',
    Accept: 'application/json',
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
