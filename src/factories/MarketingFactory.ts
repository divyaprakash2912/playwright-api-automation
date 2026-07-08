/**
 * MarketingFactory
 *
 * Builder functions for Marketing API (Sponsored Display Ads) payloads.
 * Default values mirror the source framework's campaign.factory.ts and
 * adgroup.factory.ts so tests can generate valid request bodies with a
 * single call and selectively override only what they need.
 */

import { Config } from '@/config/config';
import * as DateUtil from '@/helpers/DateUtil';
import type {
  CreateCampaignPayload,
  UpdateCampaignPayload,
  AdGroupPayload,
  UpdateAdGroupPayload,
  CreativePayload,
} from '@/models/Campaign';

// ---------------------------------------------------------------------------
// Env defaults
// ---------------------------------------------------------------------------

const MARKETING_TOKEN  = process.env['MARKETING_TOKEN']        ?? process.env['BEARER_TOKEN']          ?? '';
const RETAILER_ID      = process.env['DEFAULT_RETAILER_ID']    ?? Config.retailerID;
const WALLET_ID        = process.env['DEFAULT_WALLET_ID']      ?? Config.walletID;
const INVENTORY_ID     = parseInt(process.env['DEFAULT_INVENTORY_ID']            ?? '55036', 10);
const CREATIVE_TPL_ID  = parseInt(process.env['DEFAULT_CREATIVE_TEMPLATE_ID']   ?? '6177',  10);

// ---------------------------------------------------------------------------
// Internal ID generators
// ---------------------------------------------------------------------------

function campaignUid(): string {
  const ts     = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const suffix = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `TC_Auto_${ts}_${suffix}`;
}

function adgroupUid(): string {
  const ts     = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const suffix = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `AG_Auto_${ts}_${suffix}`;
}

function creativeUid(): string {
  const ts     = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const suffix = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `CR_Auto_${ts}_${suffix}`;
}

/**
 * Future ISO-8601 datetime string (YYYY-MM-DDTHH:mm:ssZ) offset by daysFromNow.
 * Matches futureDateISO() from the source campaign.factory.ts.
 */
function futureDateISO(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(15, 30, 0, 0);
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

// ---------------------------------------------------------------------------
// Campaign builders
// ---------------------------------------------------------------------------

export function buildCampaignPayload(
  overrides: Partial<CreateCampaignPayload> = {},
): CreateCampaignPayload {
  return {
    name:             campaignUid(),
    campaign_type:    'AUCTION',
    bidding_strategy: { type: 'CPC' },
    budget_setting: {
      budget_type:              'AVERAGE_DAILY_BUDGET',
      daily_budget:             100,
      max_limit:                -1,
      budget_pacing:            'ACCELERATED',
      daily_budget_multiplier:  1,
    },
    campaign_start_date: futureDateISO(1),
    wallet_id:           WALLET_ID,
    ...overrides,
  };
}

export function buildUpdateCampaignPayload(
  overrides: Partial<UpdateCampaignPayload> = {},
): UpdateCampaignPayload {
  return {
    budget_setting: { daily_budget: 200 } as UpdateCampaignPayload['budget_setting'],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// AdGroup builders
// ---------------------------------------------------------------------------

/**
 * Extended payload type that includes the ad_inventories and bidding fields
 * required by the real Sponsored Display Ads API (not the generic model stub).
 */
export interface SdaAdGroupPayload extends AdGroupPayload {
  page_type:        string;
  ad_inventories:   Array<{ id: number; bid_value?: number }>;
  bidding_strategy: { value: number };
  adgroup_start_date?: string;
  adgroup_end_date?:   string;
}

export function buildAdGroupPayload(
  overrides: Partial<SdaAdGroupPayload> = {},
): SdaAdGroupPayload {
  return {
    name:             adgroupUid(),
    page_type:        'home_page',
    ad_inventories:   [{ id: INVENTORY_ID, bid_value: 20 }],
    bidding_strategy: { value: 20 },
    ...overrides,
  };
}

export function buildUpdateAdGroupPayload(
  overrides: Partial<UpdateAdGroupPayload> = {},
): UpdateAdGroupPayload {
  return {
    name: `${adgroupUid()}_updated`,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Creative builders
// ---------------------------------------------------------------------------

/**
 * Extended creative payload matching the SDA API contract.
 */
export interface SdaCreativePayload extends Omit<CreativePayload, 'asset_id'> {
  creative_template_id: number;
  ad_inventories:       Array<{ id: number }>;
  creative_details:     Array<{
    ad_name:   string;
    status?:   'DRAFT' | 'UNDER_REVIEW' | 'APPROVED';
    elements:  Record<string, string>;
  }>;
  asset_id?: string;
}

export function buildCreativePayload(
  overrides: Partial<SdaCreativePayload> = {},
): SdaCreativePayload {
  return {
    name:                 creativeUid(),
    ad_group_id:          '',   // caller must supply or override
    creative_template_id: CREATIVE_TPL_ID,
    ad_inventories:       [{ id: INVENTORY_ID }],
    creative_details:     [{
      ad_name:  creativeUid(),
      elements: { offer: 'Test Offer Auto' },
    }],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Marketing V1 payload builders
// ---------------------------------------------------------------------------

export interface CreateCampaignV1Payload {
  name:                string;
  campaign_type:       'AUCTION';
  page_type:           string;
  campaign_start_date: string;
  campaign_end_date:   string;
  userId:              string;
  ad_inventories:      Array<{ id: number; bid_value: number }>;
  bidding_strategy:    { type: 'CPC' | 'CPM'; value: number };
  budget_setting:      {
    daily_budget?:             number;
    max_limit?:                number;
    currency:                  string;
    budget_type:               string;
    budget_pacing:             string;
    daily_budget_multiplier?:  number;
  };
  frequency_capping:   { is_enabled: boolean; rules?: any[] };
}

export function buildV1CampaignPayload(
  overrides: Partial<CreateCampaignV1Payload> = {},
): CreateCampaignV1Payload {
  const userId = process.env['MARKETING_V1_USER_ID'] ?? process.env['DEFAULT_USER_ID'] ?? '6030';
  return {
    name:                campaignUid(),
    campaign_type:       'AUCTION',
    page_type:           'home_page',
    campaign_start_date: futureDateISO(1),
    campaign_end_date:   futureDateISO(30),
    userId,
    ad_inventories:      [{ id: INVENTORY_ID, bid_value: 20 }],
    bidding_strategy:    { type: 'CPC', value: 30 },
    budget_setting:      {
      budget_type:   'AVERAGE_DAILY_BUDGET',
      daily_budget:  500,
      max_limit:     5000,
      currency:      'INR',
      budget_pacing: 'ACCELERATED',
    },
    frequency_capping:   { is_enabled: false },
    ...overrides,
  };
}

export function buildV1UpdateCampaignPayload(
  overrides: Partial<CreateCampaignV1Payload> = {},
): Partial<CreateCampaignV1Payload> {
  const userId = process.env['MARKETING_V1_USER_ID'] ?? process.env['DEFAULT_USER_ID'] ?? '6030';
  return {
    userId,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Auth headers
// ---------------------------------------------------------------------------

export function marketingAuthHeaders(
  overrides: Record<string, string> = {},
): Record<string, string> {
  return {
    'x-token':       MARKETING_TOKEN,
    'x-retailer-id': RETAILER_ID,
    'Content-Type':  'application/json',
    'Accept':        'application/json',
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Re-exports for convenience
// ---------------------------------------------------------------------------

export { DateUtil };
