import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { KAM_ENDPOINTS } from '@/constants/endpoints';
import { createKamHeaders } from '@/constants/headers';
import Logger from '@/helpers/Logger';

export class KamReportApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, createKamHeaders());
  }

  // --- Reports ---

  async getReport(payload: any): Promise<ApiResponse> {
    Logger.info('KAM get report');
    return this.post(KAM_ENDPOINTS.FETCH_REPORT, { json: payload });
  }

  async getReportClient(payload: any): Promise<ApiResponse> {
    Logger.info('KAM get report client');
    return this.post(KAM_ENDPOINTS.FETCH_REPORT_CLIENT, { json: payload });
  }

  async getReportUser(payload: any): Promise<ApiResponse> {
    Logger.info('KAM get report user');
    return this.post(KAM_ENDPOINTS.FETCH_REPORT_USER, { json: payload });
  }

  // --- Configuration ---

  async getConfiguration(query: any = {}): Promise<ApiResponse> {
    Logger.info('KAM get configuration');
    return this.get(KAM_ENDPOINTS.FETCH_CONFIG, { params: query as any });
  }

  async createConfiguration(payload: any): Promise<ApiResponse> {
    Logger.info('KAM create configuration');
    return this.post(KAM_ENDPOINTS.CREATE_CONFIG, { json: payload });
  }

  async updateConfiguration(payload: any): Promise<ApiResponse> {
    Logger.info('KAM update configuration');
    return this.put(KAM_ENDPOINTS.UPDATE_CONFIG, { json: payload });
  }

  async estimateConfiguration(payload: any): Promise<ApiResponse> {
    Logger.info('KAM estimate configuration');
    return this.post(KAM_ENDPOINTS.ESTIMATE_CONFIG, { json: payload });
  }

  async refreshConfiguration(payload: any): Promise<ApiResponse> {
    Logger.info('KAM refresh configuration');
    return this.post(KAM_ENDPOINTS.REFRESH_CONFIG, { json: payload });
  }

  // --- Segments ---

  async getSegments(query: any = {}): Promise<ApiResponse> {
    Logger.info('KAM get segments');
    return this.get(KAM_ENDPOINTS.FETCH_SEGMENTS, { params: query as any });
  }

  async createSegment(payload: any): Promise<ApiResponse> {
    Logger.info('KAM create segment');
    return this.post(KAM_ENDPOINTS.CREATE_SEGMENT, { json: payload });
  }

  async updateSegment(payload: any): Promise<ApiResponse> {
    Logger.info('KAM update segment');
    return this.put(KAM_ENDPOINTS.UPDATE_SEGMENT, { json: payload });
  }

  async deleteSegment(segmentId: string | number): Promise<ApiResponse> {
    Logger.info('KAM delete segment', { segmentId });
    return this.delete(`${KAM_ENDPOINTS.CREATE_SEGMENT}/${segmentId}`);
  }
}
