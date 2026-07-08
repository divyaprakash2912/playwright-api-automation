import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { BILLING_ENDPOINTS } from '@/constants/endpoints';
import type { CreateWalletPayload, TransferWalletPayload } from '@/models/Billing';
import Logger from '@/helpers/Logger';

function billingHeaders(): Record<string, string> {
  const token = process.env['BILLING_TOKEN'] ?? process.env['BEARER_TOKEN'] ?? '';
  const retailerId = process.env['DEFAULT_RETAILER_ID'] ?? '303';
  const ubid = process.env['UBID'] ?? 'unique12345';
  return {
    'x-token': token,
    'x-ua-token': token,
    'x-retailer-id': retailerId,
    'x-referer': 'platform',
    'x-ubid': ubid,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

export class WalletApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, billingHeaders());
  }

  create(payload: CreateWalletPayload): Promise<ApiResponse> {
    Logger.info('Create wallet', { entityId: payload.entityId });
    return this.post(BILLING_ENDPOINTS.CREATE_WALLET, { data: payload });
  }

  transfer(payload: TransferWalletPayload): Promise<ApiResponse> {
    Logger.info('Transfer wallet', { entityId: payload.entityId });
    return this.post(BILLING_ENDPOINTS.TRANSFER_WALLET, { data: payload });
  }

  queryBalance(query?: Record<string, unknown>): Promise<ApiResponse> {
    const jsonQuery = encodeURIComponent(JSON.stringify(query ?? {}));
    Logger.info('Query balance');
    return this.get(`${BILLING_ENDPOINTS.BALANCE_QUERY}?jsonQuery=${jsonQuery}`);
  }

  getWalletLogs(walletId: string, query?: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('Get wallet logs', { walletId });
    const params: Record<string, string | number | boolean> = {
      billingProfileId: walletId,
      ...(query as Record<string, string | number | boolean> | undefined),
    };
    return this.get(BILLING_ENDPOINTS.WALLET_LOGS, { params });
  }

  getBillingSettings(): Promise<ApiResponse> {
    Logger.info('Get billing settings');
    return this.get(BILLING_ENDPOINTS.BILLING_SETTINGS);
  }
}
