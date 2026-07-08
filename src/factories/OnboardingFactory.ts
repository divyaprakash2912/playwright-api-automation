import type {
  SellerConfigPayload,
  AssignPackageReportPayload,
  StatusUpdatePayload,
  SellerConfigQuery,
  StatusQuery,
} from '@/models/Onboarding';

const UA_TOKEN =
  process.env['UA_TOKEN'] ??
  process.env['USER_TAGGING_UA_TOKEN'] ??
  '3a0a3d0872605fcdf315a4845947d272';
const UBID = process.env['UBID'] ?? process.env['USER_TAGGING_UBID'] ?? 'unique12345';

// ---------------------------------------------------------------------------
// Auth headers
// ---------------------------------------------------------------------------

export function onboardingAuthHeaders(
  overrides?: Record<string, string>,
): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'x-ua-token': UA_TOKEN,
    'x-ubid': UBID,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Payload builders
// ---------------------------------------------------------------------------

export function buildOnboardingConfigPayload(
  overrides?: Partial<SellerConfigPayload>,
): SellerConfigPayload {
  return {
    clientId: 1234698,
    packageDetails: {
      PLATINUM: {
        creatingMultipleCampaigns: true,
        productExclusion: false,
        skuAnalytics: false,
        advancedBidSettingsROI: false,
        bidSettingsCPC: false,
        advancedBidSettingsCPC: false,
        hideAdvanceBidSettings: false,
        hideBidSettingsCPC: false,
        hideBidSettingsROI: false,
        app_level_showAnnouncement: true,
        app_level_showRating: true,
        app_level_headerShouldBeRendered: true,
        app_level_pendingOpportunity_hygiene: true,
        app_level_pendingOpportunity_suggestion: true,
        performance_dashboard: false,
        performance_dashboard_enable: true,
        performance_dashboard_header: false,
        performance_dashboard_dashboardHeader: true,
      },
      GOLD: {
        creatingMultipleCampaigns: false,
        productExclusion: false,
        skuAnalytics: false,
        advancedBidSettingsROI: false,
        bidSettingsCPC: false,
        advancedBidSettingsCPC: false,
        app_level_showAnnouncement: true,
        app_level_showRating: false,
        app_level_headerShouldBeRendered: true,
        performance_dashboard: false,
        performance_dashboard_enable: true,
        performance_dashboard_header: false,
        performance_dashboard_dashboardHeader: true,
      },
      SILVER: {
        creatingMultipleCampaigns: false,
        productExclusion: false,
        skuAnalytics: false,
        app_level_showAnnouncement: false,
        app_level_showRating: true,
        app_level_headerShouldBeRendered: true,
      },
      BETA: {
        creatingMultipleCampaigns: false,
        app_level_showAnnouncement: false,
        app_level_showRating: false,
      },
    },
    metadata: { test: 'test' },
    ...overrides,
  };
}

export function buildOnboardingReportPayload(
  overrides?: Partial<AssignPackageReportPayload>,
): AssignPackageReportPayload {
  return {
    sellerId: `SELLER_${Date.now()}`,
    packageId: `PKG_${Date.now()}`,
    reportType: 'SALES',
    assignedTo: 'MANAGER_001',
    frequency: 'WEEKLY',
    startDate: new Date().toISOString().split('T')[0]!,
    endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]!,
    ...overrides,
  };
}

export function buildStatusUpdatePayload(
  overrides?: Partial<StatusUpdatePayload>,
): StatusUpdatePayload {
  return {
    sellerId: `SELLER_${Date.now()}`,
    status: 'VERIFICATION',
    reason: 'Under review',
    comments: 'Documents submitted for verification',
    metadata: {
      verificationDate: new Date().toISOString(),
      reviewedBy: 'ADMIN_001',
    },
    ...overrides,
  };
}

export function buildSellerConfigQuery(
  overrides?: Partial<SellerConfigQuery>,
): SellerConfigQuery {
  return {
    clientId: 1234698,
    includeDetails: true,
    ...overrides,
  };
}

export function buildStatusQuery(overrides?: Partial<StatusQuery>): StatusQuery {
  return {
    sellerId: 'SELLER_001',
    includeHistory: true,
    ...overrides,
  };
}
