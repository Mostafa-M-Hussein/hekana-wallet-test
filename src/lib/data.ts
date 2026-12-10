import type {
  ActivityStatus,
  Carrier,
  CarrierId,
  FinancialActivity,
  Invoice,
  Payout,
  Settlement,
  Shipment,
  UpcomingBreakdown,
  WalletSummary,
} from './types';

export const carriers: Record<CarrierId, Carrier> = {
  bosta: { id: 'bosta', nameAr: 'بوسطة', nameEn: 'Bosta', mark: 'BST' },
  aramex: { id: 'aramex', nameAr: 'أرامكس', nameEn: 'Aramex', mark: 'ARX' },
  mylerz: { id: 'mylerz', nameAr: 'ميلرز', nameEn: 'Mylerz', mark: 'MLZ' },
  shipblu: { id: 'shipblu', nameAr: 'شيب بلو', nameEn: 'ShipBlu', mark: 'SBL' },
};

export const carrierList = Object.values(carriers);

const destinations: Array<[string, string]> = [
  ['القاهرة', 'Cairo'],
  ['الجيزة', 'Giza'],
  ['الإسكندرية', 'Alexandria'],
  ['المنصورة', 'Mansoura'],
  ['طنطا', 'Tanta'],
  ['أسيوط', 'Assiut'],
  ['بورسعيد', 'Port Said'],
  ['الزقازيق', 'Zagazig'],
  ['الأقصر', 'Luxor'],
  ['أسوان', 'Aswan'],
];

function shipment(
  tracking: string,
  carrierId: CarrierId,
  settlementId: string,
  destination: [string, string],
  codMinor: number,
  shippingFeeMinor: number,
  extraFeeMinor: number,
  deliveryDate: string,
  deliveryStatus: Shipment['deliveryStatus'],
  settlementStatus: Shipment['settlementStatus'],
): Shipment {
  return {
    id: tracking,
    tracking,
    carrierId,
    settlementId,
    destinationAr: destination[0],
    destinationEn: destination[1],
    codMinor,
    shippingFeeMinor,
    extraFeeMinor,
    deliveryDate,
    deliveryStatus,
    settlementStatus,
  };
}

const openShipments: Shipment[] = [
  shipment('BS-11820437', 'bosta', 'st-2026-12-bosta', ['القاهرة', 'Cairo'], 325000, 19500, 0, '2026-12-02', 'delivered', 'awaiting'),
  shipment('BS-11820438', 'bosta', 'st-2026-12-bosta', ['الجيزة', 'Giza'], 248000, 14880, 4183, '2026-12-03', 'delivered', 'awaiting'),
  shipment('BS-11820439', 'bosta', 'st-2026-12-bosta', ['الإسكندرية', 'Alexandria'], 179500, 10770, 0, '2026-12-03', 'delivered', 'awaiting'),
  shipment('BS-11820440', 'bosta', 'st-2026-12-bosta', ['المنصورة', 'Mansoura'], 412000, 24720, 0, '2026-12-04', 'delivered', 'awaiting'),
  shipment('BS-11820441', 'bosta', 'st-2026-12-bosta', ['طنطا', 'Tanta'], 296000, 17760, 2500, '2026-12-04', 'delivered', 'review'),
  shipment('BS-11820442', 'bosta', 'st-2026-12-bosta', ['أسيوط', 'Assiut'], 154000, 9240, 0, '2026-12-05', 'delivered', 'awaiting'),
  shipment('BS-11820443', 'bosta', 'st-2026-12-bosta', ['القاهرة', 'Cairo'], 387500, 23250, 5000, '2026-12-05', 'delivered', 'awaiting'),
  shipment('BS-11820444', 'bosta', 'st-2026-12-bosta', ['بورسعيد', 'Port Said'], 221000, 13260, 0, '2026-12-06', 'delivered', 'awaiting'),
  shipment('BS-11820445', 'bosta', 'st-2026-12-bosta', ['الأقصر', 'Luxor'], 0, 0, 0, '2026-12-06', 'returned', 'awaiting'),
  shipment('BS-11820446', 'bosta', 'st-2026-12-bosta', ['الزقازيق', 'Zagazig'], 191800, 11508, 0, '2026-12-07', 'delivered', 'awaiting'),
];

