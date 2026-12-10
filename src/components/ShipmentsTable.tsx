import { useMemo, useState } from 'react';
import { useLocale } from '../app/LocaleContext';
import { Link } from '../app/router';
import { carriers, carrierList, getSettlement, settlementTotals } from '../lib/data';
import { downloadCsv, formatDate, formatMinor } from '../lib/format';
import type { Shipment } from '../lib/types';
import { CarrierMark, CarrierName, CopyButton, EmptyState, StatusBadge } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { Money } from '../ui/Money';
import { Drawer } from '../ui/Overlay';

function ShipmentDrawer({
  shipment,
  onClose,
}: {
  shipment: Shipment | null;
  onClose: () => void;
}) {
  const { t, locale } = useLocale();
  if (!shipment) return null;
  const settlement = getSettlement(shipment.settlementId);
  const net = shipment.codMinor - shipment.shippingFeeMinor - shipment.extraFeeMinor;

  return (
    <Drawer open onClose={onClose} title={shipment.tracking} subtitle={t('upcoming.table.shipment')}>
      <div className="drawer-hero">
        <div className="drawer-hero-top">
          <span className="drawer-hero-label">{t('upcoming.table.net')}</span>
          <StatusBadge kind="settlement" status={shipment.settlementStatus} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>{locale === 'ar' ? shipment.destinationAr : shipment.destinationEn}</span>
          <Money minor={net} tone="in" size="lg" showSign />
        </div>
      </div>

      <div className="kv-list">
        <div className="kv">
          <span className="kv-k">{t('upcoming.table.carrier')}</span>
          <span className="kv-v" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <CarrierMark id={shipment.carrierId} size={22} />
            <CarrierName id={shipment.carrierId} />
          </span>
        </div>
        <div className="kv">
          <span className="kv-k">{t('upcoming.table.deliveryDate')}</span>
          <span className="kv-v">{formatDate(shipment.deliveryDate, locale, 'medium')}</span>
        </div>
        <div className="kv">
          <span className="kv-k">{t('upcoming.table.deliveryStatus')}</span>
          <span className="kv-v">
            <StatusBadge kind="shipment" status={shipment.deliveryStatus} />
          </span>
        </div>
        <div className="kv">
          <span className="kv-k">{t('upcoming.table.cod')}</span>
          <span className="kv-v">
            <Money minor={shipment.codMinor} tone={shipment.codMinor ? 'neutral' : 'muted'} size="sm" />
          </span>
        </div>
        <div className="kv">
          <span className="kv-k">{t('upcoming.table.shipping')}</span>
          <span className="kv-v">
            <Money minor={-shipment.shippingFeeMinor} tone={shipment.shippingFeeMinor ? 'out' : 'muted'} size="sm" />
          </span>
        </div>
        <div className="kv">
          <span className="kv-k">{t('upcoming.table.extra')}</span>
          <span className="kv-v">
            <Money minor={-shipment.extraFeeMinor} tone={shipment.extraFeeMinor ? 'out' : 'muted'} size="sm" />
          </span>
        </div>
        <div className="kv">
          <span className="kv-k">{t('upcoming.table.net')}</span>
          <span className="kv-v">
            <Money minor={net} tone={net === 0 ? 'muted' : 'auto'} size="sm" showSign />
          </span>
        </div>
        {settlement && (
          <div className="kv">
            <span className="kv-k">{t('st.table.ref')}</span>
            <span className="kv-v">
              <Link to={`/finance/settlements/${settlement.id}`} className="ref-link" onClick={onClose}>
                {settlement.ref}
              </Link>
            </span>
          </div>
        )}
        <div className="kv">
          <span className="kv-k">{t('upcoming.table.settlementStatus')}</span>
          <span className="kv-v">
            <StatusBadge kind="settlement" status={shipment.settlementStatus} />
          </span>
        </div>
      </div>

      <div className="drawer-actions">
        <CopyButton value={shipment.tracking} label={t('upcoming.table.shipment')} />
        {settlement && (
          <Link to={`/finance/settlements/${settlement.id}`} className="btn btn-sm" onClick={onClose}>
            <Icon name="settlements" size={13} />
            {t('tx.detail.viewSettlement')}
          </Link>
        )}
      </div>
    </Drawer>
  );
}

