export interface AdFormatPreview {
  name: string;
  description?: string;
  url: string;
}

export interface AdFormatComponent {
  name: string;
  identifier: string;
  type: 'IMAGE' | 'VIDEO' | 'TEXT' | 'STATIC' | 'URL' | 'CTA';
  validations?: {
    file_formats?: string[];
    max_file_size?: number;
    max_width?: number;
    max_height?: number;
    max_chars?: number;
  };
}

export interface AdFormatPayload {
  name: string;
  identifier: string;
  type: 'IMAGE_AD' | 'VIDEO_AD' | 'PRODUCT_DISPLAY_AD' | 'CAROUSEL_AD' | 'IN_STORE_AD' | 'CTV_AD' | 'CUSTOM_AD';
  description?: string;
  dimensions: { width: number; height: number };
  previews: AdFormatPreview[];
  components?: AdFormatComponent[];
  sdk_enabled?: boolean;
  sdk_version?: 'V1' | 'V2';
  tags?: string[];
}

export interface AdFormatResponse {
  status: number;
  body: {
    ad_format_id?: number;
    id?: number;
    name?: string;
    identifier?: string;
    type?: string;
    description?: string;
    dimensions?: { width: number; height: number };
    previews?: AdFormatPreview[];
    components?: AdFormatComponent[];
    sdk_enabled?: boolean;
    sdk_version?: string;
    success?: boolean;
    request_id?: string;
  };
}

export interface PricingConfiguration {
  bidding_strategies: string[];
  min_auction_cpc?: number;
  min_auction_cpm?: number;
  cpm_value?: number;
  cpd_value?: number;
}

export interface Estimations {
  expected_daily_impressions: number;
  auto_update_impressions: boolean;
}

export interface Configurations {
  is_active: boolean;
}

export interface AdFormatRef {
  id: number;
  identifier: string;
  is_active: boolean;
}

export interface TargetingConfigurations {
  keyword_targeting_enabled?: boolean;
  custom_targeting_enabled?: boolean;
  merchandise_targeting_enabled?: boolean;
  audience_targeting_enabled?: boolean;
  geo_targeting_enabled?: boolean;
  device_targeting_enabled?: boolean;
  network_targeting_enabled?: boolean;
  allowed_merchandise?: string[];
}

export interface AdUnitPayload {
  name: string;
  identifier: string;
  page_type: string;
  type: 'AUCTION_ONLY' | 'BLOCK_BUY_ONLY';
  page_fold: 'FIRST_FOLD' | 'SECOND_FOLD' | 'THIRD_PLUS_FOLD';
  description?: string;
  pricing_configuration: PricingConfiguration;
  estimations: Estimations;
  configurations: Configurations;
  ad_formats: AdFormatRef[];
  targeting_configurations?: TargetingConfigurations;
  is_published?: boolean;
  tags?: string[];
}

export interface AdUnitResponse {
  body: {
    id?: number;
    success?: boolean;
    name?: string;
    identifier?: string;
    type?: string;
    page_fold?: string;
    is_published?: boolean;
    pricing_configuration?: PricingConfiguration;
    ad_formats?: AdFormatRef[];
    ad_units?: any[];
    tags?: string[];
    targeting_configurations?: TargetingConfigurations;
  };
}

export interface PageTypePayload {
  name: string;
  identifier: string;
  description?: string;
  targeting_configurations?: TargetingConfigurations;
  tags?: string[];
}

export interface PageTypeResponse {
  body: {
    success?: boolean;
    id?: number;
    name?: string;
    identifier?: string;
    description?: string;
    targeting_configurations?: TargetingConfigurations;
    tags?: string[];
    page_types?: any[];
  };
}