function generateShipments(
  prefix: string,
  carrierId: CarrierId,
  settlementId: string,
  startDay: number,
  codsMinor: number[],
  settlementStatus: Shipment['settlementStatus'],
  returnedIndex = -1,
): Shipment[] {
  return codsMinor.map((cod, i) => {
    const delivered = i !== returnedIndex;
    const day = startDay + (i % 7);
    return shipment(
      `${prefix}-${String(2400 + i * 17)}`,
      carrierId,
      settlementId,
      destinations[i % destinations.length],
      delivered ? cod : 0,
      delivered ? Math.round(cod * 0.06) : 0,
      i === 2 ? 3500 : 0,
      `2026-11-${String(day).padStart(2, '0')}`,
      delivered ? 'delivered' : 'returned',
      settlementStatus,
    );
  });
}

export const settlements: Settlement[] = [
  {
    id: 'st-2026-12-bosta',
    ref: 'STL-2026-12-014',
    carrierId: 'bosta',
    periodStart: '2026-12-01',
    periodEnd: '2026-12-07',
    shipments: openShipments,
    compensationMinor: 0,
    expectedAt: '2026-12-09T14:00:00',
    status: 'awaiting',
    lastSyncAt: '2026-12-08T18:20:00',
    estimated: true,
  },
  {
    id: 'st-2026-11-aramex',
    ref: 'STL-2026-11-027',
    carrierId: 'aramex',
    periodStart: '2026-11-24',
    periodEnd: '2026-11-30',
    shipments: generateShipments(
      'AR',
      'aramex',
      'st-2026-11-aramex',
      24,
      [420000, 187500, 265000, 98000, 310000, 144000, 226000, 355000],
      'settled',
    ),
    compensationMinor: 0,
    expectedAt: '2026-12-01T12:00:00',
    actualAt: '2026-12-01T16:35:00',
    status: 'settled',
    lastSyncAt: '2026-12-01T16:35:00',
    estimated: false,
    bankReceipt: 'NBE-2026-12-8841',
  },
  {
    id: 'st-2026-11-mylerz',
    ref: 'STL-2026-11-019',
    carrierId: 'mylerz',
    periodStart: '2026-11-17',
    periodEnd: '2026-11-23',
    shipments: generateShipments(
      'ML',
      'mylerz',
      'st-2026-11-mylerz',
      17,
      [275000, 132000, 198000, 241000, 164000, 92000],
      'partial',
    ),
    compensationMinor: 12000,
    expectedAt: '2026-12-02T12:00:00',
    actualAt: '2026-12-02T15:10:00',
    status: 'partial',
    lastSyncAt: '2026-12-02T15:10:00',
    estimated: true,
    bankReceipt: 'NBE-2026-12-8790',
  },
  {
    id: 'st-2026-11-shipblu',
    ref: 'STL-2026-11-008',
    carrierId: 'shipblu',
    periodStart: '2026-11-10',
    periodEnd: '2026-11-16',
    shipments: generateShipments(
      'SB',
      'shipblu',
      'st-2026-11-shipblu',
      10,
      [186000, 214000, 149000, 0, 324000],
      'needs_review',
      3,
    ),
    compensationMinor: 0,
    expectedAt: '2026-11-26T12:00:00',
    status: 'late',
    lastSyncAt: '2026-11-30T09:05:00',
    estimated: true,
  },
];

export function settlementTotals(s: Settlement) {
  const gross = s.shipments.reduce((sum, x) => sum + x.codMinor, 0);
  const shipping = s.shipments.reduce((sum, x) => sum + x.shippingFeeMinor, 0);
  const extra = s.shipments.reduce((sum, x) => sum + x.extraFeeMinor, 0);
  const net = gross - shipping - extra + s.compensationMinor;
  return {
    grossMinor: gross,
    shippingFeesMinor: shipping,
    extraFeesMinor: extra,
    compensationMinor: s.compensationMinor,
    netMinor: net,
    shipmentCount: s.shipments.length,
  };
}

export const openSettlement = settlements[0];
export const openTotals = settlementTotals(openSettlement);

