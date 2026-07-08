export interface CampaignPayload {
  entityId: string;
  entityType: 'AGENCY' | 'CLIENT';
  userId?: number;
  campaign: {
    name: string;
    type: string;
    country: string;
    status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'COMPLETED';
    objective: string;
    category: string;
    brief: string;
    metadata?: Record<string, unknown>;
    startDate: number;
    endDate: number;
    audienceIds: string[];
  };
}

export interface UpdateCampaignPayload {
  entityId: string;
  entityType: 'AGENCY' | 'CLIENT';
  campaign: {
    campaignId: number;
    name?: string;
    category?: string;
    brief?: string;
    metadata?: Record<string, unknown>;
    startDate?: number;
    endDate?: number;
    audienceIds?: string[];
  };
}

export interface UpdateCampaignStatusPayload {
  entityId: string;
  entityType: 'AGENCY' | 'CLIENT';
  campaign: {
    campaignId: number;
    status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'COMPLETED';
  };
}

export interface FetchCampaignsParams {
  entityId: string | number;
  entityType: 'AGENCY' | 'CLIENT';
  campaignId?: number;
  selectors?: string[];
  filters?: Array<{ column: string; operator: string; value: unknown[] }>;
  limit?: number;
  offset?: number;
  orderBy?: Array<{ column: string; order: 'ASC' | 'DESC' }>;
}

export interface AudiencePayload {
  entityId: string;
  entityType: 'AGENCY' | 'CLIENT';
  audience: {
    name: string;
    type: string;
    info: {
      filters?: Array<{ column: string; operator: string; value: string[] }>;
      [key: string]: unknown;
    };
  };
}

export interface UpdateAudiencePayload {
  entityId: string;
  entityType: 'AGENCY' | 'CLIENT';
  audience: {
    audienceId: string;
    name: string;
    type: string;
    info: {
      filters?: Array<{ column: string; operator: string; value: string[] }>;
      [key: string]: unknown;
    };
  };
}

export interface AudienceAttachPayload {
  entityId: string | number;
  entityType: 'AGENCY' | 'CLIENT';
  campaignId: number;
  audiences: Array<{ audienceId: string; action: 'ATTACH' | 'DETACH' }>;
}

export interface FetchAudienceParams {
  entityId?: string | number;
  entityType?: 'AGENCY' | 'CLIENT';
  audienceId?: string;
  allAudiences?: boolean;
  selectors?: string[];
  limit?: number;
  offset?: number;
}
