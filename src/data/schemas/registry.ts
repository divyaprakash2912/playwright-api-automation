/**
 * Schema Registry — import this file once as a side-effect to register all schemas globally.
 * Any test can then call schemaValidator.validate('schemaId', body) without per-file addSchema() calls.
 */
import { schemaValidator } from '@/utils/SchemaValidator';

// ad-server
import adServerResponseSchema from './ad-server/adServerResponse.schema.json';

// asset-library
import assetSchema from './asset-library/asset.schema.json';
import listAssetsSchema from './asset-library/listAssets.schema.json';

// audience
import audienceSegmentSchema from './audience/audienceSegment.schema.json';
import estimateReachSchema from './audience/estimateReach.schema.json';
import getAudienceSegmentSchema from './audience/getAudienceSegment.schema.json';
import getUserTagsSchema from './audience/getUserTags.schema.json';
import listAudienceSegmentsSchema from './audience/listAudienceSegments.schema.json';
import postUserTagsSchema from './audience/postUserTags.schema.json';
import uploadAudienceSegmentSchema from './audience/uploadAudienceSegment.schema.json';
import userTagsSchema from './audience/userTags.schema.json';

// audit
import auditFiltersSchema from './audit/auditFilters.schema.json';
import auditLogsSchema from './audit/auditLogs.schema.json';

// billing
import balanceQuerySchema from './billing/balanceQuery.schema.json';
import billingSettingsSchema from './billing/billingSettings.schema.json';
import createTransactionSchema from './billing/createTransaction.schema.json';
import getTransactionSchema from './billing/getTransaction.schema.json';
import getWalletSchema from './billing/getWallet.schema.json';
import listTransactionsSchema from './billing/listTransactions.schema.json';
import transactionSchema from './billing/transaction.schema.json';
import transferWalletSchema from './billing/transferWallet.schema.json';
import walletSchema from './billing/wallet.schema.json';
import walletLogsSchema from './billing/walletLogs.schema.json';

// brand-ads-ui
import brandAdsCampaignSchema from './brand-ads-ui/campaign.schema.json';
import brandAdsPageTypeSchema from './brand-ads-ui/pageType.schema.json';
import brandAdsInventoryScheduleSchema from './brand-ads-ui/inventorySchedule.schema.json';
import brandAdsSettingsSchema from './brand-ads-ui/settings.schema.json';
import brandAdsBugTrackerSchema from './brand-ads-ui/bugTracker.schema.json';

// catalog
import syncProductsSchema from './catalog/syncProducts.schema.json';

// comments
import createCommentsSchema from './comments/createComments.schema.json';

// contact (root-level)
import contactResponseSchema from './contact-response.schema.json';

// creative
import creativeResponseSchema from './creative/creative-response.schema.json';
import creativeSearchSchema from './creative/creativeSearch.schema.json';
import creativeUploadSchema from './creative/creativeUpload.schema.json';

// engage
import engageAudienceSchema from './engage/audience.schema.json';
import engageAudienceListSchema from './engage/audienceList.schema.json';
import engageCampaignSchema from './engage/campaign.schema.json';
import engageCampaignListSchema from './engage/campaignList.schema.json';
import engageErrorSchema from './engage/error.schema.json';

// events
import eventResponseSchema from './events/eventResponse.schema.json';

// forecasting
import asyncForecastSchema from './forecasting/async-forecast.schema.json';
import campaignForecastSchema from './forecasting/campaignForecast.schema.json';
import inventoryForecastSchema from './forecasting/inventory-forecast.schema.json';

// kam
import kamConfigurationSchema from './kam/configuration.schema.json';
import kamSegmentSchema from './kam/segment.schema.json';
import kamReportClientSchema from './kam/reportClient.schema.json';
import kamReportUserSchema from './kam/reportUser.schema.json';
import kamEstimateSchema from './kam/estimate.schema.json';
import kamRefreshSchema from './kam/refresh.schema.json';
import kamSegmentDetailSchema from './kam/segmentDetail.schema.json';

// marketing
import marketingAdgroupSchema from './marketing/adgroup.schema.json';
import marketingCampaignSchema from './marketing/campaign.schema.json';
import marketingCampaignV1Schema from './marketing/campaignV1.schema.json';
import marketingCampaignV1ListSchema from './marketing/campaignV1List.schema.json';

// onboarding
import packageReportSchema from './onboarding/packageReport.schema.json';
import sellerConfigSchema from './onboarding/sellerConfig.schema.json';
import onboardingStatusSchema from './onboarding/status.schema.json';

// reporting
import asyncReportSchema from './reporting/asyncReport.schema.json';
import kamReportSchema from './reporting/kamReport.schema.json';
import syncReportSchema from './reporting/syncReport.schema.json';

// retailer-admin
import adFormatSchema from './retailer-admin/adFormat.schema.json';
import adUnitSchema from './retailer-admin/adUnit.schema.json';
import pageTypeSchema from './retailer-admin/pageType.schema.json';

// --- registrations ---

schemaValidator.addSchema('adServerResponse', adServerResponseSchema);