export const wallet: WalletSummary = {
  currency: 'EGP',
  postedBalanceMinor: 513669,
  availableBalanceMinor: 341250,
  reservedBalanceMinor: 75600,
  holdsMinor: 96819,
  processingPayoutMinor: 75600,
  pendingSettlementMinor: openTotals.netMinor,
  estimatedUpcomingBalanceMinor: 513669 + 2414800 - 144888 - 11683,
  nextSettlementAt: '2026-12-09T14:00:00',
  nextSettlementAmountMinor: openTotals.netMinor,
  nextPayoutAt: '2026-12-09T14:00:00',
  nextPayoutAmountMinor: 338750,
  calculatedAt: '2026-12-09T09:40:00',
};

export const upcomingBreakdown: UpcomingBreakdown = {
  currentBalanceMinor: wallet.postedBalanceMinor,
  expectedCodMinor: 2414800,
  shippingFeesMinor: 144888,
  pickupFeesMinor: 0,
  returnFeesMinor: 0,
  compensationMinor: 0,
  otherAdjustmentsMinor: -11683,
  reservationsMinor: 0,
  estimatedFinalMinor: wallet.estimatedUpcomingBalanceMinor,
};

function activity(input: Omit<FinancialActivity, 'balanceBeforeMinor' | 'balanceAfterMinor'>): FinancialActivity {
  return { ...input };
}

