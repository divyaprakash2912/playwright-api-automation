/**
 * BrandAdsFactory
 *
 * Builder functions for brand-ads-ui service payloads.
 * Payload shapes extracted from:
 *   src/factories/brand-ads-ui/brand-ads-factory.ts (source framework)
 *   src/services/brand-ads-ui/*.ts (endpoint contracts)
 *
 * Usage:
 *   const api = new BrandAdsApi(request);
 *   await api.createCampaign(buildBrandAdsCampaignPayload({ clientId: 123 }));
 */

import type {
  FetchQuery,
  BrandAdsCampaignPayload,
  AssignReviewerPayload,
  CreativeTemplatePayload,
  InventoryConfigPayload,
  RegisteredTagsQuery,
  DistinctTagsQuery,
  SaveCreativesPayload,
  SaveTargetingSettingsPayload,
  ProductCountPayload,
} from '@/models/BrandAds';
import { Config } from '@/config/config';

// ---------------------------------------------------------------------------
// Env defaults
// ---------------------------------------------------------------------------

const CLIENT_ID = process.env['DEFAULT_CLIENT_ID'] ?? Config.clientID;

// ---------------------------------------------------------------------------
// ID generators
// ---------------------------------------------------------------------------

function uid(prefix: string): string {
  const ts     = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const suffix = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `${prefix}_Auto_${ts}_${suffix}`;
}

