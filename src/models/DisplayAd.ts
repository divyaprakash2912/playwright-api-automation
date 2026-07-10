export interface BsdaBudgetSetting {
  budget_type?: 'AVERAGE_DAILY_BUDGET' | 'LIFETIME_BUDGET';
  daily_budget?: number;
  max_limit?: number;
  budget_pacing?: 'ACCELERATED' | 'STANDARD' | 'EVEN' | 'FRONTLOAD' | 'BACKLOAD';
  daily_budget_multiplier?: number;
}

export interface BsdaBiddingStrategy {
  type: 'CPC' | 'CPM';
  value?: number;
  biddable_value?: number;
}

export interface BsdaFrequencyCapRule {
  interval: { unit: string; value?: number };
  impressions: number;
}

export interface BsdaFrequencyCapping {
  is_enabled: boolean;
  rules?: BsdaFrequencyCapRule[];
}

export interface BsdaCreateCampaignPayload {
  name: string;
  campaign_type: 'AUCTION';
  bidding_strategy: BsdaBiddingStrategy;
  budget_setting: BsdaBudgetSetting;
  campaign_start_date: string;
  campaign_end_date?: string;
  frequency_capping?: BsdaFrequencyCapping;
  wallet_id?: string;
  priority?: 'HOUSE' | 'PRICE' | 'NETWORK';
}

export interface BsdaUpdateCampaignPayload {
  name?: string;
  campaign_start_date?: string;
  campaign_end_date?: string;
  budget_setting?: Partial<BsdaBudgetSetting>;
  frequency_capping?: BsdaFrequencyCapping;
  wallet_id?: string;
  priority?: 'HOUSE' | 'PRICE' | 'NETWORK';
}

export interface BsdaCampaignResponse {
  id: number;
  name: string;
  status: string;
  campaign_type: string;
  bidding_strategy: BsdaBiddingStrategy;
  budget_setting: BsdaBudgetSetting;
  campaign_start_date: string;
  campaign_end_date?: string;
  frequency_capping?: BsdaFrequencyCapping;
  wallet_id?: string;
  priority?: string;
}

export interface BsdaAdInventory {
  id: number;
  bid_value?: number;
  biddable_value?: number;
}

export interface BsdaBudgetCapping {
  metric?: 'SPEND';
  daily_cap?: number;
  lifetime_cap?: number;
}

export interface BsdaCreateAdGroupPayload {
  name: string;
  page_type: string;
  ad_inventories: BsdaAdInventory[];
  bidding_strategy: { value: number; biddable_value?: number };
  adgroup_start_date?: string;
  adgroup_end_date?: string;
  budget_capping?: BsdaBudgetCapping;
  frequency_capping?: BsdaFrequencyCapping;
}

export interface BsdaUpdateAdGroupPayload {
  name?: string;
  page_type?: string;
  ad_inventories?: BsdaAdInventory[];
  bidding_strategy?: { value: number; biddable_value?: number };
  adgroup_start_date?: string;
  adgroup_end_date?: string;
  budget_capping?: BsdaBudgetCapping;
  frequency_capping?: BsdaFrequencyCapping;
}

export interface BsdaAdGroupResponse {
  id: number;
  campaign_id: number;
  name: string;
  page_type: string;
  ad_inventories: BsdaAdInventory[];
  bidding_strategy: BsdaBiddingStrategy;
  budget_capping?: BsdaBudgetCapping;
  adgroup_start_date?: string;
  adgroup_end_date?: string;
  frequency_capping?: BsdaFrequencyCapping;
  status?: string;
}

export interface BsdaCreativeInventory {
  id: number;
}

export interface BsdaCreativeDetail {
  ad_name: string;
  elements: Record<string, unknown>;
}

export interface BsdaCreateCreativePayload {
  creative_template_id: number;
  ad_inventories: BsdaCreativeInventory[];
  creative_details: BsdaCreativeDetail[];
}

export interface BsdaUpdateCreativeStatusPayload {
  status?: string;
}

export interface BsdaCreativeResponse {
  creative_template_id: number;
  ad_inventories: BsdaCreativeInventory[];
  creative_details: (BsdaCreativeDetail & { id: number })[];
}

export interface BsdaTargetingIncluded {
  id?: string;
  value?: string;
}

export interface BsdaTargetingFilter {
  key: string;
  operator: 'ANY' | 'NONE_OF';
  values: string[];
}

export interface BsdaTargetingKeyword {
  text: string;
  matchType?: 'PHRASE';
  isNegative?: boolean;
}

export interface BsdaTargetingNetwork {
  value: string;
}

export interface BsdaTargetingItem {
  type: 'GEO' | 'AUDIENCE' | 'DEVICE' | 'CATEGORY' | 'CUSTOM' | 'KEYWORD' | 'NETWORK';
  mode: 'AUTO' | 'MANUAL';
  included?: BsdaTargetingIncluded[];
  excluded?: BsdaTargetingIncluded[];
  filters?: BsdaTargetingFilter[];
  keywords?: BsdaTargetingKeyword[];
  networks?: BsdaTargetingNetwork[];
}

export interface BsdaSetTargetingPayload {
  targetings: BsdaTargetingItem[];
}

export interface BsdaCampaignListRequest {
  attributes?: string[];
  metrics?: string[];
  date_ranges?: { start_date: string; end_date: string; type: 'CUSTOM' }[];
  filters?: { key: string; operator: string; values: string[] }[];
  order_by?: { key: string; order: 'DESC' | 'ASC' }[];
  limit?: number;
  offset?: number;
}

export interface BsdaAdGroupListRequest {
  attributes?: string[];
  metrics?: string[];
  date_ranges?: { start_date: string; end_date: string; type: 'CUSTOM' }[];
  filters?: { key: string; operator: string; values: string[] }[];
  order_by?: { key: string; order: 'DESC' | 'ASC' }[];
  limit?: number;
  offset?: number;
}