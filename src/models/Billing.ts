export type PaymentType = 'PREPAID' | 'POSTPAID';

export interface CreateWalletPayload {
  entityId: number;
  entityType: string;
  currency: string;
  paymentType: PaymentType;
  billingProfileName: string;
  billingTags: string[];
  permissions?: string[];
  metadata?: Record<string, unknown>;
  description?: string;
  isPrepaidAutoSwipeEnabled?: boolean;
  application?: string;
}

export interface TransferWalletPayload {
  entityId: number;
  entityType: string;
  sourceBillingProfileId: string;
  destinationBillingProfileId: string;
  amount: number;
  currency: string;
  description: string;
  application: string;
}

export interface CreateTransactionPayload {
  partner_transaction_id: string;
  transaction_type: string;
  amount: number;
  currency: string;
  wallet_id?: string;
  description?: string;
  mode?: string;
}
