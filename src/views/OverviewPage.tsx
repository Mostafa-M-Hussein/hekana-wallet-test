import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '../app/LocaleContext';
import { Link } from '../app/router';
import { useWallet } from '../app/WalletContext';
import { PayoutDialog } from '../components/PayoutDialog';
import { TransactionDrawer } from '../components/TransactionDrawer';
import {
  activities,
  activityDirection,
  payoutPolicy,
  settlements,
  settlementTotals,
  upcomingBreakdown,
  wallet,
} from '../lib/data';
import { currencyLabel, formatDate, formatMinor, isOverdue } from '../lib/format';
import { Icon } from '../ui/Icon';
import { CarrierMark, CarrierName, StatusBadge } from '../ui/Bits';
import { Money } from '../ui/Money';

function BreakdownPopover() {
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const closeTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    const onClick = (event: MouseEvent) => { if (anchorRef.current && !anchorRef.current.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick); };
  }, [open]);

  const scheduleClose = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), 180);
  };
  const cancelClose = () => { if (closeTimer.current) window.clearTimeout(closeTimer.current); };
  const lines = [
    { label: t('overview.currentBalance'), value: upcomingBreakdown.currentBalanceMinor, tone: 'neutral' as const },
    { label: t('overview.expectedIncoming'), value: upcomingBreakdown.expectedCodMinor, tone: 'in' as const },
    { label: t('overview.expectedDeductions'), value: -upcomingBreakdown.shippingFeesMinor, tone: 'out' as const },
    { label: t('overview.otherAdjustments'), value: upcomingBreakdown.otherAdjustmentsMinor, tone: 'auto' as const },
  ];

  return (
    <span className="popover-anchor" ref={anchorRef} onMouseEnter={() => { cancelClose(); setOpen(true); }} onMouseLeave={scheduleClose}>
      <button type="button" className="upcoming-trigger" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(true)} onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setOpen(true); }}>
        {t('overview.viewBreakdown')} <Icon name="chevron" size={11} style={{ transform: 'rotate(90deg)' }} />
      </button>
      {open && (
        <div className="popover" role="dialog" aria-label={t('overview.breakdownTitle')}>
          <div className="popover-title">{t('overview.breakdownTitle')}<span className="est-tag" style={{ marginInlineStart: 'auto' }}>{t('common.estimated')}</span></div>
          {lines.map((line) => <div className="popover-row" key={line.label}><span>{line.label}</span><Money minor={line.value} tone={line.tone} size="sm" showSign={line.value !== upcomingBreakdown.currentBalanceMinor} /></div>)}
          <div className="popover-row is-total"><span>{t('overview.estimatedBalance')}</span><Money minor={upcomingBreakdown.estimatedFinalMinor} tone="neutral" size="lg" /></div>
          <div className="popover-eq">{formatMinor(upcomingBreakdown.currentBalanceMinor)} + {formatMinor(upcomingBreakdown.expectedCodMinor)} − {formatMinor(upcomingBreakdown.shippingFeesMinor)} = {formatMinor(upcomingBreakdown.estimatedFinalMinor)} {currencyLabel(locale)}</div>
          <p className="popover-note">{t('overview.breakdownNote')}</p>
          <div className="popover-foot"><Link to="/finance/settlements/upcoming" className="link-btn" onClick={() => setOpen(false)}>{t('overview.fullBreakdown')}<Icon name="arrow" size={12} style={{ transform: locale === 'ar' ? 'scaleX(-1)' : undefined }} /></Link></div>
        </div>
      )}
    </span>
  );
}

function WalletDistribution({ availableMinor, reservedMinor }: { availableMinor: number; reservedMinor: number }) {
  const { t } = useLocale();
  const unavailableMinor = Math.max(wallet.postedBalanceMinor - availableMinor - reservedMinor, 0);
  const total = Math.max(wallet.postedBalanceMinor, 1);
  const items = [
    { key: 'available', value: availableMinor, label: t('overview.available'), className: 'is-available' },
    { key: 'reserved', value: reservedMinor, label: t('overview.reserved'), className: 'is-reserved' },
    { key: 'unavailable', value: unavailableMinor, label: t('overview.otherUnavailable'), className: 'is-unavailable' },
  ];
  return <div className="wallet-distribution" aria-label={t('overview.distribution')}>
    <div className="distribution-bar" aria-hidden="true">{items.map((item) => <span key={item.key} className={item.className} style={{ width: `${(item.value / total) * 100}%` }} />)}</div>
    <div className="distribution-legend">{items.map((item) => <span key={item.key} className="distribution-item"><span className={`distribution-dot ${item.className}`} /><span>{item.label}</span><Money minor={item.value} tone="neutral" size="sm" /></span>)}</div>
  </div>;
}

