/**
 * HTTP Headers Constants and Factory Functions
 */

export const CONTENT_TYPE = {
  JSON: 'application/json',
  FORM_DATA: 'application/x-www-form-urlencoded',
  MULTIPART: 'multipart/form-data',
} as const;

export const COMMON_HEADERS: Record<string, string> = {
  'Content-Type': CONTENT_TYPE.JSON,
  'Accept': 'application/json',
};

/**
 * Generic auth header using Bearer token (non-domain specific).
 */
export function createAuthHeaders(token: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'Authorization': `Bearer ${token}`,
  };
}

/**
 * Marketing API headers using MARKETING_TOKEN or MARKETING_API_TOKEN env var.
 */
export function createMarketingHeaders(token?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['MARKETING_TOKEN'] ?? process.env['MARKETING_API_TOKEN'] ?? '',
  };
}

/**
 * Audience API headers using AUDIENCE_API_TOKEN env var.
 */
export function createAudienceHeaders(token?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['AUDIENCE_API_TOKEN'] ?? process.env['BEARER_TOKEN'] ?? '',
  };
}

/**
 * Billing / Kuber service headers using BEARER_TOKEN env var.
 */
export function createBillingHeaders(token?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['BEARER_TOKEN'] ?? '',
  };
}

/**
 * Forecasting API headers using FORECASTING_API_TOKEN env var.
 */
export function createForecastingHeaders(token?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['FORECASTING_API_TOKEN'] ?? process.env['API_TOKEN'] ?? '',
  };
}

/**
 * KAM service headers using KAM_API_TOKEN env var.
 */
export function createKamHeaders(token?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['KAM_API_TOKEN'] ?? process.env['X_TOKEN'] ?? '',
  };
}

/**
 * Events API headers using EVENTS_API_TOKEN env var.
 */
export function createEventsHeaders(token?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['EVENTS_API_TOKEN'] ?? process.env['API_TOKEN'] ?? '',
  };
}

/**
 * Retailer Admin headers using RETAILER_ADMIN_TOKEN env var.
 */
export function createRetailerAdminHeaders(token?: string, retailerId?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['RETAILER_ADMIN_TOKEN'] ?? process.env['MARKETING_TOKEN'] ?? process.env['BEARER_TOKEN'] ?? '',
    'x-retailer-id': retailerId ?? process.env['DEFAULT_RETAILER_ID'] ?? '1',
  };
}

/**
 * Engage service headers using ENGAGE_TOKEN env var.
 */
export function createEngageHeaders(token?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['ENGAGE_TOKEN'] ?? '',
  };
}

/**
 * Brand Ads UI service headers using BRAND_ADS_TOKEN env var.
 */
export function createBrandAdsHeaders(token?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['BRAND_ADS_TOKEN'] ?? '',
  };
}

/**
 * Onboarding service headers using ONBOARDING_TOKEN env var.
 */
export function createOnboardingHeaders(token?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['ONBOARDING_TOKEN'] ?? '',
  };
}

/**
 * Audit service headers using AUDIT_TOKEN env var.
 */
export function createAuditHeaders(token?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['AUDIT_TOKEN'] ?? '',
  };
}

/**
 * Comments service headers using COMMENTS_TOKEN env var.
 */
export function createCommentsHeaders(token?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['COMMENTS_TOKEN'] ?? '',
  };
}

/**
 * Ad Server headers using AD_SERVER_TOKEN env var.
 */
export function createAdServerHeaders(token?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['AD_SERVER_TOKEN'] ?? '',
  };
}

/**
 * Reports V2 API headers using REPORT_TOKEN env var.
 */
/**
 * Catalog sync headers using BEARER_TOKEN or MARKETING_TOKEN env var.
 */
export function createCatalogHeaders(token?: string, retailerId?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['MARKETING_TOKEN'] ?? process.env['BEARER_TOKEN'] ?? '',
    'x-retailer-id': retailerId ?? process.env['DEFAULT_RETAILER_ID'] ?? '1',
  };
}

export function createReportHeaders(token?: string, retailerId?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['REPORT_TOKEN'] ?? process.env['BEARER_TOKEN'] ?? '',
    'x-retailer-id': retailerId ?? process.env['DEFAULT_RETAILER_ID'] ?? '1',
  };
}
