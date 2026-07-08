import { createReportHeaders } from '@/constants/headers';

export function reportAuthHeaders(overrides: Record<string, string> = {}): Record<string, string> {
  return {
    ...createReportHeaders(),
    ...overrides,
  };
}

export const KNOWN_RESOURCES = ['advertiser', 'campaign', 'product', 'ad_group', 'ad'] as const;
export type ReportResource = typeof KNOWN_RESOURCES[number];

export const CAMPAIGN_TYPES = [
  'sponsored_product_ads',
  'sponsored_display_ads',
  'offsite_ads',
  'instore_ads',
] as const;
export type CampaignType = typeof CAMPAIGN_TYPES[number];

export const BREAKDOWN_TYPES = [
  'keyword',
  'inventory',
  'device',
  'search_query',
  'category',
  'audience',
  'ad',
  'product',
] as const;
export type BreakdownType = typeof BREAKDOWN_TYPES[number];

export const ATTRIBUTE_COLUMNS = [
  'date', 'campaign_id', 'campaign_name', 'campaign_type', 'campaign_status',
  'ad_group_id', 'ad_group_name', 'ad_id', 'sku_id',
  'keyword_text', 'match_type', 'device_type',
  'currency', 'daily_budget', 'daily_budget_multiplier',
  'campaign_subtype', 'campaign_start_date', 'campaign_end_date',
  'bidding_strategy_type', 'keyword', 'keyword_id',
  'matched_keyword', 'keyword_match_type', 'search_query',
  'audience_name', 'audience_id', 'ad_name',
  'inventory_name', 'inventory_id', 'network',
  'store_id', 'category', 'brand',
] as const;

export const METRIC_COLUMNS = [
  'impressions', 'cost', 'roas', 'clicks', 'ctr', 'cpc', 'cpm',
  'acos', 'conversions', 'revenue',
  'spend', 'same_sku_roi', 'orders_click', 'roi', 'roi_click',
  'roas_click', 'same_category_roi', 'sov',
  'top_search_keyword_impressions_percentage', 'visits',
  'onsite_impressions', 'booked_slots', 'plays', 'play_starts',
  'play_ends', 'play_errors', 'gross_impressions',
] as const;

export const FILTER_OPERATORS = [
  'EQUALS', 'NOT_EQUAL',
  'IN', 'NOT_IN',
  'GREATER_THAN', 'GREATER_THAN_OR_EQUAL',
  'LESS_THAN', 'LESS_THAN_OR_EQUAL',
  'CONTAINS',
] as const;
export type FilterOperator = typeof FILTER_OPERATORS[number];

export const JOB_STATUSES = ['QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'EXPIRED'] as const;
export type JobStatus = typeof JOB_STATUSES[number];

export const OUTPUT_FILE_FORMATS = ['tsv', 'xlsx'] as const;
export type OutputFileFormat = typeof OUTPUT_FILE_FORMATS[number];

export interface DateRange {
  start_date: string;
  end_date: string;
}

export interface ReportFilter {
  field: string;
  operator: FilterOperator | string;
  values: (string | number)[];
}

export interface ReportPayload {
  resource: string;
  attributes?: string[];
  metrics?: string[];
  date_range: DateRange;
  campaign_type?: string;
  breakdown?: string[];
  filters?: ReportFilter[];
  limit?: number;
  offset?: number;
}

export interface AsyncReportPayload extends ReportPayload {
  output_file_format?: OutputFileFormat;
}

export function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return formatDate(d);
}

export function today(): string {
  return formatDate(new Date());
}

export function relativeDateRange(startDaysAgo: number, endDaysAgo = 0): DateRange {
  return { start_date: daysAgo(startDaysAgo), end_date: daysAgo(endDaysAgo) };
}

export function buildReportPayload(overrides: Partial<ReportPayload> = {}): ReportPayload {
  return {
    resource: 'campaign',
    attributes: ['date', 'campaign_id', 'campaign_name'],
    metrics: ['impressions', 'cost'],
    date_range: { start_date: daysAgo(7), end_date: today() },
    filters: [],
    limit: 10,
    offset: 0,
    ...overrides,
  };
}

export function buildAsyncReportPayload(overrides: Partial<AsyncReportPayload> = {}): AsyncReportPayload {
  return {
    ...buildReportPayload(overrides),
    ...overrides,
  };
}
