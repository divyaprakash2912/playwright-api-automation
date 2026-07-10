import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import { AUDIENCE_ENDPOINTS } from '@/constants/endpoints';
import type { RegisterTagPayload, PostUserTagsPayload } from '@/models/Audience';
import { COMMON_HEADERS } from '@/constants/headers';
import Logger from '@/helpers/Logger';

const CLIENT_ID = parseInt(
  process.env['CLIENT_ID'] ?? process.env['USER_TAGGING_CLIENT_ID'] ?? '1234700',
  10,
);

const UA_TOKEN = process.env['X_UA_TOKEN'] ?? '';
const UBID = process.env['UBID'] ?? process.env['USER_TAGGING_UBID'] ?? 'unique12345';

function userTaggingHeaders(): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-ua-token': UA_TOKEN,
    'x-ubid': UBID,
  };
}

export class UserTagsApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, userTaggingHeaders());
  }

  registerTag(
    payload: RegisterTagPayload,
    headers?: Record<string, string>,
  ): Promise<ApiResponse> {
    Logger.info('Register tag', { tag: payload.tag });
    return this.post(AUDIENCE_ENDPOINTS.REGISTER_TAG, { headers, data: payload });
  }

  postUserTags(payload: PostUserTagsPayload): Promise<ApiResponse> {
    Logger.info('Post user tags', { clientId: payload.client_id });
    return this.post(AUDIENCE_ENDPOINTS.POST_USER_TAGS, { data: payload });
  }

  getUserTags(clientId: string, query?: Record<string, unknown>): Promise<ApiResponse> {
    const jsonQuery = encodeURIComponent(
      JSON.stringify({ client_id: clientId ?? CLIENT_ID, ...query }),
    );
    Logger.info('Get user tags', { clientId });
    return this.get(`${AUDIENCE_ENDPOINTS.GET_USER_TAGS}?jsonQuery=${jsonQuery}`);
  }

  getRegisteredTags(query?: Record<string, unknown>): Promise<ApiResponse> {
    const jsonQuery = encodeURIComponent(
      JSON.stringify({
        client_id: CLIENT_ID,
        entity_type: 'user',
        tag_type: 'native',
        ...query,
      }),
    );
    Logger.info('Get registered tags');
    return this.get(`${AUDIENCE_ENDPOINTS.GET_REGISTERED_TAGS}?jsonQuery=${jsonQuery}`);
  }
}