/** Future epoch-ms timestamp, daysFromNow days ahead. */
function futureDateMs(daysFromNow: number): number {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// ---------------------------------------------------------------------------
// Query param builders
// ---------------------------------------------------------------------------

/** Generic fetch/list query — used by fetchCampaigns, fetchCreativeTemplates, etc. */
export function buildFetchQuery(overrides: Partial<FetchQuery> = {}): FetchQuery {
  return {
    clientId: CLIENT_ID,
    offset:   0,
    limit:    10,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Campaign payloads
// ---------------------------------------------------------------------------

export function buildBrandAdsCampaignPayload(
  overrides: Partial<BrandAdsCampaignPayload> = {},
): BrandAdsCampaignPayload {
  return {
    clientId:              CLIENT_ID,
    name:                  uid('CAM'),
    status:                'ACTIVE',
    startDate:             futureDateMs(1),
    endDate:               futureDateMs(31),
    budgetType:            'DAILY',
    budget:                100,
    currency:              'USD',
    campaignSubType:       'STANDARD',
    ...overrides,
  };
}

export function buildUpdateCampaignPayload(
  overrides: Partial<BrandAdsCampaignPayload> = {},
): Partial<BrandAdsCampaignPayload> {
  return {
    budget: 200,
    status: 'ACTIVE',
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Campaign Reviewer payloads
// ---------------------------------------------------------------------------

export function buildAssignReviewerPayload(
  overrides: Partial<AssignReviewerPayload> = {},
): AssignReviewerPayload {
  return {
    marketingCampaignId: '',
    reviewerId:          '',
    clientId:            CLIENT_ID,
    ...overrides,
  };
}

export function buildReviewerFetchQuery(
  overrides: Partial<FetchQuery> = {},
): FetchQuery {
  return buildFetchQuery(overrides);
}

// ---------------------------------------------------------------------------
// Creative Template payloads
// ---------------------------------------------------------------------------

export function buildCreativeTemplatePayload(
  overrides: Partial<CreativeTemplatePayload> = {},
): CreativeTemplatePayload {
  return {
    clientId:    CLIENT_ID,
    name:        uid('TPL'),
    displayName: uid('TPL'),
    status:      'ACTIVE',
    ...overrides,
  };
}

export function buildUpdateCreativeTemplatePayload(
  overrides: Partial<CreativeTemplatePayload> = {},
): Partial<CreativeTemplatePayload> {
  return {
    displayName: uid('TPL_upd'),
    status:      'ACTIVE',
    ...overrides,
  };
}

export function buildValidateCreativeTemplatePayload(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    clientId: CLIENT_ID,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Inventory Configuration payloads
// ---------------------------------------------------------------------------

export function buildInventoryConfigPayload(
  overrides: Partial<InventoryConfigPayload> = {},
): InventoryConfigPayload {
  return {
    clientId: CLIENT_ID,
    name:     uid('INV'),
    status:   'ACTIVE',
    ...overrides,
  };
}

export function buildUpdateInventoryConfigPayload(
  overrides: Partial<InventoryConfigPayload> = {},
): Partial<InventoryConfigPayload> {
  return {
    status: 'ACTIVE',
    ...overrides,
  };
}

export function buildSaveInventoryConfigPayload(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    clientId: CLIENT_ID,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Targeting payloads
// ---------------------------------------------------------------------------

export function buildRegisteredTagsQuery(
  overrides: Partial<RegisteredTagsQuery> = {},
): RegisteredTagsQuery {
  return {
    clientId:   CLIENT_ID,
    entityType: 'user',
    tagType:    'native',
    endpoint:   'registerTags',
    ...overrides,
  };
}

export function buildDistinctTagsQuery(
  overrides: Partial<DistinctTagsQuery> = {},
): DistinctTagsQuery {
  return {
    clientId: CLIENT_ID,
    tag:      '',
    endpoint: 'distinctTags',
    ...overrides,
  };
}

export function buildTargetingDeviceQuery(
  overrides: Partial<FetchQuery> = {},
): FetchQuery {
  return buildFetchQuery(overrides);
}

export function buildGeoLocationQuery(
  overrides: Partial<FetchQuery> = {},
): FetchQuery {
  return buildFetchQuery(overrides);
}

export function buildSaveCreativesPayload(
  overrides: Partial<SaveCreativesPayload> = {},
): SaveCreativesPayload {
  return {
    clientId:  CLIENT_ID,
    creatives: [],
    ...overrides,
  };
}

export function buildSaveTargetingSettingsPayload(
  overrides: Partial<SaveTargetingSettingsPayload> = {},
): SaveTargetingSettingsPayload {
  return {
    clientId: CLIENT_ID,
    ...overrides,
  };
}

export function buildProductCountPayload(
  overrides: Partial<ProductCountPayload> = {},
): ProductCountPayload {
  return {
    clientId: CLIENT_ID,
    filters:  [],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Auth header helper
// ---------------------------------------------------------------------------

export function brandAdsAuthHeaders(
  overrides: Record<string, string> = {},
): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'x-token':      process.env['BRAND_ADS_TOKEN']  ?? '',
    'x-ubid':       process.env['BRAND_ADS_UBID']   ?? process.env['X_UBID'] ?? process.env['UBID'] ?? '',
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Page Type payloads
// ---------------------------------------------------------------------------

export function buildPageTypePayload(overrides?: Record<string, unknown>): Record<string, unknown> {
  return {
    name: `Page Type ${uid('PAG')}`,
    description: 'Test page type',
    page_identifier: `page_${Date.now()}`,
    category: 'HOME_PAGE',
    ...overrides,
  };
}

export function buildPageTypeQuery(overrides?: Record<string, unknown>): Record<string, unknown> {
  return {
    clientId: CLIENT_ID,
    category: 'HOME_PAGE',
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Inventory Scheduling payloads
// ---------------------------------------------------------------------------

export function buildInventorySchedulePayload(overrides?: Record<string, unknown>): Record<string, unknown> {
  return {
    inventory_id: `inv_${Date.now()}`,
    start_date: new Date().toISOString(),
    end_date: new Date(Date.now() + 7 * 86400000).toISOString(),
    ...overrides,
  };
}

export function buildAvailableDatesQuery(overrides?: Record<string, unknown>): Record<string, unknown> {
  return {
    clientId: CLIENT_ID,
    limit: 10,
    offset: 0,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Settings payloads
// ---------------------------------------------------------------------------

export function buildSettingsPayload(overrides?: Record<string, unknown>): Record<string, unknown> {
  return {
    name: `Setting ${uid('SET')}`,
    value: 'test_value',
    category: 'display',
    clientId: CLIENT_ID,
    ...overrides,
  };
}

export function buildSettingsQuery(overrides?: Record<string, unknown>): Record<string, unknown> {
  return {
    clientId: CLIENT_ID,
    limit: 10,
    offset: 0,
    ...overrides,
  };
}

export function buildTargetingSettingsQuery(overrides?: Record<string, unknown>): Record<string, unknown> {
  return {
    clientId: CLIENT_ID,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Bug Tracker payloads
// ---------------------------------------------------------------------------

export function buildBugReportPayload(overrides?: Record<string, unknown>): Record<string, unknown> {
  return {
    clientId: CLIENT_ID,
    title: `Bug ${Date.now()}`,
    description: 'Test bug report',
    severity: 'LOW',
    ...overrides,
  };
}
