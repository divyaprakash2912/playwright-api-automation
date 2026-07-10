/**
 * API Endpoint URL Pattern Constants
 *
 * Static string templates use {param} placeholders.
 * Use buildUrl() to substitute placeholders at runtime.
 * Where the existing codebase uses function-based builders, equivalent
 * template strings are provided alongside for use with buildUrl().
 */

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

/**
 * Replace {param} placeholders in a URL template with concrete values.
 *
 * @example
 * buildUrl('/marketing/v2/advertiser/{advertiser_id}/campaigns/{campaign_id}', {
 *   advertiser_id: 123,
 *   campaign_id:   456,
 * });
 * // => '/marketing/v2/advertiser/123/campaigns/456'
 */
export function buildUrl(
  template: string,
  params: Record<string, string | number>,
): string {
  return Object.entries(params).reduce(
    (url, [key, value]) => url.replace(`{${key}}`, String(value)),
    template,
  );
}

// ---------------------------------------------------------------------------
// Marketing Endpoints (Sponsored Display Ads)
// ---------------------------------------------------------------------------

export const MARKETING_ENDPOINTS = {
  // --- V1 ---
  // Campaigns
  CREATE_V1_CAMPAIGN:
    '/marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns',
  GET_V1_CAMPAIGN:
    '/marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}',
  UPDATE_V1_CAMPAIGN:
    '/marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}',
  DELETE_V1_CAMPAIGN:
    '/marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/delete',
  LIST_V1_CAMPAIGNS:
    '/marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns',
  LIST_V1_CAMPAIGNS_REPORT:
    '/marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/report',
  PUBLISH_V1_CAMPAIGN:
    '/marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/publish',
  UNPUBLISH_V1_CAMPAIGN:
    '/marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/unpublish',

  // Creative (V1)
  CREATE_V1_CREATIVE:
    '/marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/ad_creative',
  GET_V1_CREATIVE:
    '/marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/ad_creative',
  UPDATE_V1_CREATIVE:
    '/marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/ad_creative',

  // Targeting (V1)
  GET_V1_TARGETING:
    '/marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/targeting',
  UPDATE_V1_TARGETING:
    '/marketing/v1/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/targeting',

  // --- V2 ---
  // Campaigns
  CREATE_CAMPAIGN:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns',
  GET_CAMPAIGN:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}',
  UPDATE_CAMPAIGN:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}',
  DELETE_CAMPAIGN:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/delete',
  PUBLISH_CAMPAIGN:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/publish',
  UNPUBLISH_CAMPAIGN:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/unpublish',
  LIST_CAMPAIGNS_REPORT:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/report',

  // AdGroups (V2)
  CREATE_ADGROUP:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups',
  GET_ADGROUP:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}',
  UPDATE_ADGROUP:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}',
  DELETE_ADGROUP:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}/delete',
  PUBLISH_ADGROUP:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}/publish',
  UNPUBLISH_ADGROUP:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}/unpublish',
  LIST_ADGROUPS:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups',
  LIST_ADGROUPS_REPORT:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/report',

  // Creative (V2)
  CREATE_CREATIVE:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/creative',
  GET_CREATIVE:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/creative',
  UPDATE_CREATIVE:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/creative',

  // Targeting (V2) — scoped per adgroup, not per campaign
  GET_TARGETING:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/targeting/adgroups/{adgroup_id}',
  SET_TARGETING:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/targeting/adgroups/{adgroup_id}',
  UPDATE_TARGETING:
    '/marketing/v2/advertiser/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/targeting/adgroups/{adgroup_id}',
} as const;

// ---------------------------------------------------------------------------
// BSDA (Brand Sponsored Display Ads) Endpoints — Mobile Automation
// Base URL: https://demo-ba.o-s.io/v2/bsda
// ---------------------------------------------------------------------------

