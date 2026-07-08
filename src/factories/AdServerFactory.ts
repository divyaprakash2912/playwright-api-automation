import { AD_SERVER_ENDPOINTS } from '@/constants/endpoints';
import type { SdaQueryParams, C2oPayload } from '@/models/AdServer';

const AD_SERVER_URL = process.env['AD_SERVER_URL'] ?? '';
const CLIENT_ID     = process.env['AD_SERVER_CLIENT_ID'] ?? '';
const CLI_UBID      = process.env['AD_SERVER_CLI_UBID'] ?? 'unique12345';
const RETAILER_ID   = process.env['AD_SERVER_RETAILER_ID'] ?? '';
const AUTH_TOKEN    = process.env['AD_SERVER_X_TOKEN'] ?? '';

export function buildSdaUrl(params: SdaQueryParams): string {
  const q = new URLSearchParams();
  q.set('page_type', params.pageType);
  q.set('client_id', params.clientId ?? CLIENT_ID);
  q.set('cli_ubid',  params.cliUbid  ?? CLI_UBID);
  q.set('pcnt',      String(params.pcnt ?? 10));
  if (params.aType)       q.set('a_type',       params.aType);
  if (params.keywordType) q.set('keyword_type',  params.keywordType);
  if (params.keywords)    params.keywords.forEach(kw => q.append('keywords[]', kw));
  if (params.skuIds)      params.skuIds.forEach(id  => q.append('sku_ids[]',   id));
  if (params.minPrice !== undefined) q.set('min_price', String(params.minPrice));
  if (params.maxPrice !== undefined) q.set('max_price', String(params.maxPrice));
  return `${AD_SERVER_URL}${AD_SERVER_ENDPOINTS.SDA}?${q.toString()}`;
}

export function buildC2oUrl(): string {
  return `${AD_SERVER_URL}${AD_SERVER_ENDPOINTS.C2O}`;
}

export function buildC2oPayload(overrides?: any): C2oPayload {
  return {
    sessionId:      '0000000',
    productFilters: [],
    options:        { filterMode: 'AndOr' },
    ...overrides,
  };
}
