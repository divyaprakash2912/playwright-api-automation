import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { REPORT_ENDPOINTS, buildUrl } from '@/constants/endpoints';
import { createReportHeaders } from '@/constants/headers';
import Logger from '@/helpers/Logger';

export class ReportApi extends ApiClient {
  private readonly advertiserId: string;

  constructor(request: APIRequestContext) {
    const retailerId = process.env['DEFAULT_RETAILER_ID'] ?? '1';
    super(request, Config.baseUrl, createReportHeaders(undefined, retailerId));
    this.advertiserId = process.env['REPORT_ADVERTISER_ID'] ?? process.env['DEFAULT_ADVERTISER_ID'] ?? '171306';
  }

  syncReport(payload: any): Promise<ApiResponse> {
    Logger.info('Sync report');
    return this.post(buildUrl(REPORT_ENDPOINTS.SYNC, { advertiser_id: this.advertiserId }), { data: payload });
  }

  asyncReport(payload: any): Promise<ApiResponse> {
    Logger.info('Async report');
    return this.post(buildUrl(REPORT_ENDPOINTS.ASYNC, { advertiser_id: this.advertiserId }), { data: payload });
  }

  jobStatus(jobId: string): Promise<ApiResponse> {
    Logger.info('Job status', { jobId });
    return this.get(buildUrl(REPORT_ENDPOINTS.JOB_STATUS, { advertiser_id: this.advertiserId, job_id: jobId }));
  }

  jobDownload(jobId: string): Promise<ApiResponse> {
    Logger.info('Job download', { jobId });
    return this.get(buildUrl(REPORT_ENDPOINTS.JOB_DOWNLOAD, { advertiser_id: this.advertiserId, job_id: jobId }));
  }

  help(payload: any): Promise<ApiResponse> {
    Logger.info('Help endpoint');
    return this.post(buildUrl(REPORT_ENDPOINTS.HELP, { advertiser_id: this.advertiserId }), { data: payload });
  }
}
