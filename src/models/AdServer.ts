export type PageType = 'SEARCH' | 'CATEGORY' | 'HOME' | 'PURCHASE' | 'PRODUCT' | 'TPA';
export type KeywordType = 'EXACT' | 'BROAD' | 'PHRASE';

export interface SdaQueryParams {
  pageType: PageType;
  clientId?: string;
  cliUbid?: string;
  pcnt?: number;
  keywords?: string[];
  keywordType?: KeywordType;
  skuIds?: string[];
  minPrice?: number;
  maxPrice?: number;
  aType?: string;
}

export interface C2oPayload {
  customerId?: string | number;
  sessionId: string;
  placement?: string;
  catalogId?: string | number;
  searchTerm?: string;
  device_type?: string;
  productFilters: string[][];
  options: { filterMode: string };
  maxNumberOfAds?: number;
}
