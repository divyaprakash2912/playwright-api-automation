export interface FetchQuery {
  clientId?: number | string;
  marketingCampaignId?: number | string;
  campaignType?: string;
  currency?: string;
  offset?: number;
  limit?: number;
  application?: string;
  pageTypeId?: number | string;
  inventoryId?: number | string;
  creativeId?: number | string;
  templateId?: number | string;
  tagName?: string;
  entityType?: string;
  settingId?: number | string;
  page?: number;
  pageSize?: number;
  filters?: Array<{ column: string; operator: string; value: unknown }>;
  orderBy?: { orderingColumns: string[]; sortOrder?: string };
}

export interface BrandAdsCampaignPayload {
  clientId: number | string;
  name: string;
  status?: string;
  country?: string;
  countryCode?: string;
  startDate?: number;
  endDate?: number;
  campaignSubType?: string;
  alias?: string;
  objective?: string;
  type?: string;
  budgetType?: string;
  spendCap?: number;
  priorityScore?: number;
  budget?: number;
  isEanEnabled?: boolean;
  bid?: number;
  chargableBid?: number;
  marketingCampaignType?: string;
  currency?: string;
  computeAutoDailyBudget?: boolean;
  marketingCampaignMetadata?: Record<string, unknown>;
  bidType?: string;
  budgetDeliveryMode?: string;
  dailyBudgetType?: string;
  marketingCampaignUiFilters?: Record<string, unknown>;
  domain?: string;
  [key: string]: unknown;
}

export interface AssignReviewerPayload {
  marketingCampaignId: number | string;
  reviewerId: number | string;
  clientId?: number | string;
  [key: string]: unknown;
}

export interface CreativeTemplatePayload {
  clientId?: number | string;
  name: string;
  displayName?: string;
  description?: string;
  status?: string;
  configuration?: Record<string, unknown>;
  tags?: string[];
  attributes?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface InventoryConfigPayload {
  clientId?: number | string;
  name: string;
  displayName?: string;
  description?: string;
  status?: string;
  configuration?: Record<string, unknown>;
  settings?: Record<string, unknown>;
  data?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface RegisteredTagsQuery {
  clientId: number | string;
  entityType?: string;
  tagType?: string;
  endpoint?: string;
}

export interface DistinctTagsQuery {
  clientId: number | string;
  tag?: string;
  endpoint: string;
}

export interface SaveCreativesPayload {
  clientId?: number | string;
  marketingCampaignId?: number | string;
  creatives?: unknown[];
  [key: string]: unknown;
}

export interface SaveTargetingSettingsPayload {
  clientId?: number | string;
  marketingCampaignId?: number | string;
  endpoint?: string;
  jsonQuery?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ProductCountPayload {
  clientId?: number | string;
  marketingCampaignId?: number | string;
  filters?: Record<string, unknown>[];
  [key: string]: unknown;
}
