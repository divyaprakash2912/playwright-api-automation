import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { ONBOARDING_ENDPOINTS } from '@/constants/endpoints';
import type {
  SellerConfigPayload,
  SellerConfigQuery,
  AssignPackageReportPayload,
  StatusUpdatePayload,
  StatusQuery,
} from '@/models/Onboarding';
import { COMMON_HEADERS } from '@/constants/headers';
import Logger from '@/helpers/Logger';

const UA_TOKEN = process.env['X_UA_TOKEN'] ?? '';
const UBID = process.env['UBID'] ?? process.env['USER_TAGGING_UBID'] ?? '';

export class OnboardingApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, {
      ...COMMON_HEADERS,
      'x-ua-token': UA_TOKEN,
      'x-ubid': UBID,
    });
  }

  /** POST /onBoardingSvcV2/sellerConfig */
  createConfig(payload: SellerConfigPayload): Promise<ApiResponse> {
    Logger.info('Create onboarding config', { clientId: payload.clientId });
    return this.post(ONBOARDING_ENDPOINTS.POST_CONFIG, { data: payload });
  }

  /** GET /onBoardingSvcV2/sellerConfig */
  getConfig(query: SellerConfigQuery): Promise<ApiResponse> {
    Logger.info('Get onboarding config', query as unknown as Record<string, unknown>);
    return this.get(ONBOARDING_ENDPOINTS.GET_CONFIG, {
      params: query as Record<string, string | number | boolean>,
    });
  }

  /** PUT /onBoardingSvcV2/sellerConfig */
  updateConfig(payload: SellerConfigPayload): Promise<ApiResponse> {
    Logger.info('Update onboarding config', { clientId: payload.clientId });
    return this.put(ONBOARDING_ENDPOINTS.UPDATE_CONFIG, { data: payload });
  }

  /** POST /onBoardingSvcV2/assignPackageReport */
  assignReport(payload: AssignPackageReportPayload): Promise<ApiResponse> {
    Logger.info('Assign onboarding report', { sellerId: payload.sellerId });
    return this.post(ONBOARDING_ENDPOINTS.POST_ASSIGN_REPORT, { data: payload });
  }

  /** POST /onBoardingSvcV2/status */
  updateStatus(payload: StatusUpdatePayload): Promise<ApiResponse> {
    Logger.info('Update onboarding status', { sellerId: payload.sellerId });
    return this.post(ONBOARDING_ENDPOINTS.POST_STATUS, { data: payload });
  }

  /** GET /onBoardingSvcV2/status */
  getStatus(query: StatusQuery): Promise<ApiResponse> {
    Logger.info('Get onboarding status', query as unknown as Record<string, unknown>);
    return this.get(ONBOARDING_ENDPOINTS.GET_STATUS, {
      params: query as Record<string, string | number | boolean>,
    });
  }
}
