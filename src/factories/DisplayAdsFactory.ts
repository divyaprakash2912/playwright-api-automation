import type {
  BsdaCreateCampaignPayload,
  BsdaUpdateCampaignPayload,
  BsdaBudgetSetting,
  BsdaCreateAdGroupPayload,
  BsdaUpdateAdGroupPayload,
  BsdaAdInventory,
  BsdaCreateCreativePayload,
  BsdaCreativeDetail,
  BsdaCreativeInventory,
  BsdaSetTargetingPayload,
  BsdaTargetingItem,
  BsdaCampaignListRequest,
  BsdaAdGroupListRequest,
  BsdaFrequencyCapping,
  BsdaBudgetCapping,
} from '@/models/DisplayAd';

const DEFAULT_ADVERTISER_ID = process.env['BSDA_ADVERTISER_ID'] ?? process.env['DEFAULT_ADVERTISER_ID'] ?? '10065130';
const DEFAULT_RETAILER_ID = process.env['BSDA_RETAILER_ID'] ?? process.env['DEFAULT_RETAILER_ID'] ?? '1';

export { DEFAULT_ADVERTISER_ID, DEFAULT_RETAILER_ID };

function isoDate(daysFromNow = 1): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString();
}

function campaignName(): string {
  return `BSDA_Camp_${Date.now()}`;
}

function adGroupName(): string {
  return `BSDA_AdGroup_${Date.now()}`;
}

export function buildDefaultBudgetSetting(overrides?: Partial<BsdaBudgetSetting>): BsdaBudgetSetting {
  return { budget_type: 'AVERAGE_DAILY_BUDGET', daily_budget: 10, max_limit: -1, budget_pacing: 'ACCELERATED', ...overrides };
}

export function buildDefaultFrequencyCapping(enabled = false): BsdaFrequencyCapping {
  return { is_enabled: enabled };
}

export function buildCreateCampaignPayload(overrides?: Partial<BsdaCreateCampaignPayload>): BsdaCreateCampaignPayload {
  return {
    name: campaignName(),
    campaign_type: 'AUCTION',
    bidding_strategy: { type: 'CPC' },
    budget_setting: buildDefaultBudgetSetting(),
    campaign_start_date: isoDate(1),
    frequency_capping: buildDefaultFrequencyCapping(),
    wallet_id: 'test_wallet',
    ...overrides,
  };
}

export function buildUpdateCampaignPayload(overrides?: Partial<BsdaUpdateCampaignPayload>): BsdaUpdateCampaignPayload {
  return {
    name: `${campaignName()}_updated`,
    budget_setting: { max_limit: -1, budget_pacing: 'ACCELERATED' },
    ...overrides,
  };
}

export function buildAdInventory(id = 55036, overrides?: Partial<BsdaAdInventory>): BsdaAdInventory {
  return { id, bid_value: 200, ...overrides };
}

export function buildDefaultBudgetCapping(): BsdaBudgetCapping {
  return { metric: 'SPEND', daily_cap: -1, lifetime_cap: -1 };
}

export function buildCreateAdGroupPayload(overrides?: Partial<BsdaCreateAdGroupPayload>): BsdaCreateAdGroupPayload {
  return {
    name: adGroupName(),
    page_type: 'home_page',
    ad_inventories: [buildAdInventory()],
    bidding_strategy: { value: 200 },
    budget_capping: buildDefaultBudgetCapping(),
    frequency_capping: buildDefaultFrequencyCapping(),
    ...overrides,
  };
}

export function buildUpdateAdGroupPayload(overrides?: Partial<BsdaUpdateAdGroupPayload>): BsdaUpdateAdGroupPayload {
  return { name: `${adGroupName()}_updated`, ...overrides };
}

export function buildCreativeDetail(overrides?: Partial<BsdaCreativeDetail>): BsdaCreativeDetail {
  return { ad_name: 'My Display Ad', elements: { offer: '50% off' }, ...overrides };
}

export function buildCreativeInventory(id = 55036): BsdaCreativeInventory {
  return { id };
}

export function buildCreateCreativePayload(overrides?: Partial<BsdaCreateCreativePayload>): BsdaCreateCreativePayload {
  return {
    creative_template_id: 6177,
    ad_inventories: [buildCreativeInventory()],
    creative_details: [buildCreativeDetail()],
    ...overrides,
  };
}

export function buildAutoTargeting(type: BsdaTargetingItem['type']): BsdaTargetingItem {
  return { type, mode: 'AUTO' };
}

export function buildGeoManualTargeting(included?: string[], excluded?: string[]): BsdaTargetingItem {
  return {
    type: 'GEO',
    mode: 'MANUAL',
    included: (included ?? ['maharashtra,india']).map((v) => ({ value: v })),
    excluded: (excluded ?? []).map((v) => ({ value: v })),
  };
}

export function buildDeviceManualTargeting(devices?: string[]): BsdaTargetingItem {
  return {
    type: 'DEVICE',
    mode: 'MANUAL',
    included: (devices ?? ['ANDROID']).map((v) => ({ value: v })),
  };
}

export function buildSetTargetingPayload(targetings: BsdaTargetingItem[]): BsdaSetTargetingPayload {
  return { targetings };
}

export function buildCampaignListRequest(overrides?: Partial<BsdaCampaignListRequest>): BsdaCampaignListRequest {
  return { limit: 10, offset: 0, ...overrides };
}

export function buildAdGroupListRequest(overrides?: Partial<BsdaAdGroupListRequest>): BsdaAdGroupListRequest {
  return { limit: 10, offset: 0, ...overrides };
}