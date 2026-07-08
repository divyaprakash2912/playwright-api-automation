export interface CommentDetail {
  commentedFrom: string;
  message: string;
  attachments: string[];
}

export interface CommentPayload {
  timestamp?: number;
  commentDetails: CommentDetail;
}

export interface CreateCommentsRequest {
  clientId: string | number;
  hadesEntityId: string | number;
  hadesEntityType: string;
  entityId: string | number;
  entityType: string;
  comments: CommentPayload[];
}

export interface GetCommentsQuery {
  clientId?: string | number;
  limit?: number;
  offset?: number;
  hadesEntityId?: string | number;
  hadesEntityType?: string;
  entityId?: string | number;
  entityType?: string;
  fromTime?: number;
  toTime?: number;
}