function TransferBreakdown({ amountMinor, payoutFeeMinor }: { amountMinor: number; payoutFeeMinor: number }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  return <div className="transfer-breakdown">
    <button type="button" className="link-btn" onClick={() => setOpen((value) => !value)} aria-expanded={open}>{open ? t('overview.hideTransferBreakdown') : t('overview.transferBreakdown')}<Icon name="chevron" size={11} style={{ transform: open ? 'rotate(-90deg)' : 'rotate(90deg)' }} /></button>
    {open && <div className="transfer-breakdown-panel">
      <div className="popover-row"><span>{t('overview.grossTransfer')}</span><Money minor={amountMinor} tone="neutral" size="sm" /></div>
      <div className="popover-row"><span>{t('overview.transferFees')}</span><Money minor={-payoutFeeMinor} tone="out" size="sm" /></div>
      <div className="popover-row is-total"><span>{t('overview.finalTransfer')}</span><Money minor={Math.max(amountMinor - payoutFeeMinor, 0)} tone="neutral" size="md" /></div>
    </div>}
  </div>;
}

function CashFlowChart() {
  const { t, locale } = useLocale();
  const [range, setRange] = useState<'7d' | '30d' | 'month' | 'lastMonth'>('7d');
  const flow = useMemo(() => {
    const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const base = new Date(wallet.calculatedAt);
    const day = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    let start = new Date(day); let end = new Date(day);
    if (range === '7d') start.setDate(day.getDate() - 6);
    if (range === '30d') start.setDate(day.getDate() - 29);
    if (range === 'month') start = new Date(day.getFullYear(), day.getMonth(), 1);
    if (range === 'lastMonth') { start = new Date(day.getFullYear(), day.getMonth() - 1, 1); end = new Date(day.getFullYear(), day.getMonth(), 0); }
    const keys: string[] = [];
    for (const cursor = new Date(start); cursor <= end; cursor.setDate(cursor.getDate() + 1)) keys.push(dateKey(cursor));
    const byDay = new Map(keys.map((key) => [key, { key, incoming: 0, outgoing: 0 }]));
    activities.filter((activity) => !activity.isEstimated && activity.status !== 'failed').forEach((activity) => {
      const bucket = byDay.get(activity.createdAt.slice(0, 10)); if (!bucket) return;
      if (activity.balanceImpactMinor >= 0) bucket.incoming += activity.balanceImpactMinor;
      else bucket.outgoing += Math.abs(activity.balanceImpactMinor);
    });
    const buckets = Array.from(byDay.values());
    return { buckets, max: Math.max(...buckets.map((bucket) => Math.max(bucket.incoming, bucket.outgoing)), 1), incoming: buckets.reduce((sum, bucket) => sum + bucket.incoming, 0), outgoing: buckets.reduce((sum, bucket) => sum + bucket.outgoing, 0) };
  }, [range]);
  const rangeOptions = [['7d', t('overview.last7Days')], ['30d', t('overview.last30Days')], ['month', t('overview.thisMonth')], ['lastMonth', t('overview.lastMonth')]] as const;
  return <section className="card cash-flow-card">
    <div className="card-head cash-flow-head"><div><div className="card-title">{t('overview.cashFlow')}</div><div className="card-hint">{t('overview.cashFlowHint')}</div></div><div className="range-switch" role="group" aria-label={t('overview.cashFlowRange')}>{rangeOptions.map(([value, label]) => <button key={value} type="button" className={range === value ? 'is-active' : ''} onClick={() => setRange(value)}>{label}</button>)}</div></div>
    <div className="cash-flow-summary"><div><span>{t('overview.totalIncoming')}</span><Money minor={flow.incoming} tone="in" size="md" /></div><div><span>{t('overview.totalOutgoing')}</span><Money minor={-flow.outgoing} tone="out" size="md" /></div><div><span>{t('overview.netMovement')}</span><Money minor={flow.incoming - flow.outgoing} tone="auto" size="md" showSign /></div></div>
    <div className="cash-flow-chart" role="img" aria-label={t('overview.cashFlowChartLabel')}><div className="cash-flow-grid" aria-hidden="true"><span /><span /><span /><span /></div><div className="bar-groups">{flow.buckets.map((bucket) => <div className="bar-group" key={bucket.key} title={`${formatDate(bucket.key, locale, 'short')}: ${formatMinor(bucket.incoming)} / ${formatMinor(bucket.outgoing)} ${currencyLabel(locale)}`}><div className="bar-pair"><span className="flow-bar incoming" style={{ height: `${(bucket.incoming / flow.max) * 100}%` }} /><span className="flow-bar outgoing" style={{ height: `${(bucket.outgoing / flow.max) * 100}%` }} /></div><span className="bar-label">{formatDate(bucket.key, locale, 'short')}</span></div>)}</div></div>
    <div className="chart-legend"><span><i className="legend-swatch incoming" />{t('overview.incomingFunds')}</span><span><i className="legend-swatch outgoing" />{t('overview.outgoingFunds')}</span></div>
  </section>;
}

