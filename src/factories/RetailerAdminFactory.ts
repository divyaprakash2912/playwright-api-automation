import type {
  AdFormatPayload, AdUnitPayload, PageTypePayload,
  PricingConfiguration, Estimations, Configurations, AdFormatRef,
} from '@/models/RetailerAdmin';

let uidCounter = 1;

export function inventoryUid(prefix = 'AUTO'): string {
  const ts = Date.now().toString(36).toUpperCase();
  const counter = (uidCounter++).toString(36).toUpperCase();
  return `${prefix}_${ts}_${counter}`;
}

export function buildCreateAdFormatPayload(
  overrides?: Partial<AdFormatPayload>,
): AdFormatPayload {
  const uid = inventoryUid('ADF');
  return {
    name: `Ad Format ${uid}`,
    identifier: `ad_format_${uid.toLowerCase()}`,
    type: 'IMAGE_AD',
    description: 'Automation test ad format',
    dimensions: { width: 728, height: 90 },
    previews: [
      { name: 'Desktop', description: 'Desktop preview', url: 'https://example.com/desktop.png' },
      { name: 'Mobile', url: 'https://example.com/mobile.png' },
    ],
    ...overrides,
  };
}

export function buildUpdateAdFormatPayload(
  overrides?: Partial<AdFormatPayload>,
): Partial<AdFormatPayload> {
  const uid = inventoryUid('UADF');
  return {
    name: `Updated Ad Format ${uid}`,
    identifier: `updated_ad_format_${uid.toLowerCase()}`,
    description: 'Updated by automation',
    ...overrides,
  };
}

export function buildCreateAdUnitPayload(
  overrides?: Partial<AdUnitPayload>,
): AdUnitPayload {
  const uid = inventoryUid('ADU');
  const defaultPricing: PricingConfiguration = {
    bidding_strategies: ['CPC', 'CPM'],
    min_auction_cpc: 5,
    min_auction_cpm: 10,
  };
  const defaultEstimations: Estimations = {
    expected_daily_impressions: 10000,
    auto_update_impressions: true,
  };
  const defaultConfigurations: Configurations = {
    is_active: true,
  };
  const defaultAdFormats: AdFormatRef[] = [
    { id: 1, identifier: 'af_1', is_active: true },
  ];
  return {
    name: `Ad Unit ${uid}`,
    identifier: `ad_unit_${uid.toLowerCase()}`,
    page_type: 'home_page',
    type: 'AUCTION_ONLY',
    page_fold: 'FIRST_FOLD',
    description: 'Automation test ad unit',
    pricing_configuration: defaultPricing,
    estimations: defaultEstimations,
    configurations: defaultConfigurations,
    ad_formats: defaultAdFormats,
    targeting_configurations: {
      keyword_targeting_enabled: true,
      custom_targeting_enabled: true,
    },
    is_published: true,
    tags: ['automation', 'test'],
    ...overrides,
  };
}

export function buildUpdateAdUnitPayload(
  overrides?: Partial<AdUnitPayload>,
): Partial<AdUnitPayload> {
  const uid = inventoryUid('UADU');
  return {
    name: `Updated Ad Unit ${uid}`,
    identifier: `updated_ad_unit_${uid.toLowerCase()}`,
    description: 'Updated by automation',
    ...overrides,
  };
}

export function buildCreatePageTypePayload(
  overrides?: Partial<PageTypePayload>,
): PageTypePayload {
  const uid = inventoryUid('PAG');
  return {
    name: `Page Type ${uid}`,
    identifier: `page_type_${uid.toLowerCase()}`,
    description: 'Automation test page type',
    targeting_configurations: {
      keyword_targeting_enabled: true,
      custom_targeting_enabled: true,
    },
    tags: ['automation', 'test'],
    ...overrides,
  };
}
