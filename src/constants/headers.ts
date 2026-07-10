/**
 * HTTP Headers Constants and Factory Functions
 *
 * All services resolve tokens from X_TOKEN (for x-token) or X_UA_TOKEN (for x-ua-token).
 * The `token` argument can override per-call. Set X_TOKEN=<value> and X_UA_TOKEN=<value>
 * in your .env — no per-service token vars needed.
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

const X_TOKEN = process.env['X_TOKEN'] ?? '';
const X_UA_TOKEN = process.env['X_UA_TOKEN'] ?? '';

export function createAuthHeaders(token: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'Authorization': `Bearer ${token}` };
}

export function createMarketingHeaders(token?: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'x-token': token ?? X_TOKEN };
}

export function createAudienceHeaders(token?: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'x-token': token ?? X_TOKEN };
}

export function createBillingHeaders(token?: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'x-token': token ?? X_TOKEN };
}

export function createForecastingHeaders(token?: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'x-token': token ?? X_TOKEN };
}

export function createKamHeaders(token?: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'x-token': token ?? X_TOKEN };
}

export function createEventsHeaders(token?: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'x-token': token ?? X_TOKEN };
}

export function createRetailerAdminHeaders(token?: string, retailerId?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? X_TOKEN,
    'x-retailer-id': retailerId ?? process.env['DEFAULT_RETAILER_ID'] ?? '1',
  };
}

export function createEngageHeaders(token?: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'x-token': token ?? X_TOKEN };
}

export function createBrandAdsHeaders(token?: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'x-token': token ?? X_TOKEN };
}

export function createOnboardingHeaders(token?: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'x-token': token ?? X_TOKEN };
}

export function createAuditHeaders(token?: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'x-token': token ?? X_TOKEN };
}

export function createCommentsHeaders(token?: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'x-token': token ?? X_TOKEN };
}

export function createAdServerHeaders(token?: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'x-token': token ?? X_TOKEN };
}

export function createCatalogHeaders(token?: string, retailerId?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? X_TOKEN,
    'x-retailer-id': retailerId ?? process.env['DEFAULT_RETAILER_ID'] ?? '1',
  };
}

export function createReportHeaders(token?: string, retailerId?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? X_TOKEN,
    'x-retailer-id': retailerId ?? process.env['DEFAULT_RETAILER_ID'] ?? '1',
  };
}

export function createBsdaHeaders(token?: string, retailerId?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? X_TOKEN,
    'x-retailer-id': retailerId ?? process.env['BSDA_RETAILER_ID'] ?? process.env['DEFAULT_RETAILER_ID'] ?? '1',
  };
}

export function createUATokenHeader(uaToken?: string): Record<string, string> {
  return { ...COMMON_HEADERS, 'x-ua-token': uaToken ?? X_UA_TOKEN };
}
