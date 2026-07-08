export interface KamReportPayload {
  agencyId: number;
  reportType?: string;
  requestType?: string;
  attributes?: string[];
  additionalData?: string[];
  fetchGroupedData?: boolean;
  orderBy?: Array<{ column: string; order: string }>;
  filters?: Record<string, unknown> | unknown[];
  limit?: number;
  offset?: number;
  metrics?: string[];
}

export interface KamConfigAttribute {
  reportingCanonicalName: string;
  propertyUiName: string;
  category: string;
  categoryDisplayName: string;
  valueType: string;
  valueTypeUiName: string;
  metadata?: Record<string, unknown>;
}

export interface KamConfigPayload {
  agencyId: number;
  attributes: KamConfigAttribute[];
  [key: string]: unknown;
}

export interface KamSegmentPayload {
  agencyId: number;
  name: string;
  id?: string;
  visibility?: string;
  description?: string;
  filters?: unknown[];
  eligibleMerchantCount?: number;
}