export const BSDA_ENDPOINTS = {
  // Campaigns
  CREATE_CAMPAIGN:
    '/{advertiser_id}/sponsored_display/campaigns',
  GET_CAMPAIGN:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}',
  UPDATE_CAMPAIGN:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}',
  DELETE_CAMPAIGN:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/delete',
  PUBLISH_CAMPAIGN:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/publish',
  UNPUBLISH_CAMPAIGN:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/unpublish',
  LIST_CAMPAIGNS_REPORT:
    '/{advertiser_id}/sponsored_display/campaigns/report',

  // AdGroups
  CREATE_ADGROUP:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups',
  GET_ADGROUP:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}',
  UPDATE_ADGROUP:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}',
  DELETE_ADGROUP:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}/delete',
  PUBLISH_ADGROUP:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}/publish',
  UNPUBLISH_ADGROUP:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}/unpublish',
  LIST_ADGROUPS_REPORT:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/report',

  // Ad Creative
  CREATE_CREATIVE:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}/ad_creative',
  GET_CREATIVE:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}/ad_creative',
  UPDATE_CREATIVE_STATUS:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/adgroups/{adgroup_id}/ad_creative',

  // Targeting
  GET_TARGETING:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/targeting/adgroups/{adgroup_id}',
  SET_TARGETING:
    '/{advertiser_id}/sponsored_display/campaigns/{campaign_id}/targeting/adgroups/{adgroup_id}',
} as const;

// ---------------------------------------------------------------------------
// Audience Endpoints
// ---------------------------------------------------------------------------

export const AUDIENCE_ENDPOINTS = {
  CREATE_SEGMENT:    '/audience_segments/v1/retailer/',
  LIST_SEGMENTS:     '/audience_segments/v1/retailer',
  GET_SEGMENT:       '/audience_segments/v1/retailer/{segment_id}',
  DELETE_SEGMENT:    '/audience_segments/v1/retailer/{segment_id}',
  UPLOAD_SEGMENT:    '/audience_segments/v1/retailer/{segment_id}/data',
  ESTIMATE_REACH:    '/audience_segments/v1/estimate',

  // User Tagging
  REGISTER_TAG:      '/userTaggingService/registerTags',
  GET_REGISTERED_TAGS: '/userTaggingService/registerTags',
  POST_USER_TAGS:    '/userTaggingService/userTags',
  GET_USER_TAGS:     '/userTaggingService/userTags',
} as const;

// ---------------------------------------------------------------------------
// Billing Endpoints (Kuber Service)
// ---------------------------------------------------------------------------

export const BILLING_ENDPOINTS = {
  CREATE_WALLET:       '/kuberService/billing/wallet',
  LIST_WALLETS:        '/kuberService/balance/wallets',
  TRANSFER_WALLET:     '/kuberService/billing/wallet/transfer',
  WALLET_LOGS:         '/kuberService/billing/wallet/logs',
  BILLING_SETTINGS:    '/kuberService/billing/settings',
  BALANCE_QUERY:       '/kuberService/balance/wallets',

  CREATE_TRANSACTION:  '/billing/v2/advertiser/{advertiser_id}/transactions',
  GET_TRANSACTION:     '/billing/v2/advertiser/{advertiser_id}/transactions/{transaction_id}',
  LIST_TRANSACTIONS:   '/billing/v2/advertiser/{advertiser_id}/transactions',
} as const;

// ---------------------------------------------------------------------------
// Forecasting Endpoints
// ---------------------------------------------------------------------------

export const FORECASTING_ENDPOINTS = {
  // Sponsored Display
  INVENTORY_FORECAST:          '/forecast/v1/sponsored_display/inventory',
  INITIATE_FORECAST:           '/forecast/v1/sponsored_display/forecast',
  FETCH_FORECAST:              '/forecast/v1/sponsored_display/forecast/results',

  // Sponsored Product
  CAMPAIGN_FORECAST:           '/forecast/v1/sponsored_product/campaign',

  // Advertiser Level
  ADVERTISER_FORECAST:         '/forecast/v1/advertiser/forecast',
  ADVERTISER_FORECAST_POLLING: '/forecast/v1/advertiser/forecast/polling',
} as const;

// ---------------------------------------------------------------------------
// KAM Service Endpoints
// ---------------------------------------------------------------------------

