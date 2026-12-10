export type Locale = 'ar' | 'en';

export type ShipmentStatus = 'in_transit' | 'delivered' | 'returned' | 'cancelled';

export type SettlementStatus =
  | 'awaiting'
  | 'review'
  | 'partial'
  | 'settled'
  | 'late'
  | 'needs_review';

export type WithdrawalAvailability = 'unavailable' | 'available' | 'reserved';

export type PayoutStatus =
  | 'submitted'
  | 'reviewing'
  | 'processing'
  | 'transferred'
  | 'failed'
  | 'cancelled';

export type ActivityType =
  | 'cod_collection'
  | 'shipping_fee'
  | 'pickup_fee'
  | 'return_fee'
  | 'compensation'
  | 'refund'
  | 'topup'
  | 'bank_transfer'
  | 'transfer_fee'
  | 'carrier_settlement'
  | 'adjustment'
  | 'subscription_fee'
  | 'marketplace_fee'
  | 'payment_processing_fee';

export type ActivityStatus = 'settled' | 'pending' | 'estimated' | 'processing' | 'failed' | 'reversed';

export type ActivityDirection = 'credit' | 'debit';

export type CarrierId = 'bosta' | 'aramex' | 'mylerz' | 'shipblu';

export interface Carrier {
  id: CarrierId;
  nameAr: string;
  nameEn: string;
  mark: string;
}

export interface FinancialEntry {
  id: string;
  labelKey: string;
  amountMinor: number;
  noteKey?: string;
}

export interface FinancialActivity {
  id: string;
  type: ActivityType;
  ref: string;
  createdAt: string; // ISO
  shipmentId?: string;
  orderId?: string;
  carrierId?: CarrierId;
  settlementId?: string;
  payoutId?: string;
  grossMinor: number;
  feesMinor: number;
  netMinor: number;
  balanceImpactMinor: number;
  balanceBeforeMinor?: number;
  balanceAfterMinor?: number;
  status: ActivityStatus;
  isEstimated: boolean;
  paymentProvider?: string;
  reasonKey?: string;
  reversalOf?: string;
  entries: FinancialEntry[];
}

export interface Shipment {
  id: string;
  tracking: string;
  carrierId: CarrierId;
  settlementId: string;
  destinationAr: string;
  destinationEn: string;
  codMinor: number;
  shippingFeeMinor: number;
  extraFeeMinor: number;
  deliveryDate: string;
  deliveryStatus: ShipmentStatus;
  settlementStatus: SettlementStatus;
}

export interface Settlement {
  id: string;
  ref: string;
  carrierId: CarrierId;
  periodStart: string;
  periodEnd: string;
  shipments: Shipment[];
  compensationMinor: number;
  expectedAt: string;
  actualAt?: string;
  status: SettlementStatus;
  lastSyncAt: string;
  estimated: boolean;
  bankReceipt?: string;
}

export interface Payout {
  id: string;
  ref: string;
  amountMinor: number;
  feeMinor: number;
  netMinor: number;
  methodAr: string;
  methodEn: string;
  status: PayoutStatus;
  requestedAt: string;
  completedAt?: string;
  bankRef?: string;
  failureReasonKey?: string;
}

export interface Invoice {
  id: string;
  ref: string;
  periodAr: string;
  periodEn: string;
  issuedAt: string;
  amountMinor: number;
  status: 'available' | 'processing';
}

export interface WalletSummary {
  currency: 'EGP';
  postedBalanceMinor: number;
  availableBalanceMinor: number;
  reservedBalanceMinor: number;
  holdsMinor: number;
  processingPayoutMinor: number;
  pendingSettlementMinor: number;
  estimatedUpcomingBalanceMinor: number;
  nextSettlementAt?: string;
  nextSettlementAmountMinor?: number;
  nextPayoutAt?: string;
  nextPayoutAmountMinor?: number;
  calculatedAt: string;
}

export interface UpcomingBreakdown {
  currentBalanceMinor: number;
  expectedCodMinor: number;
  shippingFeesMinor: number;
  pickupFeesMinor: number;
  returnFeesMinor: number;
  compensationMinor: number;
  otherAdjustmentsMinor: number;
  reservationsMinor: number;
  estimatedFinalMinor: number;
}
