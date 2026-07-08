export type PackageTier = 'PLATINUM' | 'GOLD' | 'SILVER' | 'BETA';

export interface PackageFeatureFlags {
  creatingMultipleCampaigns?: boolean;
  productExclusion?: boolean;
  skuAnalytics?: boolean;
  advancedBidSettingsROI?: boolean;
  bidSettingsCPC?: boolean;
  advancedBidSettingsCPC?: boolean;
  hideAdvanceBidSettings?: boolean;
  hideBidSettingsCPC?: boolean;
  hideBidSettingsROI?: boolean;
  app_level_showAnnouncement?: boolean;
  app_level_showRating?: boolean;
  app_level_headerShouldBeRendered?: boolean;
  app_level_pendingOpportunity_hygiene?: boolean;
  app_level_pendingOpportunity_suggestion?: boolean;
  performance_dashboard?: boolean;
  performance_dashboard_enable?: boolean;
  performance_dashboard_header?: boolean;
  performance_dashboard_dashboardHeader?: boolean;
  [key: string]: boolean | undefined;
}

export interface SellerConfigPayload {
  clientId: number;
  packageDetails: {
    PLATINUM?: PackageFeatureFlags;
    GOLD?: PackageFeatureFlags;
    SILVER?: PackageFeatureFlags;
    BETA?: PackageFeatureFlags;
  };
  metadata?: Record<string, unknown>;
}

export interface SellerConfigQuery {
  clientId?: number;
  includeDetails?: boolean;
  fields?: string[];
}

export interface AssignPackageReportPayload {
  sellerId: string;
  packageId: string;
  reportType: 'SALES' | 'INVENTORY' | 'PERFORMANCE' | 'COMPLIANCE';
  assignedTo: string;
  frequency?: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  startDate?: string;
  endDate?: string;
}

export interface StatusUpdatePayload {
  sellerId: string;
  status: 'ONBOARDING' | 'VERIFICATION' | 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  reason?: string;
  comments?: string;
  metadata?: Record<string, unknown>;
}

export interface StatusQuery {
  sellerId?: string;
  status?: string;
  includeHistory?: boolean;
}