function DirectionIndicator({ amountMinor }: { amountMinor: number }) {
  const direction = amountMinor > 0 ? 'credit' : amountMinor < 0 ? 'debit' : 'zero';
  return <span className={`activity-ico direction-${direction}`} aria-label={direction}><Icon name={direction === 'credit' ? 'plus' : direction === 'debit' ? 'minus' : 'equal'} size={15} /></span>;
}

export function OverviewPage() {
  const { t, locale } = useLocale();
  const { availableMinor, reservedMinor, payouts } = useWallet();
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [walletDetailsOpen, setWalletDetailsOpen] = useState(false);
  const activePayout = payouts.find((payout) => ['submitted', 'reviewing', 'processing'].includes(payout.status));
  const nextPayoutAt = wallet.nextPayoutAt;
  const scheduledDatePassed = Boolean(nextPayoutAt && isOverdue(nextPayoutAt, new Date(wallet.calculatedAt)));
  const payoutStatus = activePayout?.status ?? (scheduledDatePassed ? 'failed' : 'submitted');
  const payoutAmount = activePayout?.amountMinor ?? Math.max(availableMinor - payoutPolicy.feeMinor, 0);
  const payoutDestination = activePayout ? (locale === 'ar' ? activePayout.methodAr : activePayout.methodEn) : (locale === 'ar' ? payoutPolicy.destinationAr : payoutPolicy.destinationEn);
  const heldMinor = settlements.filter((settlement) => settlement.status !== 'settled').reduce((sum, settlement) => sum + settlementTotals(settlement).netMinor, 0);
  const recent = activities.slice(0, 5);
  const unavailableMinor = Math.max(wallet.postedBalanceMinor - availableMinor - reservedMinor, 0);

  return <>
    <div className="page-head"><div><h1 className="page-title">{t('overview.title')}</h1><p className="page-sub">{t('overview.subtitle')}</p></div></div>

    <section className="balance-grid" aria-label={t('overview.title')}>
      <article className="card balance-card is-primary-balance"><div className="balance-label">{t('overview.available')}</div><div className="balance-value"><Money minor={availableMinor} tone="neutral" size="xl" /></div><p className="balance-hint">{availableMinor > 0 ? t('overview.availableHint') : t('overview.noFunds')}</p><div className="balance-foot"><button type="button" className="btn btn-primary btn-sm" onClick={() => setPayoutOpen(true)} disabled={availableMinor <= payoutPolicy.feeMinor}>{t('overview.requestTransfer')}</button><Link to="/finance/transfers" className="link-btn">{t('overview.viewTransferHistory')}</Link></div></article>
      <article className="card balance-card"><div className="balance-label">{t('overview.current')}</div><div className="balance-value"><Money minor={wallet.postedBalanceMinor} tone="neutral" size="xl" /></div><p className="balance-hint">{t('overview.currentHint')}</p><WalletDistribution availableMinor={availableMinor} reservedMinor={reservedMinor} /><div className="balance-foot"><button type="button" className="link-btn" onClick={() => setWalletDetailsOpen((value) => !value)} aria-expanded={walletDetailsOpen}>{walletDetailsOpen ? t('overview.hideDetails') : t('overview.viewDetails')}<Icon name="chevron" size={11} style={{ transform: walletDetailsOpen ? 'rotate(-90deg)' : 'rotate(90deg)' }} /></button></div>{walletDetailsOpen && <div className="balance-detail" role="region" aria-label={t('overview.current')}><div><span>{t('overview.available')}</span><Money minor={availableMinor} tone="neutral" size="sm" /></div><div><span>{t('overview.reserved')}</span><Money minor={reservedMinor} tone="pending" size="sm" /></div><div><span>{t('overview.otherUnavailable')}</span><Money minor={unavailableMinor} tone="muted" size="sm" /></div></div>}</article>
      <article className="card balance-card"><div className="balance-label">{t('overview.upcoming')}<span className="est-tag">{t('common.estimated')}</span></div><div className="balance-value"><Money minor={upcomingBreakdown.estimatedFinalMinor} tone="pending" size="xl" /></div><p className="balance-hint">{t('overview.upcomingHint')}</p><div className="balance-foot"><BreakdownPopover /></div></article>
    </section>

    <section className="card payout-strip" aria-label={t('overview.transferStatus')}><div className="payout-strip-icon"><Icon name="bank" size={17} /></div><div className="payout-strip-body"><div className="payout-strip-block"><div className="payout-strip-kicker">{scheduledDatePassed ? t('overview.currentTransfer') : t('overview.nextPayout')}</div><div className="payout-strip-value"><Money minor={payoutAmount} tone="neutral" size="md" /></div><div className="payout-strip-meta">{nextPayoutAt ? formatDate(nextPayoutAt, locale, 'datetime') : t('overview.noScheduledTransfer')}</div></div><span className="divider-v" aria-hidden="true" /><div className="payout-strip-block"><div className="payout-strip-kicker">{t('overview.destination')}</div><div className="payout-strip-value muted">{payoutDestination}</div><div className="payout-strip-meta">{t('overview.bankTransfer')}</div></div><span className="divider-v" aria-hidden="true" /><div className="payout-strip-block"><div className="payout-strip-kicker">{t('overview.transferStatus')}</div><div className="payout-strip-value"><StatusBadge kind="payout" status={payoutStatus} /></div><div className="payout-strip-meta mono">{activePayout?.ref ?? '—'}</div></div></div><TransferBreakdown amountMinor={payoutAmount} payoutFeeMinor={activePayout?.feeMinor ?? payoutPolicy.feeMinor} /></section>

    <CashFlowChart />

    <div className="overview-cols"><section className="card"><div className="card-head"><div><div className="card-title">{t('overview.recentActivity')}</div><div className="card-hint">{t('tx.groupNote')}</div></div><div className="card-head-actions"><Link to="/finance/transactions" className="link-muted">{t('common.viewAll')}</Link></div></div><div className="activity-list">{recent.map((activity) => <button key={activity.id} type="button" className="activity-row" onClick={() => setDetailId(activity.id)}><DirectionIndicator amountMinor={activity.netMinor} /><span className="activity-body"><span className="activity-title">{t(`act.${activity.type}`)}</span><span className="activity-sub"><span className="mono">{activity.ref}</span>{activity.shipmentId && <><span className="dot" /><span className="mono">{activity.shipmentId}</span></>}<span className="dot" /><span>{formatDate(activity.createdAt, locale, 'short')}</span></span></span><span className="activity-amount"><Money minor={activity.netMinor} tone={activity.netMinor === 0 ? 'muted' : activityDirection(activity) === 'credit' ? 'in' : 'out'} size="md" showSign /><br /><StatusBadge kind="activity" status={activity.status} /></span><Icon name="chevron" size={13} className="activity-chevron" /></button>)}</div></section>
      <section className="card"><div className="card-head"><div><div className="card-title">{t('overview.recentSettlements')}</div><div className="card-hint">{t('overview.fundsHeld')}: <Money minor={heldMinor} tone="neutral" size="sm" currency={false} /></div></div><div className="card-head-actions"><Link to="/finance/settlements" className="link-muted">{t('common.viewAll')}</Link></div></div><div className="settlement-mini">{settlements.slice(0, 3).map((settlement) => { const totals = settlementTotals(settlement); const outstanding = settlement.status === 'settled' ? 0 : totals.netMinor; return <Link key={settlement.id} to={`/finance/settlements/${settlement.id}`} className="settlement-mini-row"><span className="carrier-logo-placeholder" aria-label={t('overview.carrierLogoPlaceholder')}><CarrierMark id={settlement.carrierId} /></span><span className="settlement-mini-body"><span className="settlement-mini-title"><CarrierName id={settlement.carrierId} /><span className="mono settlement-ref">{settlement.ref}</span></span><span className="settlement-mini-sub">{formatDate(settlement.periodStart, locale, 'short')} – {formatDate(settlement.periodEnd, locale, 'short')} · {t('upcoming.shipmentCount')} {totals.shipmentCount}</span></span><span className="settlement-mini-amount"><Money minor={totals.netMinor} tone="neutral" size="sm" /><span className="settlement-mini-outstanding">{outstanding > 0 ? <><span>{t('overview.outstanding')}</span> <Money minor={outstanding} tone="pending" size="sm" /></> : t('overview.fullySettled')}</span><StatusBadge kind="settlement" status={settlement.status} /></span><Icon name="chevron" size={13} className="activity-chevron" /></Link>; })}</div><div className="settlement-note">{t('overview.settlementHistoryNote')}</div></section>
    </div>

    <PayoutDialog open={payoutOpen} onClose={() => setPayoutOpen(false)} /><TransactionDrawer activityId={detailId} onClose={() => setDetailId(null)} />
  </>;
}