export const KAM_ENDPOINTS = {
  FETCH_REPORT:       '/kamService/report/fetch',
  FETCH_REPORT_CLIENT: '/kamService/report/fetch/client',
  FETCH_REPORT_USER:  '/kamService/report/fetch/user',

  FETCH_SEGMENTS:     '/kamService/merchants/segments',
  CREATE_SEGMENT:     '/kamService/merchants/segments',
  UPDATE_SEGMENT:     '/kamService/merchants/segments',
  LIST_SEGMENTS:      '/kamService/merchants/segments',

  FETCH_CONFIG:       '/kamService/merchants/segments/configure',
  CREATE_CONFIG:      '/kamService/merchants/segments/configure',
  UPDATE_CONFIG:      '/kamService/merchants/segments/configure',
  ESTIMATE_CONFIG:    '/kamService/merchants/segments/estimate',
  REFRESH_CONFIG:     '/kamService/merchants/segments/refresh',
} as const;

// ---------------------------------------------------------------------------
// Engage Service Endpoints
// ---------------------------------------------------------------------------

export const ENGAGE_ENDPOINTS = {
  CREATE_CAMPAIGN:        '/engageService/campaign',
  FETCH_CAMPAIGNS:        '/engageService/campaign',
  UPDATE_CAMPAIGN:        '/engageService/campaign',
  UPDATE_STATUS:          '/engageService/campaign/status',
  ATTACH_AUDIENCE:        '/engageService/campaign/audience',
  FETCH_CAMPAIGN_AUDIENCE: '/engageService/audience/campaign',

  CREATE_AUDIENCE:        '/engageService/audience',
  FETCH_AUDIENCE:         '/engageService/audience',
  UPDATE_AUDIENCE:        '/engageService/audience',

  PING:                   '/engageService/ping',
} as const;

// ---------------------------------------------------------------------------
// Events Endpoints
// ---------------------------------------------------------------------------

export const EVENTS_ENDPOINTS = {
  REGISTER_CLICK:    '/aclick',
  REGISTER_IMPRESSION: '/events?event_name=funnel_impression',
  VIEW_PRODUCT:      '/events?event_name=viewproduct',
  ADD_TO_CART:       '/events?event_name=funnel_add2cart',
  PURCHASE:          '/events?event_name=funnel_salecomplete',
  VIDEO_ACTION:      '/events?event_name=funnel_video_action',
  VIDEO_PROGRESS:    '/events?event_name=funnel_video_progress',
} as const;

// ---------------------------------------------------------------------------
// TrackM Events Endpoints (Mobile Automation)
// ---------------------------------------------------------------------------

export const TRACKM_ENDPOINTS = {
  REGISTER_CLICK:          '/aclick',
  REGISTER_CLICK_REDIRECT: '/click',
  REGISTER_IMPRESSION:     '/events?event_name=funnel_impression',
  VIEW_PRODUCT:            '/events?event_name=viewproduct',
  ADD_TO_CART:             '/events?event_name=funnel_add2cart',
  PURCHASE:                '/events?event_name=funnel_salecomplete',
  VIDEO_ACTION:            '/events?event_name=funnel_video_action',
  VIDEO_PROGRESS:          '/events?event_name=funnel_video_progress',
  LEAD_EVENT:              '/lead',
  SITE_EVENT:              '/site',
  BATCH_EVENTS:            '/events/batch',
  CAPI_TRACK:              '/v1/track',
  APPSFLYER:               '/appsflyer',
  C2O_ORDERS:              '/c2o/orders',
  OPTOUT:                  '/optout',
  AUDIENCE_TSEGMENT:       '/audience/tsegment',
} as const;

// ---------------------------------------------------------------------------
// Catalog Endpoints
// ---------------------------------------------------------------------------

export const CATALOG_ENDPOINTS = {
  SYNC_PRODUCTS:           '/catalogSyncService/products',
  SYNC_PRODUCTS_MULTILANG: '/catalogSyncService/products/multiLanguage',
} as const;

// ---------------------------------------------------------------------------
// Asset Library Endpoints
// ---------------------------------------------------------------------------

export const ASSET_LIBRARY_ENDPOINTS = {
  UPLOAD_ASSET:         '/asset-library/assets',
  LIST_ASSETS:          '/asset-library/assets',
  GET_ASSET:            '/asset-library/assets/{assetId}',
  DELETE_ASSET:         '/asset-library/assets/{assetId}',
  UPDATE_ASSET_WEBHOOK: '/asset-library/assets/{assetId}/status-webhook',
} as const;

