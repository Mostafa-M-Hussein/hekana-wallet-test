import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocale } from '../app/LocaleContext';
import { useWallet } from '../app/WalletContext';
import { TransactionDrawer } from '../components/TransactionDrawer';
import {
  activities,
  activityDirection,
  activitySettlementStatus,
  carrierList,
  paymentProviders,
  wallet,
} from '../lib/data';
import { downloadCsv, formatDate, formatMinor } from '../lib/format';
import type { ActivityStatus, ActivityType, SettlementStatus } from '../lib/types';
import { EmptyState, StatusBadge } from '../ui/Bits';
import { Icon, type IconName } from '../ui/Icon';
import { Money } from '../ui/Money';

const typeIcon: Record<string, IconName> = {
  cod_collection: 'receipt',
  shipping_fee: 'truck',
  pickup_fee: 'truck',
  return_fee: 'truck',
  compensation: 'alert',
  refund: 'arrowLeftRight',
  topup: 'plus',
  bank_transfer: 'bank',
  transfer_fee: 'transfer',
  carrier_settlement: 'settlements',
  adjustment: 'settings',
  subscription_fee: 'invoices',
  marketplace_fee: 'settlements',
  payment_processing_fee: 'transactions',
};

type SortKey = 'createdAt' | 'amount' | 'balance';
type Period = 'all' | 'current' | 'previous' | 'last3' | 'custom';
type Direction = 'all' | 'credit' | 'debit';

interface ColumnVisibility {
  reference: boolean;
  datetime: boolean;
  balance: boolean;
  settlement: boolean;
}

const isoDay = (date: Date) => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

function periodRange(period: Period, base: Date, from: string, to: string): [string, string] | null {
  if (period === 'all') return null;
  if (period === 'custom') return [from || '0000-01-01', to || '9999-12-31'];
  if (period === 'current') {
    return [
      isoDay(new Date(base.getFullYear(), base.getMonth(), 1)),
      isoDay(new Date(base.getFullYear(), base.getMonth() + 1, 0)),
    ];
  }
  if (period === 'previous') {
    return [
      isoDay(new Date(base.getFullYear(), base.getMonth() - 1, 1)),
      isoDay(new Date(base.getFullYear(), base.getMonth(), 0)),
    ];
  }
  return [
    isoDay(new Date(base.getFullYear(), base.getMonth() - 2, 1)),
    isoDay(base),
  ];
}

function referenceOf(activity: {
  shipmentId?: string;
  orderId?: string;
  payoutId?: string;
}): string {
  return activity.shipmentId ?? activity.orderId ?? activity.payoutId ?? '—';
}