const rawActivities: FinancialActivity[] = [
  activity({
    id: 'act-98420',
    type: 'payment_processing_fee',
    ref: 'TX-98420',
    createdAt: '2026-12-08T17:10:00',
    paymentProvider: 'Paymob',
    grossMinor: 0,
    feesMinor: 3450,
    netMinor: -3450,
    balanceImpactMinor: -3450,
    status: 'settled',
    isEstimated: false,
    entries: [{ id: 'e1', labelKey: 'entry.payment_processing_fee', amountMinor: -3450 }],
  }),
  activity({
    id: 'act-98405',
    type: 'subscription_fee',
    ref: 'SUB-2026-1208',
    createdAt: '2026-12-08T14:30:00',
    grossMinor: 0,
    feesMinor: 29900,
    netMinor: -29900,
    balanceImpactMinor: -29900,
    status: 'settled',
    isEstimated: false,
    entries: [{ id: 'e1', labelKey: 'entry.subscription_fee', amountMinor: -29900 }],
  }),
  activity({
    id: 'act-98372',
    type: 'refund',
    ref: 'TX-98372',
    createdAt: '2026-12-07T10:10:00',
    shipmentId: 'BS-11820390',
    carrierId: 'bosta',
    grossMinor: 45000,
    feesMinor: 0,
    netMinor: 45000,
    balanceImpactMinor: 45000,
    status: 'reversed',
    isEstimated: false,
    reversalOf: 'act-98371',
    reasonKey: 'reason.refund_reversal',
    entries: [{ id: 'e1', labelKey: 'entry.refund', amountMinor: 45000 }],
  }),
  activity({
    id: 'act-98412',
    type: 'cod_collection',
    ref: 'TX-98412',
    createdAt: '2026-12-08T15:42:00',
    shipmentId: 'BS-11820437',
    orderId: 'ORD-55841',
    carrierId: 'bosta',
    settlementId: 'st-2026-12-bosta',
    grossMinor: 159500,
    feesMinor: 9500,
    netMinor: 150000,
    balanceImpactMinor: 150000,
    status: 'settled',
    isEstimated: false,
    entries: [
      { id: 'e1', labelKey: 'entry.cod', amountMinor: 159500 },
      { id: 'e2', labelKey: 'entry.shipping_fee', amountMinor: -9500 },
    ],
  }),
  activity({
    id: 'act-98403',
    type: 'shipping_fee',
    ref: 'TX-98403',
    createdAt: '2026-12-08T14:04:00',
    shipmentId: 'BS-11820440',
    carrierId: 'bosta',
    settlementId: 'st-2026-12-bosta',
    grossMinor: 0,
    feesMinor: 24720,
    netMinor: 0,
    balanceImpactMinor: 0,
    status: 'settled',
    isEstimated: false,
    entries: [
      { id: 'e1', labelKey: 'entry.shipping_fee', amountMinor: -24720, noteKey: 'entry.previously_paid' },
    ],
  }),
  activity({
    id: 'act-98401',
    type: 'cod_collection',
    ref: 'TX-98401',
    createdAt: '2026-12-08T12:18:00',
    shipmentId: 'BS-11820438',
    orderId: 'ORD-55822',
    carrierId: 'bosta',
    settlementId: 'st-2026-12-bosta',
    grossMinor: 248000,
    feesMinor: 19063,
    netMinor: 228937,
    balanceImpactMinor: 228937,
    status: 'settled',
    isEstimated: false,
    entries: [
      { id: 'e1', labelKey: 'entry.cod', amountMinor: 248000 },
      { id: 'e2', labelKey: 'entry.shipping_fee', amountMinor: -14880 },
      { id: 'e3', labelKey: 'entry.extra_fee', amountMinor: -4183 },
    ],
  }),
  activity({
    id: 'act-98388',
    type: 'compensation',
    ref: 'TX-98388',
    createdAt: '2026-12-08T10:12:00',
    shipmentId: 'BS-11820441',
    carrierId: 'bosta',
    settlementId: 'st-2026-12-bosta',
    grossMinor: 12000,
    feesMinor: 0,
    netMinor: 12000,
    balanceImpactMinor: 12000,
    status: 'settled',
    isEstimated: false,
    entries: [{ id: 'e1', labelKey: 'entry.compensation', amountMinor: 12000 }],
  }),
  activity({
    id: 'act-98374',
    type: 'bank_transfer',
    ref: 'PO-2026-1201',
    createdAt: '2026-12-07T11:05:00',
    payoutId: 'PO-2026-1201',
    grossMinor: 500000,
    feesMinor: 2500,
    netMinor: -497500,
    balanceImpactMinor: -502500,
    status: 'settled',
    isEstimated: false,
    entries: [
      { id: 'e1', labelKey: 'entry.bank_transfer', amountMinor: -500000 },
      { id: 'e2', labelKey: 'entry.transfer_fee', amountMinor: -2500 },
    ],
  }),
  activity({
    id: 'act-98371',
    type: 'refund',
    ref: 'TX-98371',
    createdAt: '2026-12-07T09:20:00',
    shipmentId: 'BS-11820390',
    carrierId: 'bosta',
    grossMinor: 45000,
    feesMinor: 0,
    netMinor: -45000,
    balanceImpactMinor: -45000,
    status: 'settled',
    isEstimated: false,
    entries: [{ id: 'e1', labelKey: 'entry.refund', amountMinor: -45000 }],
  }),
  activity({
    id: 'act-98360',
    type: 'topup',
    ref: 'TX-98360',
    createdAt: '2026-12-06T13:30:00',
    grossMinor: 500000,
    feesMinor: 0,
    netMinor: 500000,
    balanceImpactMinor: 500000,
    status: 'settled',
    isEstimated: false,
    entries: [{ id: 'e1', labelKey: 'entry.topup', amountMinor: 500000 }],
  }),
  activity({
    id: 'act-98366',
    type: 'marketplace_fee',
    ref: 'TX-98366',
    createdAt: '2026-12-05T10:00:00',
    grossMinor: 0,
    feesMinor: 14900,
    netMinor: -14900,
    balanceImpactMinor: -14900,
    status: 'settled',
    isEstimated: false,
    entries: [{ id: 'e1', labelKey: 'entry.marketplace_fee', amountMinor: -14900 }],
  }),
  activity({
    id: 'act-98340',
    type: 'payment_processing_fee',
    ref: 'TX-98340',
    createdAt: '2026-12-03T09:30:00',
    paymentProvider: 'Fawry',
    grossMinor: 0,
    feesMinor: 1250,
    netMinor: -1250,
    balanceImpactMinor: -1250,
    status: 'settled',
    isEstimated: false,
    entries: [{ id: 'e1', labelKey: 'entry.payment_processing_fee', amountMinor: -1250 }],
  }),
  activity({
    id: 'act-98344',
    type: 'pickup_fee',
    ref: 'TX-98344',
    createdAt: '2026-12-04T17:10:00',
    shipmentId: 'BS-11820422',
    carrierId: 'bosta',
    grossMinor: 0,
    feesMinor: 3000,
    netMinor: -3000,
    balanceImpactMinor: -3000,
    status: 'settled',
    isEstimated: false,
    entries: [{ id: 'e1', labelKey: 'entry.pickup_fee', amountMinor: -3000 }],
  }),
  activity({
    id: 'act-98310',
    type: 'carrier_settlement',
    ref: 'TX-98310',
    createdAt: '2026-11-28T16:00:00',
    carrierId: 'aramex',
    settlementId: 'st-2026-11-aramex',
    grossMinor: 74500,
    feesMinor: 0,
    netMinor: 74500,
    balanceImpactMinor: 74500,
    status: 'settled',
    isEstimated: false,
    entries: [{ id: 'e1', labelKey: 'entry.carrier_settlement', amountMinor: 74500 }],
  }),
  activity({
    id: 'act-98308',
    type: 'adjustment',
    ref: 'TX-98308',
    createdAt: '2026-11-28T10:30:00',
    grossMinor: 8550,
    feesMinor: 0,
    netMinor: 8550,
    balanceImpactMinor: 8550,
    status: 'settled',
    isEstimated: false,
    reasonKey: 'reason.fee_correction',
    entries: [{ id: 'e1', labelKey: 'entry.adjustment', amountMinor: 8550 }],
  }),
  activity({
    id: 'act-98297',
    type: 'return_fee',
    ref: 'TX-98297',
    createdAt: '2026-11-27T12:45:00',
    shipmentId: 'BS-11820388',
    carrierId: 'bosta',
    grossMinor: 0,
    feesMinor: 4500,
    netMinor: -4500,
    balanceImpactMinor: -4500,
    status: 'settled',
    isEstimated: false,
    entries: [{ id: 'e1', labelKey: 'entry.return_fee', amountMinor: -4500 }],
  }),
  activity({
    id: 'act-98290',
    type: 'shipping_fee',
    ref: 'TX-98290',
    createdAt: '2026-11-26T09:15:00',
    shipmentId: 'BS-11820390',
    carrierId: 'bosta',
    grossMinor: 0,
    feesMinor: 10770,
    netMinor: 0,
    balanceImpactMinor: 0,
    status: 'settled',
    isEstimated: false,
    entries: [
      { id: 'e1', labelKey: 'entry.shipping_fee', amountMinor: -10770, noteKey: 'entry.previously_paid' },
    ],
  }),
  activity({
    id: 'act-98281',
    type: 'transfer_fee',
    ref: 'TX-98281',
    createdAt: '2026-11-25T14:25:00',
    payoutId: 'PO-2026-1150',
    grossMinor: 0,
    feesMinor: 2500,
    netMinor: -2500,
    balanceImpactMinor: -2500,
    status: 'settled',
    isEstimated: false,
    entries: [{ id: 'e1', labelKey: 'entry.transfer_fee', amountMinor: -2500 }],
  }),
  activity({
    id: 'act-98240',
    type: 'cod_collection',
    ref: 'TX-98240',
    createdAt: '2026-11-24T11:50:00',
    shipmentId: 'BS-11820374',
    orderId: 'ORD-55402',
    carrierId: 'bosta',
    settlementId: 'st-2026-11-aramex',
    grossMinor: 124000,
    feesMinor: 7440,
    netMinor: 116560,
    balanceImpactMinor: 0,
    status: 'estimated',
    isEstimated: true,
    entries: [
      { id: 'e1', labelKey: 'entry.cod', amountMinor: 124000 },
      { id: 'e2', labelKey: 'entry.shipping_fee', amountMinor: -7440 },
    ],
  }),
];

