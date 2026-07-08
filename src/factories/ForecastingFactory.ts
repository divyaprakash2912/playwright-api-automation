import { createForecastingHeaders } from '@/constants/headers';
import type {
  AdvertiserForecastPayload,
  InventoryForecastPayload,
  InitiateForecastPayload,
  InventoryDetail,
} from '@/models/Forecasting';

export function forecastingAuthHeaders(token?: string): Record<string, string> {
  return createForecastingHeaders(token);
}

export interface CampaignForecastQuery {
  include_spend?: boolean;
  include_impression?: boolean;
}

export function buildCampaignForecastQuery(
  overrides: Partial<CampaignForecastQuery> = {},
): CampaignForecastQuery {
  return { include_spend: true, include_impression: true, ...overrides };
}

export function buildAdvertiserForecastPayload(
  overrides: Partial<AdvertiserForecastPayload> = {},
): AdvertiserForecastPayload {
  const today = new Date();
  const nextQuarter = new Date(today);
  nextQuarter.setMonth(nextQuarter.getMonth() + 3);

  return {
    advertiser_id: process.env['DEFAULT_ADVERTISER_ID'] ?? '0',
    start_date: today.toISOString().split('T')[0],
    end_date: nextQuarter.toISOString().split('T')[0],
    inventory_types: ['PRODUCT_PAGE', 'SEARCH_RESULTS'],
    aggregation_level: 'DAILY',
    async_mode: false,
    ...overrides,
  };
}

export function buildInventoryForecastPayload(
  overrides: Partial<InventoryForecastPayload> = {},
): InventoryForecastPayload {
  const today = new Date();
  const nextMonth = new Date(today);
  nextMonth.setMonth(nextMonth.getMonth() + 1);

  return {
    inventory_details: [
      {
        inventory_id: 'inv_' + Date.now(),
        inventory_type: 'SEARCH_RESULTS',
        platform: 'SPONSORED_DISPLAY',
        current_impressions: 10000,
        current_spend: 500,
      },
    ],
    start_date: today.toISOString().split('T')[0],
    end_date: nextMonth.toISOString().split('T')[0],
    include_historical: true,
    ...overrides,
  };
}

export function buildInitiateForecastPayload(
  overrides: Partial<InitiateForecastPayload> = {},
): InitiateForecastPayload {
  const defaults: InitiateForecastPayload = {
    inventory_id: 'inv_' + Date.now(),
    targeting: {
      device_types: ['DESKTOP', 'MOBILE'],
      locations: ['US', 'UK'],
      audience_segments: ['CART_ABANDONERS'],
    },
    bid_amount: 1.5,
    budget_cap: 1000,
    priority_level: 'HIGH',
    forecast_type: 'OPTIMIZED',
    async_mode: false,
  };
  if (overrides.targeting) {
    defaults.targeting = { ...defaults.targeting, ...overrides.targeting };
  }
  return { ...defaults, ...overrides, targeting: defaults.targeting };
}

export function buildInventoryDetails(
  overrides: Partial<InventoryDetail> = {},
): InventoryDetail {
  return {
    inventory_id: 'inv_' + Date.now(),
    inventory_type: 'SEARCH_RESULTS',
    platform: 'SPONSORED_DISPLAY',
    current_impressions: 10000,
    current_spend: 500,
    ...overrides,
  };
}
