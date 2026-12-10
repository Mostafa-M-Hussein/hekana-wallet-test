import { useMemo, useState } from 'react';
import { useLocale } from '../app/LocaleContext';
import { Link } from '../app/router';
import { carrierList, settlementTotals, settlements } from '../lib/data';
import { formatDate } from '../lib/format';
import { CarrierMark, CarrierName, EmptyState, StatusBadge } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { Money } from '../ui/Money';

export function SettlementsPage() {
  const { t, locale } = useLocale();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  const statuses = useMemo(() => Array.from(new Set(settlements.map((s) => s.status))), []);
  const filtered = settlements.filter((settlement) => {
    if (status !== 'all' && settlement.status !== status) return false;
    if (search.trim()) {
      const carrier = carrierList.find((c) => c.id === settlement.carrierId);
      const haystack = [settlement.ref, carrier?.nameAr, carrier?.nameEn].join(' ').toLowerCase();
      if (!haystack.includes(search.trim().toLowerCase())) return false;
    }
    return true;
  });

  const heldMinor = settlements
    .filter((settlement) => settlement.status !== 'settled')
    .reduce((sum, settlement) => sum + settlementTotals(settlement).netMinor, 0);
  const awaitingCount = settlements.filter((s) => s.status === 'awaiting' || s.status === 'review').length;
  const nextSettlement = settlements.find((s) => s.status === 'awaiting');

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">{t('st.title')}</h1>
          <p className="page-sub">{t('st.subtitle')}</p>
        </div>
      </div>

      <section className="card payout-strip" style={{ marginBottom: 16 }}>
        <div className="payout-strip-icon">
          <Icon name="truck" size={17} />
        </div>
        <div className="payout-strip-body">
          <div className="payout-strip-block">
            <div className="payout-strip-kicker">{t('overview.fundsHeld')}</div>
            <div className="payout-strip-value">
              <Money minor={heldMinor} tone="neutral" size="md" />
            </div>
          </div>
          <span className="divider-v" aria-hidden="true" />
          <div className="payout-strip-block">
            <div className="payout-strip-kicker">{t('st.detail.summary')}</div>
            <div className="payout-strip-value muted">
              {awaitingCount} {t('settle.awaiting')}
            </div>
          </div>
          <span className="divider-v" aria-hidden="true" />
          <div className="payout-strip-block">
            <div className="payout-strip-kicker">{t('overview.nextSettlement')}</div>
            <div className="payout-strip-value muted">
              {nextSettlement ? formatDate(nextSettlement.expectedAt, locale, 'datetime') : '—'}
            </div>
          </div>
        </div>
      </section>

      <div className="filters" style={{ marginBottom: 14 }}>
        <div className="search-wrap" style={{ flex: '1 1 240px', maxWidth: 320 }}>
          <Icon name="search" size={14} />
          <input
            className="input input-sm"
            placeholder={t('st.searchPlaceholder')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={t('common.search')}
          />
        </div>
        <select className="select input-sm" value={status} onChange={(event) => setStatus(event.target.value)} aria-label={t('st.filterStatus')}>
          <option value="all">{t('common.all')} · {t('st.filterStatus')}</option>
          {statuses.map((item) => (
            <option key={item} value={item}>
              {t(`settle.${item}`)}
            </option>
          ))}
        </select>
        <span style={{ marginInlineStart: 'auto', fontSize: 11, color: 'var(--muted)' }}>
          {filtered.length} {t('common.results')}
        </span>
      </div>

      <section className="card">
        {filtered.length === 0 ? (
          <EmptyState>{t('st.empty')}</EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('st.table.ref')}</th>
                  <th>{t('st.table.carrier')}</th>
                  <th className="col-md">{t('st.table.period')}</th>
                  <th className="num col-md">{t('st.table.shipments')}</th>
                  <th className="num">{t('st.table.gross')}</th>
                  <th className="num col-md">{t('st.table.fees')}</th>
                  <th className="num">{t('st.table.net')}</th>
                  <th className="col-md">{t('st.table.expected')}</th>
                  <th>{t('st.table.status')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((settlement) => {
                  const totals = settlementTotals(settlement);
                  const fees = totals.shippingFeesMinor + totals.extraFeesMinor;
                  return (
                    <tr key={settlement.id}>
                      <td>
                        <Link to={`/finance/settlements/${settlement.id}`} className="ref-link">
                          {settlement.ref}
                        </Link>
                      </td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                          <CarrierMark id={settlement.carrierId} size={22} />
                          <CarrierName id={settlement.carrierId} />
                        </span>
                      </td>
                      <td className="col-md">
                        {formatDate(settlement.periodStart, locale, 'short')} –{' '}
                        {formatDate(settlement.periodEnd, locale, 'short')}
                      </td>
                      <td className="num col-md mono">{totals.shipmentCount}</td>
                      <td className="num">
                        <Money minor={totals.grossMinor} tone="neutral" size="sm" currency={false} />
                      </td>
                      <td className="num col-md">
                        <Money minor={-fees} tone="out" size="sm" currency={false} />
                      </td>
                      <td className="num">
                        <Money minor={totals.netMinor} tone="neutral" size="sm" currency={false} />
                      </td>
                      <td className="col-md">{formatDate(settlement.expectedAt, locale, 'medium')}</td>
                      <td>
                        <StatusBadge kind="settlement" status={settlement.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="note-box" style={{ marginTop: 14 }}>
        <Icon name="info" size={14} />
        <span>{t('st.holdsNote')}</span>
      </div>
    </>
  );
}
