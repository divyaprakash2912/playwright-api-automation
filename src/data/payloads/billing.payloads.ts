export interface TransactionPayload {
  type: string;
  amount: number;
  currency?: string;
  partner_transaction_id?: string;
  description?: string;
}

export const CREDIT_TRANSACTION_PAYLOADS: TransactionPayload[] = [
  {
    type: 'TOPUP',
    amount: 1000,
    currency: 'USD',
    partner_transaction_id: 'partner-topup-001',
    description: 'Standard top-up transaction',
  },
  {
    type: 'VENDOR_ADJUSTMENT',
    amount: 250.5,
    currency: 'USD',
    partner_transaction_id: 'partner-adj-001',
    description: 'Vendor credit adjustment',
  },
  {
    type: 'INCENTIVE',
    amount: 100,
    currency: 'USD',
    partner_transaction_id: 'partner-incentive-001',
    description: 'Incentive credit',
  },
];

export const DEBIT_TRANSACTION_PAYLOADS: TransactionPayload[] = [
  {
    type: 'REFUND',
    amount: 50,
    currency: 'USD',
    partner_transaction_id: 'partner-refund-001',
    description: 'Refund for overpayment',
  },
  {
    type: 'INCENTIVE_REFUND',
    amount: 25,
    currency: 'USD',
    partner_transaction_id: 'partner-inc-refund-001',
    description: 'Incentive refund',
  },
  {
    type: 'INCENTIVE_EXPIRY',
    amount: 75,
    currency: 'USD',
    partner_transaction_id: 'partner-expiry-001',
    description: 'Expired incentive debit',
  },
];

export const INVALID_TRANSACTION_PAYLOADS: Array<{ payload: Partial<TransactionPayload>; reason: string }> = [
  {
    payload: { type: 'TOPUP', amount: -100, currency: 'USD' },
    reason: 'negative amount',
  },
  {
    payload: { type: 'TOPUP', amount: 0, currency: 'USD' },
    reason: 'zero amount',
  },
  {
    payload: { type: 'UNKNOWN_TYPE', amount: 100, currency: 'USD' },
    reason: 'invalid transaction type',
  },
  {
    payload: { amount: 100, currency: 'USD' },
    reason: 'missing transaction type',
  },
  {
    payload: { type: 'TOPUP', currency: 'USD' },
    reason: 'missing amount',
  },
  {
    payload: { type: 'TOPUP', amount: 100, currency: 'INVALID' },
    reason: 'invalid currency code',
  },
];
