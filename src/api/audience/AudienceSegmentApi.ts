import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { AUDIENCE_ENDPOINTS, buildUrl } from '@/constants/endpoints';
import { createAudienceHeaders } from '@/constants/headers';
import type {
  AudienceSegmentPayload,
  UploadAudiencePayload,
  EstimateReachPayload,
} from '@/models/Audience';
import Logger from '@/helpers/Logger';

export class AudienceSegmentApi extends ApiClient {
  constructor(request: APIRequestContext) {
    const retailerId = process.env['DEFAULT_RETAILER_ID'] ?? '303';
    super(request, Config.baseUrl, {
      ...createAudienceHeaders(),
      'x-retailer-id': retailerId,
    });
  }

  create(payload: AudienceSegmentPayload): Promise<ApiResponse> {
    Logger.info('Create audience segment', { name: payload.name });
    return this.post(AUDIENCE_ENDPOINTS.CREATE_SEGMENT, { data: payload });
  }

  getById(segmentId: string | number): Promise<ApiResponse> {
    Logger.info('Get audience segment', { segmentId });
    const url = buildUrl(AUDIENCE_ENDPOINTS.GET_SEGMENT, { segment_id: segmentId });
    return this.get(url);
  }

  list(query?: Record<string, unknown>): Promise<ApiResponse> {
    Logger.info('List audience segments');
    return this.get(AUDIENCE_ENDPOINTS.LIST_SEGMENTS, {
      params: query as Record<string, string | number | boolean> | undefined,
    });
  }

  async upload(payload: UploadAudiencePayload): Promise<ApiResponse> {
    Logger.info('Upload audience segment', { segmentId: payload.segmentId });
    const { segmentId, csvContent, mode, audience_type, is_visible, display_name, name } = payload;

    let csvBuffer: Buffer;
    if (
      csvContent.includes('\n') ||
      csvContent.startsWith('email') ||
      csvContent.startsWith('maid') ||
      csvContent.startsWith('phone')
    ) {
      csvBuffer = Buffer.from(csvContent);
    } else {
      const fs = await import('fs');
      const path = await import('path');
      csvBuffer = fs.readFileSync(path.resolve(csvContent));
    }

    const url = buildUrl(AUDIENCE_ENDPOINTS.UPLOAD_SEGMENT, { segment_id: segmentId });

    const formData: Record<string, unknown> = {
      mode,
      file_path: { name: 'audience.csv', mimeType: 'text/csv', buffer: csvBuffer },
    };
    if (audience_type) formData['audience_type'] = audience_type;
    if (is_visible !== undefined) formData['is_visible'] = String(is_visible);
    if (display_name) formData['display_name'] = display_name;
    if (name) formData['name'] = name;

    return this.put(url, { data: formData });
  }

  estimateReach(payload: EstimateReachPayload): Promise<ApiResponse> {
    Logger.info('Estimate audience reach');
    return this.post(AUDIENCE_ENDPOINTS.ESTIMATE_REACH, { data: payload });
  }

  delete(segmentId: string | number): Promise<ApiResponse> {
    Logger.info('Delete audience segment', { segmentId });
    const url = buildUrl(AUDIENCE_ENDPOINTS.DELETE_SEGMENT, { segment_id: segmentId });
    return super.delete(url);
  }
}
