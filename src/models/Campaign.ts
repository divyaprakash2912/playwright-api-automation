export interface BudgetSetting {
  budget_type: string;
  daily_budget: number;
  max_limit?: number;
  budget_pacing?: string;
  daily_budget_multiplier?: number;
}

export interface BiddingStrategy {
  type: 'CPC' | 'CPM';
  value?: number;
}

export interface CreateCampaignPayload {
  name: string;
  campaign_type: 'AUCTION';
  bidding_strategy: BiddingStrategy;
  budget_setting: BudgetSetting;
  campaign_start_date: string;
  wallet_id: string;
  campaign_end_date?: string;
  status?: string;
}

export interface UpdateCampaignPayload {
  name?: string;
  bidding_strategy?: BiddingStrategy;
  budget_setting?: BudgetSetting;
  campaign_start_date?: string;
  campaign_end_date?: string;
  status?: string;
}

export interface CampaignResponse {
  id: string;
  name: string;
  campaign_type: 'AUCTION';
  bidding_strategy: BiddingStrategy;
  budget_setting: BudgetSetting;
  campaign_start_date: string;
  campaign_end_date?: string;
  wallet_id: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface AdGroupPayload {
  name: string;
  targeting?: TargetingPayload;
  status?: string;
  bid?: number;
}

export interface UpdateAdGroupPayload {
  name?: string;
  targeting?: TargetingPayload;
  status?: string;
  bid?: number;
}

export interface AdGroupResponse {
  id: string;
  name: string;
  campaign_id: string;
  targeting?: TargetingPayload;
  status: string;
  bid?: number;
  created_at: string;
  updated_at: string;
}

export interface CreativePayload {
  name: string;
  ad_group_id: string;
  asset_id: string;
  headline?: string;
  description?: string;
  click_url?: string;
}

export interface CreativeResponse {
  id: string;
  name: string;
  ad_group_id: string;
  asset_id: string;
  headline?: string;
  description?: string;
  click_url?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface TargetingPayload {
  keywords?: string[];
  product_ids?: string[];
  categories?: string[];
  audience_segment_ids?: string[];
  geo?: string[];
}
