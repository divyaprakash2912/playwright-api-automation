export interface CampaignForecastResponse {
  campaign_id: number;
  campaign_name?: string;
  spend_forecast?: {
    estimated_spend: number;
    daily_budget_impact?: number;
    confidence_interval?: { lower_bound: number; upper_bound: number };
  };
  impression_forecast?: {
    estimated_impressions: number;
    daily_impressions?: number;
    confidence_interval?: { lower_bound: number; upper_bound: number };
  };
  roas_forecast?: number;
  request_id?: string;
}

export interface AdvertiserForecastPayload {
  advertiser_id: string;
  start_date?: string;
  end_date?: string;
  inventory_types?: string[];
  aggregation_level?: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  async_mode?: boolean;
  budget?: number;
  forecast_period?: string;
  targeting?: Record<string, any>;
}

export interface AdvertiserForecastResponse {
  advertiser_id: string;
  estimated_impressions?: number;
  estimated_clicks?: number;
  estimated_reach?: number;
  estimated_spend?: number;
  forecast_period?: string;
  calculated_at?: string;
  request_id?: string;
}

export interface InventoryDetail {
  inventory_id: string;
  inventory_type: 'PRODUCT_PAGE' | 'SEARCH_RESULTS' | 'CATEGORY_PAGE' | 'HOME_PAGE' | 'CUSTOM_PAGE';
  platform?: 'SPONSORED_DISPLAY' | 'SPONSORED_PRODUCT';
  current_impressions?: number;
  current_spend?: number;
}

export interface InventoryForecastPayload {
  inventory_details: InventoryDetail[];
  start_date: string;
  end_date: string;
  include_historical?: boolean;
  date_range?: { start_date: string; end_date: string };
  ad_format?: string;
  placement?: string;
  targeting?: Record<string, any>;
}

export interface InventoryForecastResponse {
  forecasts: Array<{
    inventory_id: string;
    inventory_type?: string;
    estimated_impressions: number;
    estimated_spend?: number;
    confidence_score: number;
    forecast_range?: { lower_bound: number; upper_bound: number };
    daily_breakdown?: Array<{ date: string; impressions: number; spend?: number }>;
  }>;
  request_id?: string;
  timestamp?: string;
}

export interface InitiateForecastPayload {
  inventory_id?: string;
  targeting?: {
    device_types?: string[];
    locations?: string[];
    audience_segments?: string[];
  };
  bid_amount?: number;
  budget_cap?: number;
  priority_level?: 'LOW' | 'MEDIUM' | 'HIGH';
  forecast_type?: string;
  async_mode?: boolean;
  parameters?: Record<string, any>;
  callback_url?: string;
}

export interface FetchForecastResponse {
  forecast_id: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  forecast_type?: string;
  result?: Record<string, any>;
  error?: string;
  initiated_at?: string;
  completed_at?: string;
  request_id?: string;
}