function DirectionMark({ direction, size = 28 }: { direction: 'credit' | 'debit'; size?: number }) {
  const { t } = useLocale();
  return (
    <span
      className={`dir-mark is-${direction}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={direction === 'credit' ? t('tx.direction.creditAria') : t('tx.direction.debitAria')}
      title={direction === 'credit' ? t('tx.direction.creditHint') : t('tx.direction.debitHint')}
    >
      <Icon name={direction === 'credit' ? 'plus' : 'minus'} size={size > 30 ? 17 : 14} />
    </span>
  );
}

function SortButton({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  activeKey: SortKey;
  direction: 'asc' | 'desc';
  onSort: (key: SortKey) => void;
}) {
  const { t } = useLocale();
  const active = activeKey === sortKey;
  return (
    <button
      type="button"
      className={`th-sort ${active ? 'is-active' : ''}`}
      onClick={() => onSort(sortKey)}
      aria-label={active && direction === 'asc' ? t('tx.sortDesc') : t('tx.sortAsc')}
    >
      {label}
      <Icon
        name="chevron"
        size={10}
        style={{
          transform: active
            ? direction === 'asc'
              ? 'rotate(-90deg)'
              : 'rotate(90deg)'
            : 'rotate(90deg)',
          opacity: active ? 0.9 : 0.3,
        }}
      />
    </button>
  );
}

class LedgerErrorBoundary extends Component<
  { children: ReactNode; title: string; body: string; retry: string },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="ledger-state">
          <span className="state-ico is-error">
            <Icon name="alert" size={20} />
          </span>
          <b>{this.props.title}</b>
          <p>{this.props.body}</p>
          <button type="button" className="btn btn-sm" onClick={() => this.setState({ failed: false })}>
            {this.props.retry}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function LedgerSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="ledger-skeleton" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div className="skeleton-row" key={index}>
          <span className="skeleton-block" style={{ width: 28, height: 28, borderRadius: 8 }} />
          <span className="skeleton-lines">
            <span className="skeleton-block" style={{ width: '42%', height: 9 }} />
            <span className="skeleton-block" style={{ width: '26%', height: 8 }} />
          </span>
          <span className="skeleton-block" style={{ width: 74, height: 9 }} />
          <span className="skeleton-block" style={{ width: 88, height: 9 }} />
          <span className="skeleton-block" style={{ width: 60, height: 9 }} />
        </div>
      ))}
    </div>
  );
}

export function TransactionsPage() {
  const { t, locale } = useLocale();
  const { availableMinor } = useWallet();
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<Period>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [type, setType] = useState('all');
  const [direction, setDirection] = useState<Direction>('all');
  const [settlement, setSettlement] = useState('all');
  const [carrier, setCarrier] = useState('all');
  const [provider, setProvider] = useState('all');
  const [sortKey, setSortKey] = useState<SortKey>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [density, setDensity] = useState<'compact' | 'comfortable'>('comfortable');
  const [columns, setColumns] = useState<ColumnVisibility>({
    reference: true,
    datetime: true,
    balance: true,
    settlement: true,
  });
  const [columnsOpen, setColumnsOpen] = useState(false);
  const columnsRef = useRef<HTMLDivElement>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 420);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!columnsOpen) return;
    const onDown = (event: MouseEvent) => {
      if (columnsRef.current && !columnsRef.current.contains(event.target as Node)) setColumnsOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setColumnsOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [columnsOpen]);

  useEffect(() => {
    setPage(1);
  }, [search, period, fromDate, toDate, type, direction, settlement, carrier, provider, pageSize]);

  const types = useMemo(() => Array.from(new Set(activities.map((a) => a.type))) as ActivityType[], []);
  const settlementStatuses = useMemo(
    () =>
      Array.from(new Set(activities.map((a) => activitySettlementStatus(a)).filter(Boolean))) as SettlementStatus[],
    [],
  );

  const range = periodRange(period, new Date(wallet.calculatedAt), fromDate, toDate);

  const filtered = useMemo(() => {
    return activities.filter((activity) => {
      if (type !== 'all' && activity.type !== type) return false;
      if (direction !== 'all' && activityDirection(activity) !== direction) return false;
      if (carrier !== 'all' && activity.carrierId !== carrier) return false;
      if (provider !== 'all' && activity.paymentProvider !== provider) return false;
      if (settlement !== 'all' && activitySettlementStatus(activity) !== settlement) return false;
      if (range) {
        const day = activity.createdAt.slice(0, 10);
        if (day < range[0] || day > range[1]) return false;
      }
      if (search.trim()) {
        const carrierName = activity.carrierId
          ? carrierList.find((item) => item.id === activity.carrierId)?.nameAr
          : '';
        const haystack = [
          activity.ref,
          activity.shipmentId ?? '',
          activity.orderId ?? '',
          activity.settlementId ?? '',
          activity.paymentProvider ?? '',
          carrierName ?? '',
          t(`act.${activity.type}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(search.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [type, direction, carrier, provider, settlement, range?.[0], range?.[1], search, t]);

  const sorted = useMemo(() => {
    const list = filtered.slice();
    list.sort((a, b) => {
      let diff = 0;
      if (sortKey === 'createdAt') diff = a.createdAt.localeCompare(b.createdAt);
      else if (sortKey === 'amount') diff = a.netMinor - b.netMinor;
      else diff = (a.balanceAfterMinor ?? Number.NEGATIVE_INFINITY) - (b.balanceAfterMinor ?? Number.NEGATIVE_INFINITY);
      return sortDir === 'asc' ? diff : -diff;
    });
    return list;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const posted = activities.filter((activity) => !activity.isEstimated && activity.status !== 'failed');
  const incomingMinor = posted
    .filter((activity) => activity.balanceImpactMinor > 0)
    .reduce((sum, activity) => sum + activity.balanceImpactMinor, 0);
  const deductionsMinor = posted
    .filter((activity) => activity.balanceImpactMinor < 0)
    .reduce((sum, activity) => sum + Math.abs(activity.balanceImpactMinor), 0);

  const settlementLabel = (status: SettlementStatus) => t(`settle.${status}`);

  const chips: Array<{ key: string; label: string; clear: () => void }> = [];
  if (search.trim()) {
    chips.push({
      key: 'search',
      label: `${t('common.search')}: ${search.trim()}`,
      clear: () => setSearch(''),
    });
  }
  if (period !== 'all') {
    const label =
      period === 'custom'
        ? `${t('tx.period.custom')} ${fromDate || '…'} – ${toDate || '…'}`
        : t(`tx.period.${period}`);
    chips.push({
      key: 'period',
      label,
      clear: () => {
        setPeriod('all');
        setFromDate('');
        setToDate('');
      },
    });
  }
  if (type !== 'all') {
    chips.push({ key: 'type', label: t(`act.${type as ActivityType}`), clear: () => setType('all') });
  }
  if (direction !== 'all') {
    chips.push({
      key: 'direction',
      label: t(`tx.direction.${direction}`),
      clear: () => setDirection('all'),
    });
  }
  if (settlement !== 'all') {
    chips.push({
      key: 'settlement',
      label: settlementLabel(settlement as SettlementStatus),
      clear: () => setSettlement('all'),
    });
  }
  if (carrier !== 'all') {
    const item = carrierList.find((entry) => entry.id === carrier);
    chips.push({
      key: 'carrier',
      label: locale === 'ar' ? item?.nameAr ?? carrier : item?.nameEn ?? carrier,
      clear: () => setCarrier('all'),
    });
  }
  if (provider !== 'all') {
    chips.push({ key: 'provider', label: provider, clear: () => setProvider('all') });
  }

  const resetAll = () => {
    setSearch('');
    setPeriod('all');
    setFromDate('');
    setToDate('');
    setType('all');
    setDirection('all');
    setSettlement('all');
    setCarrier('all');
    setProvider('all');
    setPage(1);
  };

  const onSort = (key: SortKey) => {
    if (key === sortKey) setSortDir((value) => (value === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir(key === 'createdAt' ? 'desc' : 'desc');
    }
  };

  const exportCsv = () => {
    if (exporting) return;
    setExporting(true);
    window.setTimeout(() => {
      const rows: Array<Array<string | number>> = [
        [
          t('tx.table.type'),
          t('tx.table.id'),
          t('tx.table.description'),
          t('tx.table.reference'),
          t('tx.table.datetime'),
          t('tx.table.amount'),
          t('tx.table.balance'),
          t('tx.table.settlement'),
          t('tx.detail.status'),
        ],
        ...sorted.map((activity) => [
          t(`tx.direction.${activityDirection(activity)}`),
          activity.ref,
          t(`act.${activity.type}`),
          referenceOf(activity),
          activity.createdAt,
          formatMinor(activity.netMinor, { sign: activity.netMinor > 0 ? 'always' : 'auto' }),
          activity.balanceAfterMinor !== undefined ? formatMinor(activity.balanceAfterMinor) : '—',
          activitySettlementStatus(activity) ? settlementLabel(activitySettlementStatus(activity)!) : '—',
          t(`actStatus.${activity.status}`),
        ]),
      ];
      downloadCsv('hekana-transactions.csv', rows);
      setExporting(false);
    }, 420);
  };

  const minHeightClass = density === 'compact' ? 'table-compact' : 'table-comfortable';

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">{t('tx.title')}</h1>
          <p className="page-sub">{t('tx.subtitle')}</p>
        </div>
      </div>

      <section className="ledger-summary" aria-label={t('tx.summary.note')}>
        <div className="ledger-summary-cell">
          <div className="summary-k">
            {t('tx.summary.available')}
            <Icon name="info" size={12} className="summary-info" aria-label={t('tx.availableHint')} />
          </div>
          <Money minor={availableMinor} tone="neutral" size="lg" />
        </div>
        <div className="ledger-summary-cell">
          <div className="summary-k">{t('tx.summary.pending')}</div>
          <Money minor={wallet.pendingSettlementMinor} tone="pending" size="lg" />
        </div>
        <div className="ledger-summary-cell">
          <div className="summary-k">{t('tx.summary.incoming')}</div>
          <Money minor={incomingMinor} tone="in" size="lg" showSign />
        </div>
        <div className="ledger-summary-cell">
          <div className="summary-k">{t('tx.summary.deductions')}</div>
          <Money minor={-deductionsMinor} tone="out" size="lg" />
        </div>
      </section>
      <p className="ledger-summary-note">
        <Icon name="info" size={12} />
        {t('tx.summary.note')} {t('tx.ledgerNote')}
      </p>

      <section className="card ledger-toolbar">
        <div className="ledger-filters">
          <div className="search-wrap ledger-search">
            <Icon name="search" size={14} />
            <input
              className="input input-sm"
              placeholder={t('tx.searchPlaceholder')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label={t('common.search')}
            />
          </div>
          <select
            className="select input-sm"
            value={period}
            onChange={(event) => setPeriod(event.target.value as Period)}
            aria-label={t('tx.filterPeriod')}
          >
            <option value="all">{t('tx.filterPeriod')}: {t('tx.period.all')}</option>
            <option value="current">{t('tx.period.current')}</option>
            <option value="previous">{t('tx.period.previous')}</option>
            <option value="last3">{t('tx.period.last3')}</option>
            <option value="custom">{t('tx.period.custom')}</option>
          </select>
          {period === 'custom' && (
            <div className="date-range">
              <input
                type="date"
                className="input input-sm"
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
                aria-label={t('tx.dateFrom')}
              />
              <span>–</span>
              <input
                type="date"
                className="input input-sm"
                value={toDate}
                onChange={(event) => setToDate(event.target.value)}
                aria-label={t('tx.dateTo')}
              />
            </div>
          )}
          <select
            className="select input-sm"
            value={type}
            onChange={(event) => setType(event.target.value)}
            aria-label={t('tx.filterType')}
          >
            <option value="all">{t('tx.filterType')}: {t('common.all')}</option>
            {types.map((item) => (
              <option key={item} value={item}>
                {t(`act.${item}`)}
              </option>
            ))}
          </select>
          <select
            className="select input-sm"
            value={direction}
            onChange={(event) => setDirection(event.target.value as Direction)}
            aria-label={t('tx.filterDirection')}
          >
            <option value="all">{t('tx.filterDirection')}: {t('common.all')}</option>
            <option value="credit">{t('tx.direction.credit')}</option>
            <option value="debit">{t('tx.direction.debit')}</option>
          </select>
          <select
            className="select input-sm"
            value={settlement}
            onChange={(event) => setSettlement(event.target.value)}
            aria-label={t('tx.table.settlement')}
          >
            <option value="all">{t('tx.table.settlement')}: {t('common.all')}</option>
            {settlementStatuses.map((item) => (
              <option key={item} value={item}>
                {settlementLabel(item)}
              </option>
            ))}
          </select>
          <select
            className="select input-sm"
            value={carrier}
            onChange={(event) => setCarrier(event.target.value)}
            aria-label={t('tx.filterCarrier')}
          >
            <option value="all">{t('tx.filterCarrier')}: {t('common.all')}</option>
            {carrierList.map((item) => (
              <option key={item.id} value={item.id}>
                {locale === 'ar' ? item.nameAr : item.nameEn}
              </option>
            ))}
          </select>
          {paymentProviders.length > 0 && (
            <select
              className="select input-sm"
              value={provider}
              onChange={(event) => setProvider(event.target.value)}
              aria-label={t('tx.filterProvider')}
            >
              <option value="all">{t('tx.filterProvider')}: {t('common.all')}</option>
              {paymentProviders.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          )}
          <button type="button" className="btn btn-ghost btn-sm ledger-reset" onClick={resetAll}>
            <Icon name="close" size={12} />
            {t('tx.reset')}
          </button>
        </div>

        {chips.length > 0 && (
          <div className="active-filters">
            <span className="active-filters-label">{t('tx.activeFilters')}:</span>
            {chips.map((chip) => (
              <span className="filter-chip" key={chip.key}>
                {chip.label}
                <button type="button" onClick={chip.clear} aria-label={`${t('tx.removeFilter')} ${chip.label}`}>
                  <Icon name="close" size={10} />
                </button>
              </span>
            ))}
            <button type="button" className="link-muted active-clear" onClick={resetAll}>
              {t('tx.clearAll')}
            </button>
          </div>
        )}
      </section>

      <section className="card ledger-card">
        <div className="card-head ledger-card-head">
          <div>
            <div className="card-title">{t('tx.table.description')}</div>
            <div className="card-hint">{t('tx.resultsCount', { n: sorted.length })}</div>
          </div>
          <div className="card-head-actions">
            <div className="density-switch" role="group" aria-label={t('tx.density')}>
              <button
                type="button"
                className={density === 'compact' ? 'is-active' : ''}
                onClick={() => setDensity('compact')}
                aria-pressed={density === 'compact'}
              >
                {t('tx.density.compact')}
              </button>
              <button
                type="button"
                className={density === 'comfortable' ? 'is-active' : ''}
                onClick={() => setDensity('comfortable')}
                aria-pressed={density === 'comfortable'}
              >
                {t('tx.density.comfortable')}
              </button>
            </div>

            <div className="columns-anchor" ref={columnsRef}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setColumnsOpen((value) => !value)}
                aria-expanded={columnsOpen}
              >
                <Icon name="settings" size={12} />
                {t('tx.columns')}
              </button>
              {columnsOpen && (
                <div className="columns-popover" role="dialog" aria-label={t('tx.columns')}>
                  <div className="columns-title">{t('tx.columns')}</div>
                  <p>{t('tx.columnsHint')}</p>
                  {(
                    [
                      ['reference', t('tx.table.reference')],
                      ['datetime', t('tx.table.datetime')],
                      ['balance', t('tx.table.balance')],
                      ['settlement', t('tx.table.settlement')],
                    ] as Array<[keyof ColumnVisibility, string]>
                  ).map(([key, label]) => (
                    <label className="column-check" key={key}>
                      <input
                        type="checkbox"
                        checked={columns[key]}
                        onChange={(event) =>
                          setColumns((current) => ({ ...current, [key]: event.target.checked }))
                        }
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <button type="button" className="btn btn-sm" onClick={exportCsv} disabled={exporting || sorted.length === 0}>
              <Icon name="download" size={12} />
              {exporting ? t('tx.exporting') : t('tx.export')}
            </button>
          </div>
        </div>

        {loading ? (
          <LedgerSkeleton />
        ) : sorted.length === 0 ? (
          <div className="ledger-state">
            <span className="state-ico">
              <Icon name={activities.length === 0 ? 'invoices' : 'search'} size={20} />
            </span>
            <b>{activities.length === 0 ? t('tx.emptyHistory') : t('tx.noResultsTitle')}</b>
            {activities.length > 0 && <p>{t('tx.noResultsBody')}</p>}
            {activities.length > 0 && chips.length > 0 && (
              <button type="button" className="btn btn-sm" onClick={resetAll}>
                {t('tx.reset')}
              </button>
            )}
          </div>
        ) : (
          <LedgerErrorBoundary
            title={t('tx.errorTitle')}
            body={t('tx.errorBody')}
            retry={t('tx.retry')}
          >
            <div className={`table-wrap ledger-table-wrap ${minHeightClass}`}>
              <table className="table ledger-table">
                <thead>
                  <tr>
                    <th className="col-direction">{t('tx.table.type')}</th>
                    <th>{t('tx.table.description')}</th>
                    <th className="col-id">{t('tx.table.id')}</th>
                    {columns.reference && <th className="col-ref">{t('tx.table.reference')}</th>}
                    {columns.datetime && (
                      <th>
                        <SortButton
                          label={t('tx.table.datetime')}
                          sortKey="createdAt"
                          activeKey={sortKey}
                          direction={sortDir}
                          onSort={onSort}
                        />
                      </th>
                    )}
                    <th className="num">
                      <SortButton
                        label={t('tx.table.amount')}
                        sortKey="amount"
                        activeKey={sortKey}
                        direction={sortDir}
                        onSort={onSort}
                      />
                    </th>
                    {columns.balance && (
                      <th className="num">
                        <SortButton
                          label={t('tx.table.balance')}
                          sortKey="balance"
                          activeKey={sortKey}
                          direction={sortDir}
                          onSort={onSort}
                        />
                      </th>
                    )}
                    {columns.settlement && <th>{t('tx.table.settlement')}</th>}
                    <th className="col-actions">{t('tx.table.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((activity) => {
                    const dir = activityDirection(activity);
                    const settlementStatus = activitySettlementStatus(activity);
                    const reference = referenceOf(activity);
                    return (
                      <tr
                        key={activity.id}
                        className="ledger-row"
                        tabIndex={0}
                        onClick={() => setDetailId(activity.id)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setDetailId(activity.id);
                          }
                        }}
                        aria-label={`${t(`act.${activity.type}`)} ${activity.ref}`}
                      >
                        <td className="col-direction">
                          <span className="direction-cell">
                            <DirectionMark direction={dir} />
                            <span className="direction-label">{t(`tx.direction.${dir}`)}</span>
                          </span>
                        </td>
                        <td className="col-description">
                          <span className="ledger-desc">
                            <span className="ledger-icon">
                              <Icon name={typeIcon[activity.type] ?? 'transactions'} size={14} />
                            </span>
                            <span className="ledger-desc-body">
                              <span className="ledger-desc-title">
                                {t(`act.${activity.type}`)}
                                {activity.status !== 'settled' && (
                                  <StatusBadge kind="activity" status={activity.status} />
                                )}
                              </span>
                              <span className="ledger-desc-sub">
                                {activity.isEstimated ? t('common.estimated') : t('tx.table.id') + ' ' + activity.ref}
                                {activity.paymentProvider ? ` · ${activity.paymentProvider}` : ''}
                              </span>
                            </span>
                          </span>
                        </td>
                        <td className="col-id mono">{activity.ref}</td>
                        {columns.reference && (
                          <td className="col-ref mono">{reference}</td>
                        )}
                        {columns.datetime && (
                          <td className="col-date">{formatDate(activity.createdAt, locale, 'datetime')}</td>
                        )}
                        <td className="num col-amount">
                          <Money
                            minor={activity.netMinor}
                            tone={activity.netMinor === 0 ? 'muted' : 'auto'}
                            size="sm"
                            showSign
                            currency={false}
                          />
                        </td>
                        {columns.balance && (
                          <td className="num col-balance">
                            {activity.balanceAfterMinor !== undefined ? (
                              <Money
                                minor={activity.balanceAfterMinor}
                                tone="neutral"
                                size="sm"
                                currency={false}
                              />
                            ) : (
                              <span className="cell-dash">—</span>
                            )}
                          </td>
                        )}
                        {columns.settlement && (
                          <td className="col-settlement">
                            {settlementStatus ? (
                              <StatusBadge kind="settlement" status={settlementStatus} />
                            ) : (
                              <span className="cell-dash">—</span>
                            )}
                          </td>
                        )}
                        <td className="col-actions">
                          <button
                            type="button"
                            className="icon-btn row-action"
                            aria-label={t('tx.viewDetails')}
                            onClick={(event) => {
                              event.stopPropagation();
                              setDetailId(activity.id);
                            }}
                          >
                            <Icon name="eye" size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="ledger-mobile-list">
              {paged.map((activity) => {
                const dir = activityDirection(activity);
                const settlementStatus = activitySettlementStatus(activity);
                return (
                  <button
                    type="button"
                    className="ledger-mobile-row"
                    key={activity.id}
                    onClick={() => setDetailId(activity.id)}
                  >
                    <DirectionMark direction={dir} size={30} />
                    <span className="mobile-body">
                      <span className="mobile-title">
                        {t(`act.${activity.type}`)}
                        {activity.status !== 'settled' && (
                          <StatusBadge kind="activity" status={activity.status} />
                        )}
                      </span>
                      <span className="mobile-sub">
                        <span className="mono">{activity.ref}</span>
                        <span className="dot-sep" />
                        {formatDate(activity.createdAt, locale, 'short')}
                      </span>
                      {settlementStatus && (
                        <span className="mobile-status">
                          <StatusBadge kind="settlement" status={settlementStatus} />
                        </span>
                      )}
                    </span>
                    <span className="mobile-amount">
                      <Money
                        minor={activity.netMinor}
                        tone={activity.netMinor === 0 ? 'muted' : 'auto'}
                        size="md"
                        showSign
                      />
                      <span className="mobile-balance">
                        {t('tx.table.balance')}:{' '}
                        {activity.balanceAfterMinor !== undefined
                          ? formatMinor(activity.balanceAfterMinor)
                          : '—'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="ledger-pagination">
              <span className="pagination-range">
                {t('tx.showingRange', {
                  from: sorted.length === 0 ? 0 : (currentPage - 1) * pageSize + 1,
                  to: Math.min(currentPage * pageSize, sorted.length),
                  total: sorted.length,
                })}
              </span>
              <span className="spacer" />
              <label className="page-size">
                <span>{t('tx.rowsPerPage')}</span>
                <select
                  className="select input-sm"
                  value={pageSize}
                  onChange={(event) => setPageSize(Number(event.target.value))}
                  aria-label={t('tx.rowsPerPage')}
                >
                  {[10, 25, 50].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="page-btn"
                onClick={() => setPage(Math.max(1, currentPage - 1))}
                disabled={currentPage <= 1}
                aria-label={t('common.back')}
              >
                <Icon
                  name="chevron"
                  size={13}
                  style={{ transform: locale === 'ar' ? undefined : 'rotate(180deg)' }}
                />
              </button>
              <span className="mono page-indicator" dir="ltr">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                className="page-btn"
                onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage >= totalPages}
                aria-label={t('common.details')}
              >
                <Icon
                  name="chevron"
                  size={13}
                  style={{ transform: locale === 'ar' ? 'rotate(180deg)' : undefined }}
                />
              </button>
            </div>
          </LedgerErrorBoundary>
        )}
      </section>

      <TransactionDrawer activityId={detailId} onClose={() => setDetailId(null)} />
    </>
  );
}