// ---------------------------------------------------------------------------
// Creative / Asset Library Endpoints
// ---------------------------------------------------------------------------

export const CREATIVE_ENDPOINTS = {
  UPLOAD_ASSET:        '/creativeUploadService/upload',
  LIST_ASSETS:         '/creativeUploadService/creatives',
  GET_ASSET:           '/creativeUploadService/creative',
  DELETE_ASSET:        '/creativeUploadService/creative',
  SEARCH_CREATIVE:     '/creativeUploadService/search',
  UPDATE_ASSET_WEBHOOK: '/creativeUploadService/webhook/{asset_id}',
} as const;

// ---------------------------------------------------------------------------
// Retailer Admin — Inventory Management Endpoints
// ---------------------------------------------------------------------------

export const RETAILER_ADMIN_ENDPOINTS = {
  // Page Types
  CREATE_PAGE_TYPE: '/marketing_admin/v1/retailer/inventory_management/page_types',
  FETCH_PAGE_TYPES: '/marketing_admin/v1/retailer/inventory_management/page_types',

  // Ad Formats
  CREATE_AD_FORMAT: '/marketing_admin/v1/retailer/inventory_management/ad_formats',
  FETCH_AD_FORMATS: '/marketing_admin/v1/retailer/inventory_management/ad_formats',
  GET_AD_FORMAT:    '/marketing_admin/v1/retailer/inventory_management/ad_formats/{ad_format_id}',
  UPDATE_AD_FORMAT: '/marketing_admin/v1/retailer/inventory_management/ad_formats/{ad_format_id}',

  // Ad Units
  CREATE_AD_UNIT:   '/marketing_admin/v1/retailer/inventory_management/ad_units',
  FETCH_AD_UNITS:   '/marketing_admin/v1/retailer/inventory_management/ad_units',
  UPDATE_AD_UNIT:   '/marketing_admin/v1/retailer/inventory_management/ad_units/{ad_unit_id}',
} as const;

// ---------------------------------------------------------------------------
// Onboarding Endpoints
// ---------------------------------------------------------------------------

export const ONBOARDING_ENDPOINTS = {
  GET_CONFIG:            '/onBoardingSvcV2/sellerConfig',
  POST_CONFIG:           '/onBoardingSvcV2/sellerConfig',
  UPDATE_CONFIG:         '/onBoardingSvcV2/sellerConfig',
  POST_ASSIGN_REPORT:   '/onBoardingSvcV2/assignPackageReport',
  GET_STATUS:            '/onBoardingSvcV2/status',
  POST_STATUS:           '/onBoardingSvcV2/status',
} as const;

// ---------------------------------------------------------------------------
// Audit Service Endpoints
// ---------------------------------------------------------------------------

export const AUDIT_ENDPOINTS = {
  GET_FILTERS: '/audit/filters',
  GET_LOGS:    '/audit/logs',
} as const;

// ---------------------------------------------------------------------------
// Brand Ads UI Service Endpoints
// ---------------------------------------------------------------------------

