import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { BILLING_ENDPOINTS } from '@/constants/endpoints';
import type { CreateWalletPayload, TransferWalletPayload } from '@/models/Billing';
import { COMMON_HEADERS } from '@/constants/headers';
import Logger from '@/helpers/Logger';

const X_TOKEN = process.env['X_TOKEN'] ?? '';
const RETAILER_ID = process.env['DEFAULT_RETAILER_ID'] ?? '303';
const UBID = process.env['UBID'] ?? 'unique12345';

function billingHeaders(): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': X_TOKEN,
    'x-ua-token': X_TOKEN,
    'x-retailer-id': RETAILER_ID,
    'x-referer': 'platform',
    'x-ubid': UBID,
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
