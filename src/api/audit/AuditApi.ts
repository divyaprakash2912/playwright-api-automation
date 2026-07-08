import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { AUDIT_ENDPOINTS } from '@/constants/endpoints';
import { createAuditHeaders } from '@/constants/headers';
import type { AuditFiltersQuery, AuditLogsQuery } from '@/models/Audit';
import Logger from '@/helpers/Logger';

export class AuditApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, createAuditHeaders());
  }

  /** GET /audit/filters?jsonQuery=<encoded> */
  getFilters(query: AuditFiltersQuery): Promise<ApiResponse> {
    Logger.info('Get audit filters', query as unknown as Record<string, unknown>);
    const encoded = encodeURIComponent(JSON.stringify(query));
    return this.get(`${AUDIT_ENDPOINTS.GET_FILTERS}?jsonQuery=${encoded}`);
  }

  /** GET /audit/logs?jsonQuery=<encoded> */
  getLogs(query: AuditLogsQuery): Promise<ApiResponse> {
    Logger.info('Get audit logs', { entityId: query.entityId, entityType: query.entityType });
    const encoded = encodeURIComponent(JSON.stringify(query));
    return this.get(`${AUDIT_ENDPOINTS.GET_LOGS}?jsonQuery=${encoded}`);
  }
}