// Derive running balance before/after from the authoritative posted balance.
const postedActivities = rawActivities
  .filter((a) => !a.isEstimated && a.status !== 'failed')
  .slice()
  .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

const totalImpact = postedActivities.reduce((sum, a) => sum + a.balanceImpactMinor, 0);
let running = wallet.postedBalanceMinor - totalImpact;
const balanceByActivity = new Map<string, { before: number; after: number }>();
for (const a of postedActivities) {
  const before = running;
  running += a.balanceImpactMinor;
  balanceByActivity.set(a.id, { before, after: running });
}

export const activities: FinancialActivity[] = rawActivities
  .map((a) => {
    const bal = balanceByActivity.get(a.id);
    return bal ? { ...a, balanceBeforeMinor: bal.before, balanceAfterMinor: bal.after } : a;
  })
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const payouts: Payout[] = [
  {
    id: 'payout-1209',
    ref: 'PO-2026-1209',
    amountMinor: 75600,
    feeMinor: 2500,
    netMinor: 73100,
    methodAr: 'البنك الأهلي المصري ••4821',
    methodEn: 'NBE ••4821',
    status: 'reviewing',
    requestedAt: '2026-12-08T17:40:00',
  },
  {
    id: 'payout-1201',
    ref: 'PO-2026-1201',
    amountMinor: 500000,
    feeMinor: 2500,
    netMinor: 497500,
    methodAr: 'البنك الأهلي المصري ••4821',
    methodEn: 'NBE ••4821',
    status: 'transferred',
    requestedAt: '2026-12-07T11:05:00',
    completedAt: '2026-12-08T09:20:00',
    bankRef: 'NBE-88420155',
  },
  {
    id: 'payout-1150',
    ref: 'PO-2026-1150',
    amountMinor: 120000,
    feeMinor: 2500,
    netMinor: 117500,
    methodAr: 'البنك الأهلي المصري ••4821',
    methodEn: 'NBE ••4821',
    status: 'failed',
    requestedAt: '2026-11-30T13:10:00',
    bankRef: 'NBE-88390112',
    failureReasonKey: 'payout.fail.bank_rejected',
  },
];

