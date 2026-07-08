import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { COMMENTS_ENDPOINTS } from '@/constants/endpoints';
import { createCommentsHeaders } from '@/constants/headers';
import type { CreateCommentsRequest, GetCommentsQuery } from '@/models/Comments';
import Logger from '@/helpers/Logger';

export class CommentsApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, createCommentsHeaders());
  }

  create(payload: CreateCommentsRequest): Promise<ApiResponse> {
    Logger.info('Create comment', { entityId: payload.entityId });
    return this.post(COMMENTS_ENDPOINTS.CREATE_COMMENT, { data: payload });
  }

  fetch(query: GetCommentsQuery): Promise<ApiResponse> {
    Logger.info('Get comments');
    const encoded = encodeURIComponent(JSON.stringify(query));
    return this.get(`${COMMENTS_ENDPOINTS.LIST_COMMENTS}?jsonQuery=${encoded}`);
  }

  list(query: GetCommentsQuery): Promise<ApiResponse> {
    Logger.info('List comments');
    const encoded = encodeURIComponent(JSON.stringify(query));
    return this.get(`${COMMENTS_ENDPOINTS.LIST_COMMENTS}?jsonQuery=${encoded}`);
  }
}