schemaValidator.addSchema('asset', assetSchema);
schemaValidator.addSchema('listAssets', listAssetsSchema);

schemaValidator.addSchema('audienceSegment', audienceSegmentSchema);
schemaValidator.addSchema('estimateReach', estimateReachSchema);
schemaValidator.addSchema('getAudienceSegment', getAudienceSegmentSchema);
schemaValidator.addSchema('getUserTags', getUserTagsSchema);
schemaValidator.addSchema('listAudienceSegments', listAudienceSegmentsSchema);
schemaValidator.addSchema('postUserTags', postUserTagsSchema);
schemaValidator.addSchema('uploadAudienceSegment', uploadAudienceSegmentSchema);
schemaValidator.addSchema('userTags', userTagsSchema);

schemaValidator.addSchema('auditFilters', auditFiltersSchema);
schemaValidator.addSchema('auditLogs', auditLogsSchema);

schemaValidator.addSchema('balanceQuery', balanceQuerySchema);
schemaValidator.addSchema('billingSettings', billingSettingsSchema);
schemaValidator.addSchema('createTransaction', createTransactionSchema);
schemaValidator.addSchema('getTransaction', getTransactionSchema);
schemaValidator.addSchema('getWallet', getWalletSchema);
schemaValidator.addSchema('listTransactions', listTransactionsSchema);
schemaValidator.addSchema('transaction', transactionSchema);
schemaValidator.addSchema('transferWallet', transferWalletSchema);
schemaValidator.addSchema('wallet', walletSchema);
schemaValidator.addSchema('walletLogs', walletLogsSchema);

schemaValidator.addSchema('brandAdsCampaign', brandAdsCampaignSchema);
schemaValidator.addSchema('brandAdsPageType', brandAdsPageTypeSchema);
schemaValidator.addSchema('brandAdsInventorySchedule', brandAdsInventoryScheduleSchema);
schemaValidator.addSchema('brandAdsSettings', brandAdsSettingsSchema);
schemaValidator.addSchema('brandAdsBugTracker', brandAdsBugTrackerSchema);

schemaValidator.addSchema('syncProducts', syncProductsSchema);

schemaValidator.addSchema('createComments', createCommentsSchema);

schemaValidator.addSchema('contactResponse', contactResponseSchema);

schemaValidator.addSchema('creativeResponse', creativeResponseSchema);
schemaValidator.addSchema('creativeSearch', creativeSearchSchema);
schemaValidator.addSchema('creativeUpload', creativeUploadSchema);

schemaValidator.addSchema('engageAudience', engageAudienceSchema);
schemaValidator.addSchema('engageAudienceList', engageAudienceListSchema);
schemaValidator.addSchema('engageCampaign', engageCampaignSchema);
schemaValidator.addSchema('engageCampaignList', engageCampaignListSchema);
schemaValidator.addSchema('engageError', engageErrorSchema);

schemaValidator.addSchema('eventResponse', eventResponseSchema);

schemaValidator.addSchema('asyncForecast', asyncForecastSchema);
schemaValidator.addSchema('campaignForecast', campaignForecastSchema);
schemaValidator.addSchema('inventoryForecast', inventoryForecastSchema);

schemaValidator.addSchema('kamConfiguration', kamConfigurationSchema);
schemaValidator.addSchema('kamSegment', kamSegmentSchema);
schemaValidator.addSchema('kamReportClient', kamReportClientSchema);
schemaValidator.addSchema('kamReportUser', kamReportUserSchema);
schemaValidator.addSchema('kamEstimate', kamEstimateSchema);
schemaValidator.addSchema('kamRefresh', kamRefreshSchema);
schemaValidator.addSchema('kamSegmentDetail', kamSegmentDetailSchema);

schemaValidator.addSchema('marketingAdgroup', marketingAdgroupSchema);
schemaValidator.addSchema('marketingCampaign', marketingCampaignSchema);
schemaValidator.addSchema('marketingCampaignV1', marketingCampaignV1Schema);
schemaValidator.addSchema('marketingCampaignV1List', marketingCampaignV1ListSchema);

schemaValidator.addSchema('packageReport', packageReportSchema);
schemaValidator.addSchema('sellerConfig', sellerConfigSchema);
schemaValidator.addSchema('onboardingStatus', onboardingStatusSchema);

import helpReportSchema from './reporting/helpReport.schema.json';
import reportErrorSchema from './reporting/reportError.schema.json';
import jobReportSchema from './reporting/jobReport.schema.json';

schemaValidator.addSchema('asyncReport', asyncReportSchema);
schemaValidator.addSchema('kamReport', kamReportSchema);
schemaValidator.addSchema('syncReport', syncReportSchema);
schemaValidator.addSchema('helpReport', helpReportSchema);
schemaValidator.addSchema('reportError', reportErrorSchema);
schemaValidator.addSchema('jobReport', jobReportSchema);

schemaValidator.addSchema('adFormat', adFormatSchema);
schemaValidator.addSchema('adUnit', adUnitSchema);
schemaValidator.addSchema('pageType', pageTypeSchema);
