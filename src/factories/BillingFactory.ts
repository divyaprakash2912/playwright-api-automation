import type {
  CreateWalletPayload,
  TransferWalletPayload,
  CreateTransactionPayload,
} from '@/models/Billing';

const BILLING_TOKEN =
  process.env['BILLING_TOKEN'] ?? process.env['BEARER_TOKEN'] ?? '';
const RETAILER_ID = process.env['DEFAULT_RETAILER_ID'] ?? '303';
const UBID = process.env['UBID'] ?? 'unique12345';
const ENTITY_ID = parseInt(
  process.env['DEFAULT_ADVERTISER_ID'] ?? '1234700',
  10,
);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function walletUid(): string {
  const ts = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const suffix = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `wallet_${ts}_${suffix}`;
}

function txnUid(prefix = 'txn'): string {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
}

// ---------------------------------------------------------------------------
// Auth headers
// ---------------------------------------------------------------------------

/** Headers for Billing / Kuber service API calls using BILLING_TOKEN. */
export function billingAuthHeaders(
  overrides?: Record<string, string>,
): Record<string, string> {
  return {
    'x-token': BILLING_TOKEN,
    'x-ua-token': BILLING_TOKEN,
    'x-retailer-id': RETAILER_ID,
    'x-referer': 'platform',
    'x-ubid': UBID,
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Factory functions
// ---------------------------------------------------------------------------

export function buildCreateWalletPayload(
  overrides?: Partial<CreateWalletPayload>,
): CreateWalletPayload {
  return {
    entityId: ENTITY_ID,
    entityType: 'CLIENT',
    currency: 'INR',
    paymentType: 'PREPAID',
    billingProfileName: walletUid(),
    billingTags: ['SDA'],
    permissions: [
      'SPEND',
      'TOPUP',
      'TOPUP_BALANCE_TRANSFER_IN',
      'TOPUP_BALANCE_TRANSFER_OUT',
    ],
    metadata: {},
    description: 'TEST WALLET',
    isPrepaidAutoSwipeEnabled: false,
    application: 'irisTestApplication',
    ...overrides,
  };
}

export function buildTransferWalletPayload(
  overrides?: Partial<TransferWalletPayload>,
): TransferWalletPayload {
  return {
    entityId: ENTITY_ID,
    entityType: 'CLIENT',
    sourceBillingProfileId: process.env['DEFAULT_WALLET_ID'] ?? '',
    destinationBillingProfileId: process.env['DESTINATION_WALLET_ID'] ?? '',
    amount: 0,
    currency: 'INR',
    description: 'Transfer from wallet',
    application: 'irisTestApplication',
    ...overrides,
  };
}

export function buildTransactionPayload(
  type: string,
  overrides?: Partial<CreateTransactionPayload>,
): CreateTransactionPayload {
  return {
    partner_transaction_id: txnUid(),
    transaction_type: type,
    amount: 100,
    currency: 'INR',
    wallet_id: process.env['DEFAULT_WALLET_ID'] ?? '1234700',
    ...overrides,
  };
}