export const invoices: Invoice[] = [
  {
    id: 'inv-2026-11',
    ref: 'INV-2026-11-0041',
    periodAr: 'نوفمبر 2026',
    periodEn: 'November 2026',
    issuedAt: '2026-12-01',
    amountMinor: 1289400,
    status: 'available',
  },
  {
    id: 'inv-2026-10',
    ref: 'INV-2026-10-0039',
    periodAr: 'أكتوبر 2026',
    periodEn: 'October 2026',
    issuedAt: '2026-11-01',
    amountMinor: 1672350,
    status: 'available',
  },
  {
    id: 'inv-2026-09',
    ref: 'INV-2026-09-0034',
    periodAr: 'سبتمبر 2026',
    periodEn: 'September 2026',
    issuedAt: '2026-10-01',
    amountMinor: 984600,
    status: 'available',
  },
];

export const payoutPolicy = {
  feeMinor: 2500,
  scheduleAr: 'كل أربعاء، 2:00 مساءً',
  scheduleEn: 'Every Wednesday, 2:00 PM',
  destinationAr: 'البنك الأهلي المصري ••4821',
  destinationEn: 'NBE ••4821',
};

export function getSettlement(id: string): Settlement | undefined {
  return settlements.find((s) => s.id === id);
}

export function getActivity(id: string): FinancialActivity | undefined {
  return activities.find((a) => a.id === id);
}

export function getPayout(id: string): Payout | undefined {
  return payouts.find((p) => p.id === id);
}

export const activityStatusTone: Record<ActivityStatus, 'neutral' | 'pending' | 'pos' | 'neg'> = {
  settled: 'neutral',
  pending: 'pending',
  estimated: 'pending',
  processing: 'pending',
  failed: 'neg',
  reversed: 'neg',
};

const debitTypes = new Set<string>([
  'shipping_fee',
  'pickup_fee',
  'return_fee',
  'transfer_fee',
  'bank_transfer',
  'refund',
  'subscription_fee',
  'marketplace_fee',
  'payment_processing_fee',
]);

/**
 * Transaction direction is a property of the financial entry itself and is
 * independent from the settlement status shown alongside it.
 */
export function activityDirection(activity: FinancialActivity): 'credit' | 'debit' {
  if (activity.balanceImpactMinor > 0) return 'credit';
  if (activity.balanceImpactMinor < 0) return 'debit';
  if (activity.netMinor > 0) return 'credit';
  if (activity.netMinor < 0) return 'debit';
  return debitTypes.has(activity.type) ? 'debit' : 'credit';
}

export function activitySettlementStatus(activity: FinancialActivity) {
  if (!activity.settlementId) return null;
  return getSettlement(activity.settlementId)?.status ?? null;
}

export const paymentProviders = Array.from(
  new Set(activities.map((activity) => activity.paymentProvider).filter(Boolean)),
) as string[];
