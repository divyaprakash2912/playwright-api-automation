export const CREDIT_TRANSACTION_TYPES = ['TOPUP', 'VENDOR_ADJUSTMENT', 'INCENTIVE'] as const;

export const DEBIT_TRANSACTION_TYPES = ['REFUND', 'INCENTIVE_REFUND', 'INCENTIVE_EXPIRY'] as const;

export const ADDITIONAL_TRANSACTION_TYPES = [
  'SPEND', 'INCENTIVE_SPEND', 'TRANSFER_IN', 'TRANSFER_OUT',
] as const;

export const VALID_AMOUNTS: number[] = [1, 50, 100, 500, 1000, 5000, 10000];

export const INVALID_AMOUNTS: { value: any; reason: string }[] = [
  { value: 0,        reason: 'zero amount not allowed' },
  { value: -100,     reason: 'negative amount not allowed' },
  { value: 'abc',    reason: 'non-numeric string' },
  { value: null,     reason: 'null value' },
  { value: '',       reason: 'empty string' },
  { value: 1.23456,  reason: 'too many decimal places' },
];

export const MODE_TYPES = [
  'Razorpay', 'In-platform', 'File Upload', 'System', 'Manual',
] as const;

export const WALLET_OPERATIONS: string[] = [
  'credit', 'debit', 'transfer', 'balance_check', 'freeze', 'unfreeze',
];
