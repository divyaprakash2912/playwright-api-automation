import type { KamReportPayload, KamConfigAttribute, KamConfigPayload, KamSegmentPayload } from '@/models/Kam';

export function kamAuthHeaders(overrides: Record<string, string> = {}): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'x-token': process.env['X_TOKEN'] ?? '',
    'x-retailer-id': process.env['X_RETAILER_ID'] ?? '313',
    'x-ubid': process.env['X_UBID'] ?? process.env['UBID'] ?? 'unique12345',
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Report payloads
// ---------------------------------------------------------------------------

const agencyId = Number(process.env['KAM_AGENCY_ID']) || 303;

export function buildKamReportPayload(overrides?: Partial<KamReportPayload>): KamReportPayload {
  return {
    agencyId,
    reportType: 'KAM_TEST_QA_CLIENT',
    requestType: 'REPORTING',
    attributes: ['agencyId', 'firstName', 'userId', 'onboardDate', 'lastName', 'isActive'],
    additionalData: [],
    fetchGroupedData: false,
    limit: 10,
    offset: 0,
    ...overrides,
  };
}

export function buildKamReportClientPayload(overrides?: Partial<KamReportPayload>): KamReportPayload {
  return {
    agencyId,
    reportType: 'CLIENT',
    requestType: 'REPORTING',
    attributes: ['clientId', 'clientName', 'brandName', 'activeCampaigns', 'totalSpend'],
    additionalData: [],
    fetchGroupedData: false,
    limit: 10,
    offset: 0,
    ...overrides,
  };
}

export function buildKamReportUserPayload(overrides?: Partial<KamReportPayload>): KamReportPayload {
  return {
    agencyId,
    reportType: 'USER',
    requestType: 'REPORTING',
    attributes: ['userId', 'firstName', 'lastName', 'email', 'role', 'status'],
    additionalData: [],
    fetchGroupedData: false,
    limit: 10,
    offset: 0,
    ...overrides,
  };
}

export function buildKamReportWithFilters(overrides?: Partial<KamReportPayload>): KamReportPayload {
  return {
    agencyId,
    reportType: 'KAM_TEST_QA_CLIENT',
    requestType: 'REPORTING',
    attributes: ['agencyId', 'firstName', 'userId'],
    additionalData: [],
    fetchGroupedData: false,
    filters: { isActive: true },
    limit: 10,
    offset: 0,
    ...overrides,
  };
}

export function buildKamReportWithDateRange(daysBack: number): KamReportPayload {
  const now = Date.now();
  const from = new Date(now - daysBack * 86400000).toISOString();
  const to = new Date(now).toISOString();
  return {
    agencyId,
    reportType: 'KAM_TEST_QA_CLIENT',
    requestType: 'REPORTING',
    attributes: ['agencyId', 'firstName', 'userId', 'onboardDate'],
    additionalData: [],
    fetchGroupedData: false,
    filters: { dateRange: { from, to } },
    limit: 10,
    offset: 0,
  };
}

// ---------------------------------------------------------------------------
// Config payloads
// ---------------------------------------------------------------------------

export function buildKamConfigPayload(overrides?: Partial<KamConfigPayload>): KamConfigPayload {
  return {
    agencyId,
    attributes: [
      {
        reportingCanonicalName: `QA Test ${Date.now()}`,
        propertyUiName: `test_prop_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        category: 'test',
        categoryDisplayName: 'test_display',
        valueType: 'string',
        valueTypeUiName: 'test_ui',
        metadata: {},
      },
    ],
    ...overrides,
  };
}

export function buildKamConfigEstimatePayload(overrides?: Partial<Record<string, unknown>>): Record<string, unknown> {
  return { agencyId, ...overrides };
}

export function buildKamConfigRefreshPayload(overrides?: Partial<Record<string, unknown>>): Record<string, unknown> {
  return { agencyId, ...overrides };
}

// ---------------------------------------------------------------------------
// Segment payloads
// ---------------------------------------------------------------------------

export function buildKamSegmentPayload(overrides?: Partial<KamSegmentPayload>): KamSegmentPayload {
  return {
    agencyId,
    name: `Test Segment ${Date.now()}`,
    filters: [],
    ...overrides,
  };
}

export function buildKamSegmentQuery(overrides?: Partial<Record<string, unknown>>): Record<string, unknown> {
  return { agencyId, limit: 10, offset: 0, ...overrides };
}

// ---------------------------------------------------------------------------
// Reusable helpers
// ---------------------------------------------------------------------------

export function uid(): string {
  return `${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}