export const BRAND_ADS_ENDPOINTS = {
  // Campaign
  CREATE_CAMPAIGN:              '/brandAdsUIService/createCampaigns',
  FETCH_CAMPAIGNS:              '/brandAdsUIService/fetchCampaigns',

  // Reviewer
  FETCH_REVIEWER_CAMPAIGNS:    '/brandAdsUIService/adminV2/fetch',
  ASSIGN_CAMPAIGN_REVIEWER:    '/brandAdsUIService/adminV2/assignCampaignReviewer',

  // Creative Template
  CREATE_CREATIVE_TEMPLATE:    '/brandAdsUIService/creativeTemplates',
  FETCH_CREATIVE_TEMPLATES:    '/brandAdsUIService/creativeTemplates',

  // Inventory Config
  CREATE_INVENTORY_CONFIG:     '/brandAdsUIService/inventory-configuration',
  FETCH_INVENTORY_CONFIG:      '/brandAdsUIService/fetchInventoryConfiguration',
  SAVE_INVENTORY_CONFIG:       '/brandAdsUIService/Post_Inventory_Config_save',

  // Targeting
  FETCH_MARKETPLACE_WRAPPER:   '/brandAdsUIService/fetchMarketplaceWrapper',
  POST_MARKETPLACE_WRAPPER:    '/brandAdsUIService/fetchMarketplaceWrapper/postWrapperData',
  FETCH_TARGETING_DEVICE:      '/brandAdsUIService/fetchTargetingDevice',
  FETCH_GEO_LOCATION:          '/brandAdsUIService/fetchGeoLocation',
  FETCH_CREATIVES_INVENTORY:   '/brandAdsUIService/fetchCreativesForInventoryV2',
  FETCH_DIMENSIONS:            '/brandAdsUIService/dimensions',
  FETCH_IMP_ESTIMATIONS:       '/brandAdsUIService/fetchInventoryImpEstimations',
  SAVE_CREATIVE:               '/brandAdsUIService/creatives/saveV2',
  FETCH_AD_UNITS:              '/brandAdsUIService/osInventoryAdUnits',
  FETCH_PRODUCT_COUNT:         '/brandAdsUIService/fetchProductCountForMerchandise',

  // Page Types
  POST_PAGE_TYPE:              '/brandAdsUIService/post_page_type',
  FETCH_PAGE_TYPE_BY_CATEGORIES: '/brandAdsUIService/fetch_Page_type_by_categories',
  FETCH_PAGE_TYPE:             '/brandAdsUIService/fetch_page_type',

  // Inventory Scheduling
  POST_INVENTORY_CONFIG_SAVE:  '/brandAdsUIService/Post_Inventory_Config_save',
  FETCH_AVAILABLE_DATES:       '/brandAdsUIService/Fetch_Available_Dates',

  // Settings
  SAVE_FETCH_SETTINGS:         '/brandAdsUIService/Save_Fetch_Settings',
  FETCH_SETTINGS_BY_ID:        '/brandAdsUIService/Fetch_Settings_By_Id/{settingId}',
  FETCH_TARGETING_SETTINGS:    '/brandAdsUIService/Fetch_targeting_Settings_save',

  // Bug Tracker
  BUG_TRACKER:                 '/brandAdsUIService/bug-tracker',
  CAMPAIGN_ISSUES:             '/brandAdsUIService/campaign-issues',
} as const;

// ---------------------------------------------------------------------------
// Comments Service Endpoints
// ---------------------------------------------------------------------------

export const COMMENTS_ENDPOINTS = {
  CREATE_COMMENT:  '/commentsService/comments',
  LIST_COMMENTS:   '/commentsService/comments',
  GET_COMMENT:     '/commentsService/comments/{comment_id}',
  UPDATE_COMMENT:  '/commentsService/comments/{comment_id}',
  DELETE_COMMENT:  '/commentsService/comments/{comment_id}',
} as const;

// ---------------------------------------------------------------------------
// Ticket Management Endpoints
// ---------------------------------------------------------------------------

export const TICKET_MANAGEMENT_ENDPOINTS = {
  CREATE_TICKET:   '/ticketManagementService/tickets',
  LIST_TICKETS:    '/ticketManagementService/tickets',
  GET_TICKET:      '/ticketManagementService/tickets/{ticket_id}',
  UPDATE_TICKET:   '/ticketManagementService/tickets/{ticket_id}',
  DELETE_TICKET:   '/ticketManagementService/tickets/{ticket_id}',
} as const;

// ---------------------------------------------------------------------------
// Ad Server Endpoints
// ---------------------------------------------------------------------------

export const AD_SERVER_ENDPOINTS = {
  SDA: '/sda',
  C2O: '/sda/pla/c2o',
} as const;

// ---------------------------------------------------------------------------
// Reports V2 Endpoints
// ---------------------------------------------------------------------------

export const REPORT_ENDPOINTS = {
  SYNC:        '/reports/v2/advertiser/{advertiser_id}',
  ASYNC:       '/reports/v2/advertiser/{advertiser_id}/async',
  JOB_STATUS:  '/reports/v2/advertiser/{advertiser_id}/job/{job_id}',
  JOB_DOWNLOAD: '/reports/v2/advertiser/{advertiser_id}/job/{job_id}/download',
  HELP:        '/reports/v2/advertiser/{advertiser_id}/help',
} as const;