export function ShipmentsTable({
  shipments,
  showFilters = false,
  pageSize = 8,
  title,
  subtitle,
}: {
  shipments: Shipment[];
  showFilters?: boolean;
  pageSize?: number;
  title?: string;
  subtitle?: string;
}) {
  const { t, locale } = useLocale();
  const [search, setSearch] = useState('');
  const [carrier, setCarrier] = useState('all');
  const [delivery, setDelivery] = useState('all');
  const [settlementStatus, setSettlementStatus] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Shipment | null>(null);

  const deliveryStatuses = useMemo(() => Array.from(new Set(shipments.map((s) => s.deliveryStatus))), [shipments]);
  const settlementStatuses = useMemo(() => Array.from(new Set(shipments.map((s) => s.settlementStatus))), [shipments]);
  const usedCarriers = useMemo(
    () => carrierList.filter((item) => shipments.some((s) => s.carrierId === item.id)),
    [shipments],
  );

  const filtered = shipments.filter((shipment) => {
    if (carrier !== 'all' && shipment.carrierId !== carrier) return false;
    if (delivery !== 'all' && shipment.deliveryStatus !== delivery) return false;
    if (settlementStatus !== 'all' && shipment.settlementStatus !== settlementStatus) return false;
    if (fromDate && shipment.deliveryDate < fromDate) return false;
    if (toDate && shipment.deliveryDate > toDate) return false;
    if (search.trim()) {
      const haystack = [
        shipment.tracking,
        shipment.destinationAr,
        shipment.destinationEn,
        carriers[shipment.carrierId].nameAr,
        carriers[shipment.carrierId].nameEn,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(search.trim().toLowerCase())) return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const totals = filtered.reduce(
    (acc, shipment) => ({
      cod: acc.cod + shipment.codMinor,
      shipping: acc.shipping + shipment.shippingFeeMinor,
      extra: acc.extra + shipment.extraFeeMinor,
      net: acc.net + shipment.codMinor - shipment.shippingFeeMinor - shipment.extraFeeMinor,
    }),
    { cod: 0, shipping: 0, extra: 0, net: 0 },
  );

  const updateFilter = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };

  const exportCsv = () => {
    const rows: Array<Array<string | number>> = [
      [
        t('upcoming.table.shipment'),
        t('upcoming.table.carrier'),
        t('upcoming.table.destination'),
        t('upcoming.table.cod'),
        t('upcoming.table.shipping'),
        t('upcoming.table.extra'),
        t('upcoming.table.net'),
        t('upcoming.table.deliveryDate'),
        t('upcoming.table.deliveryStatus'),
        t('upcoming.table.settlementStatus'),
      ],
      ...filtered.map((shipment) => [
        shipment.tracking,
        locale === 'ar' ? carriers[shipment.carrierId].nameAr : carriers[shipment.carrierId].nameEn,
        locale === 'ar' ? shipment.destinationAr : shipment.destinationEn,
        formatMinor(shipment.codMinor),
        formatMinor(shipment.shippingFeeMinor),
        formatMinor(shipment.extraFeeMinor),
        formatMinor(shipment.codMinor - shipment.shippingFeeMinor - shipment.extraFeeMinor),
        shipment.deliveryDate,
        t(`shipment.${shipment.deliveryStatus}`),
        t(`settle.${shipment.settlementStatus}`),
      ]),
    ];
    downloadCsv('hekana-shipments.csv', rows);
  };

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <div className="card-title">{title ?? t('upcoming.sectionC')}</div>
          {subtitle && <div className="card-hint">{subtitle}</div>}
        </div>
        <div className="card-head-actions">
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>{filtered.length}</span>
          <button type="button" className="btn btn-sm" onClick={exportCsv}>
            <Icon name="download" size={13} />
            {t('common.export')}
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="filters" style={{ padding: '12px 20px', borderBottom: '1px solid var(--line)' }}>
          <div className="search-wrap" style={{ flex: '1 1 200px' }}>
            <Icon name="search" size={14} />
            <input
              className="input input-sm"
              placeholder={t('upcoming.searchPlaceholder')}
              value={search}
              onChange={(event) => updateFilter(setSearch)(event.target.value)}
              aria-label={t('common.search')}
            />
          </div>
          <input
            type="date"
            className="input input-sm"
            value={fromDate}
            onChange={(event) => updateFilter(setFromDate)(event.target.value)}
            aria-label={t('upcoming.table.deliveryDate')}
          />
          <input
            type="date"
            className="input input-sm"
            value={toDate}
            onChange={(event) => updateFilter(setToDate)(event.target.value)}
            aria-label={t('upcoming.table.deliveryDate')}
          />
          <select
            className="select input-sm"
            value={carrier}
            onChange={(event) => updateFilter(setCarrier)(event.target.value)}
            aria-label={t('upcoming.filterCarrier')}
          >
            <option value="all">{t('common.all')} · {t('upcoming.filterCarrier')}</option>
            {usedCarriers.map((item) => (
              <option key={item.id} value={item.id}>
                {locale === 'ar' ? item.nameAr : item.nameEn}
              </option>
            ))}
          </select>
          <select
            className="select input-sm"
            value={delivery}
            onChange={(event) => updateFilter(setDelivery)(event.target.value)}
            aria-label={t('upcoming.filterDelivery')}
          >
            <option value="all">{t('common.all')} · {t('upcoming.filterDelivery')}</option>
            {deliveryStatuses.map((item) => (
              <option key={item} value={item}>
                {t(`shipment.${item}`)}
              </option>
            ))}
          </select>
          <select
            className="select input-sm"
            value={settlementStatus}
            onChange={(event) => updateFilter(setSettlementStatus)(event.target.value)}
            aria-label={t('upcoming.filterSettlement')}
          >
            <option value="all">{t('common.all')} · {t('upcoming.filterSettlement')}</option>
            {settlementStatuses.map((item) => (
              <option key={item} value={item}>
                {t(`settle.${item}`)}
              </option>
            ))}
          </select>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState>{t('upcoming.noResults')}</EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t('upcoming.table.shipment')}</th>
                <th className="col-md">{t('upcoming.table.carrier')}</th>
                <th className="col-md">{t('upcoming.table.destination')}</th>
                <th className="num">{t('upcoming.table.cod')}</th>
                <th className="num">{t('upcoming.table.shipping')}</th>
                <th className="num col-md">{t('upcoming.table.extra')}</th>
                <th className="num">{t('upcoming.table.net')}</th>
                <th className="col-md">{t('upcoming.table.deliveryDate')}</th>
                <th>{t('upcoming.table.deliveryStatus')}</th>
                <th>{t('upcoming.table.settlementStatus')}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((shipment) => {
                const net = shipment.codMinor - shipment.shippingFeeMinor - shipment.extraFeeMinor;
                return (
                  <tr key={shipment.id}>
                    <td>
                      <button
                        type="button"
                        className="ref-link"
                        onClick={() => setSelected(shipment)}
                      >
                        {shipment.tracking}
                      </button>
                    </td>
                    <td className="col-md">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                        <CarrierMark id={shipment.carrierId} size={22} />
                        <CarrierName id={shipment.carrierId} />
                      </span>
                    </td>
                    <td className="col-md">{locale === 'ar' ? shipment.destinationAr : shipment.destinationEn}</td>
                    <td className="num">
                      <Money minor={shipment.codMinor} tone={shipment.codMinor ? 'neutral' : 'muted'} size="sm" currency={false} />
                    </td>
                    <td className="num">
                      <Money minor={-shipment.shippingFeeMinor} tone={shipment.shippingFeeMinor ? 'out' : 'muted'} size="sm" currency={false} />
                    </td>
                    <td className="num col-md">
                      <Money minor={-shipment.extraFeeMinor} tone={shipment.extraFeeMinor ? 'out' : 'muted'} size="sm" currency={false} />
                    </td>
                    <td className="num">
                      <Money minor={net} tone={net === 0 ? 'muted' : 'neutral'} size="sm" currency={false} />
                    </td>
                    <td className="col-md">{formatDate(shipment.deliveryDate, locale, 'medium')}</td>
                    <td>
                      <StatusBadge kind="shipment" status={shipment.deliveryStatus} />
                    </td>
                    <td>
                      <StatusBadge kind="settlement" status={shipment.settlementStatus} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="is-subtotal">
                <td colSpan={3}>{t('upcoming.tableSubtotal')}</td>
                <td className="num">
                  <Money minor={totals.cod} tone="neutral" size="sm" currency={false} />
                </td>
                <td className="num">
                  <Money minor={-totals.shipping} tone="out" size="sm" currency={false} />
                </td>
                <td className="num col-md">
                  <Money minor={-totals.extra} tone="out" size="sm" currency={false} />
                </td>
                <td className="num">
                  <Money minor={totals.net} tone="in" size="sm" currency={false} />
                </td>
                <td className="col-md" colSpan={3} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      <div className="pagination">
        <span>
          {t('upcoming.showing', {
            from: filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1,
            to: Math.min(currentPage * pageSize, filtered.length),
            total: filtered.length,
          })}
        </span>
        <span className="spacer" />
        <button
          type="button"
          className="page-btn"
          onClick={() => setPage(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          aria-label={t('common.back')}
        >
          <Icon name="chevron" size={13} style={{ transform: locale === 'ar' ? 'rotate(0deg)' : 'rotate(180deg)' }} />
        </button>
        <span className="mono" dir="ltr" style={{ fontSize: 11 }}>
          {currentPage} / {totalPages}
        </span>
        <button
          type="button"
          className="page-btn"
          onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          aria-label={t('common.details')}
        >
          <Icon name="chevron" size={13} style={{ transform: locale === 'ar' ? 'rotate(180deg)' : 'rotate(0deg)' }} />
        </button>
      </div>

      <ShipmentDrawer shipment={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
