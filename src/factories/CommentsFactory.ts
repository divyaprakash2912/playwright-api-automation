import type { CreateCommentsRequest, GetCommentsQuery } from '@/models/Comments';

const COMMENTS_CLIENT_ID = process.env['COMMENTS_CLIENT_ID'] ?? '';

export function buildCreateCommentPayload(
  overrides?: Partial<CreateCommentsRequest>,
): CreateCommentsRequest {
  return {
    clientId: COMMENTS_CLIENT_ID,
    hadesEntityId: '303',
    hadesEntityType: 'AGENCY',
    entityId: '1234698',
    entityType: 'CLIENT',
    comments: [
      {
        timestamp: Date.now(),
        commentDetails: {
          commentedFrom: 'QA Tester',
          message: `Test Comment ${Date.now()}`,
          attachments: [],
        },
      },
    ],
    ...overrides,
  };
}

export function buildGetCommentsQuery(
  overrides?: Partial<GetCommentsQuery>,
): GetCommentsQuery {
  return {
    clientId: COMMENTS_CLIENT_ID,
    limit: 1000,
    offset: 0,
    hadesEntityId: '303',
    hadesEntityType: 'AGENCY',
    entityId: '1234698',
    entityType: 'CLIENT',
    ...overrides,
  };
}
