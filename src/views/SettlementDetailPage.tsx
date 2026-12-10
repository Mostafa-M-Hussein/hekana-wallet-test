import { useLocale } from '../app/LocaleContext';
import { Link } from '../app/router';
import { ShipmentsTable } from '../components/ShipmentsTable';
import { carriers, getSettlement, settlementTotals } from '../lib/data';
import { downloadCsv, formatDate, formatMinor } from '../lib/format';
import { CarrierMark, CarrierName, SectionLabel, StatusBadge } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { Money } from '../ui/Money';

export function SettlementDetailPage({ settlementId }: { settlementId: string }) {
  const { t, locale } = useLocale();
  const settlement = getSettlement(settlementId);

  if (!settlement) {
    return (
      <div className="card card-pad" style={{ marginTop: 20 }}>
        <p style={{ fontSize: 13, marginBottom: 12 }}>{t('st.detail.notFound')}</p>
        <Link to="/finance/settlements" className="btn btn-sm">
          {t('st.detail.back')}
        </Link>
      </div>
    );
  }

  const totals = settlementTotals(settlement);
  const fees = totals.shippingFeesMinor + totals.extraFeesMinor;
  const carrier = carriers[settlement.carrierId];
  const isPartial = settlement.status === 'partial';
  const confirmedAmount = isPartial ? Math.round(totals.netMinor * 0.84) : totals.netMinor;
  const estimatedAmount = isPartial ? totals.netMinor - confirmedAmount : totals.netMinor;
  const discrepancyKey =
    settlement.status === 'partial'
      ? 'st.disc.partial'
      : settlement.status === 'late'
        ? 'st.disc.late'
        : settlement.status === 'needs_review'
          ? 'st.disc.review'
          : null;

  const exportCsv = () => {
    const rows: Array<Array<string | number>> = [
      ['Settlement', settlement.ref],
      ['Carrier', locale === 'ar' ? carrier.nameAr : carrier.nameEn],
      ['Period', `${settlement.periodStart} → ${settlement.periodEnd}`],
      [],
      ['Shipment', 'Destination', 'COD', 'Shipping fee', 'Additional fee', 'Net', 'Delivery status', 'Settlement status'],
      ...settlement.shipments.map((shipment) => [
        shipment.tracking,
        locale === 'ar' ? shipment.destinationAr : shipment.destinationEn,
        formatMinor(shipment.codMinor),
        formatMinor(shipment.shippingFeeMinor),
        formatMinor(shipment.extraFeeMinor),
        formatMinor(shipment.codMinor - shipment.shippingFeeMinor - shipment.extraFeeMinor),
        shipment.deliveryStatus,
        shipment.settlementStatus,
      ]),
      [],
      ['Gross COD', formatMinor(totals.grossMinor)],
      ['Merchant fees', formatMinor(fees)],
      ['Compensation', formatMinor(totals.compensationMinor)],
      ['Net settlement', formatMinor(totals.netMinor)],
    ];
    downloadCsv(`${settlement.ref}.csv`, rows);
  };

  const history: Array<{ label: string; date: string }> = [
    { label: t('st.detail.history.created'), date: settlement.periodEnd },
    { label: t('st.detail.history.synced'), date: settlement.lastSyncAt },
  ];
  if (settlement.status === 'partial' || settlement.status === 'needs_review' || settlement.status === 'review') {
    history.push({ label: t('st.detail.history.review'), date: settlement.lastSyncAt });
  }
  if (settlement.actualAt) {
    history.push({ label: t('st.detail.history.confirmed'), date: settlement.actualAt });
    if (settlement.bankReceipt) {
      history.push({ label: t('st.detail.history.received'), date: settlement.actualAt });
    }
  }

  return (
    <>
      <div style={{ marginBottom: 12 }}>
        <Link to="/finance/settlements" className="link-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Icon name="chevron" size={12} style={{ transform: locale === 'ar' ? undefined : 'rotate(180deg)' }} />
          {t('st.detail.back')}
        </Link>
      </div>

      <div className="page-head">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="page-title">{settlement.ref}</h1>
            <StatusBadge kind="settlement" status={settlement.status} />
          </div>
          <p className="page-sub" style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
            <CarrierMark id={settlement.carrierId} size={18} />
            <CarrierName id={settlement.carrierId} /> · {formatDate(settlement.periodStart, locale, 'short')} –{' '}
            {formatDate(settlement.periodEnd, locale, 'medium')} · {totals.shipmentCount} {t('upcoming.shipmentCount')}
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-sm" onClick={exportCsv}>
            <Icon name="download" size={13} />
            {t('st.detail.export')}
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="section-stack">
          <section className="card">
            <div className="card-head">
              <div className="card-title">{t('st.detail.breakdown')}</div>
              <div className="card-head-actions">
                {settlement.estimated ? (
                  <span className="est-tag">{t('common.estimated')}</span>
                ) : (
                  <SectionLabel>{t('common.confirmed')}</SectionLabel>
                )}
              </div>
            </div>
            <div className="card-pad">
              <div className="breakdown-row">
                <span className="breakdown-label">{t('st.detail.gross')}</span>
                <Money minor={totals.grossMinor} tone="neutral" size="md" />
              </div>
              <div className="breakdown-row">
                <span className="breakdown-label">{t('st.detail.shipping')}</span>
                <Money minor={-totals.shippingFeesMinor} tone="out" size="md" />
              </div>
              {totals.extraFeesMinor > 0 && (
                <div className="breakdown-row">
                  <span className="breakdown-label">{t('st.detail.extra')}</span>
                  <Money minor={-totals.extraFeesMinor} tone="out" size="md" />
                </div>
              )}
              {totals.compensationMinor !== 0 && (
                <div className="breakdown-row">
                  <span className="breakdown-label">{t('st.detail.compensation')}</span>
                  <Money minor={totals.compensationMinor} tone="in" size="md" showSign />
                </div>
              )}
              <div className="breakdown-row is-total">
                <span className="breakdown-label">{t('st.detail.net')}</span>
                <Money minor={totals.netMinor} tone={settlement.status === 'settled' ? 'neutral' : 'pending'} size="lg" />
              </div>

              {settlement.status !== 'awaiting' && (
                <>
                  <div className="eq-box" style={{ marginTop: 12 }}>
                    {t('st.detail.confirmedAmount')}: {formatMinor(confirmedAmount)} ·{' '}
                    {t('st.detail.estimatedAmount')}: {formatMinor(estimatedAmount)}
                  </div>
                </>
              )}
              <p className="popover-note" style={{ marginTop: 10 }}>
                {t('upcoming.estimatedNote')}
              </p>
            </div>
          </section>

          {settlement.shipments.length > 0 ? (
            <ShipmentsTable
              shipments={settlement.shipments}
              showFilters={settlement.shipments.length > 6}
              pageSize={8}
              title={t('st.detail.shipments')}
            />
          ) : (
            <section className="card card-pad">
              <p style={{ fontSize: 12, color: 'var(--muted)' }}>{t('st.detail.noShipments')}</p>
            </section>
          )}
        </div>

        <aside className="section-stack">
          <section className="card">
            <div className="card-head">
              <div className="card-title">{t('st.detail.summary')}</div>
            </div>
            <div className="card-pad" style={{ paddingTop: 4 }}>
              <div className="kv">
                <span className="kv-k">{t('upcoming.cycle')}</span>
                <span className="kv-v mono">{settlement.ref}</span>
              </div>
              <div className="kv">
                <span className="kv-k">{t('upcoming.carrier')}</span>
                <span className="kv-v" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CarrierMark id={settlement.carrierId} size={20} />
                  <CarrierName id={settlement.carrierId} />
                </span>
              </div>
              <div className="kv">
                <span className="kv-k">{t('upcoming.period')}</span>
                <span className="kv-v">
                  {formatDate(settlement.periodStart, locale, 'short')} – {formatDate(settlement.periodEnd, locale, 'medium')}
                </span>
              </div>
              <div className="kv">
                <span className="kv-k">{t('st.detail.expectedDate')}</span>
                <span className="kv-v">{formatDate(settlement.expectedAt, locale, 'datetime')}</span>
              </div>
              <div className="kv">
                <span className="kv-k">{t('st.detail.actualDate')}</span>
                <span className="kv-v">
                  {settlement.actualAt ? formatDate(settlement.actualAt, locale, 'datetime') : '—'}
                </span>
              </div>
              <div className="kv">
                <span className="kv-k">{t('upcoming.financialStatus')}</span>
                <span className="kv-v">
                  <StatusBadge kind="settlement" status={settlement.status} />
                </span>
              </div>
              {settlement.bankReceipt && (
                <div className="kv">
                  <span className="kv-k">{t('st.detail.bankReceipt')}</span>
                  <span className="kv-v mono">{settlement.bankReceipt}</span>
                </div>
              )}
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div className="card-title">{t('st.detail.history')}</div>
            </div>
            <div className="card-pad" style={{ paddingTop: 12 }}>
              <div className="timeline">
                {history.map((item, index) => (
                  <div className="timeline-item" key={`${item.label}-${index}`}>
                    <span className={`timeline-dot ${index === history.length - 1 ? 'is-last' : ''}`} />
                    <div>
                      <div className="timeline-label">{item.label}</div>
                      <div className="timeline-date">
                        {formatDate(item.date, locale, item.date.length > 10 ? 'datetime' : 'medium')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div className="card-title">{t('st.detail.documents')}</div>
            </div>
            <div className="card-pad" style={{ paddingTop: 6 }}>
              <div className="kv">
                <span className="kv-k" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Icon name="receipt" size={14} />
                  {t('st.detail.receipt')}
                </span>
                <span className="kv-v">
                  {settlement.bankReceipt ? (
                    <button type="button" className="link-muted" onClick={exportCsv}>
                      {t('common.download')}
                    </button>
                  ) : (
                    <span style={{ color: 'var(--muted)' }}>—</span>
                  )}
                </span>
              </div>
              <div className="kv">
                <span className="kv-k" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Icon name="file" size={14} />
                  {t('st.detail.export')}
                </span>
                <span className="kv-v">
                  <button type="button" className="link-muted" onClick={exportCsv}>
                    CSV
                  </button>
                </span>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div className="card-title">{t('st.detail.discrepancies')}</div>
            </div>
            <div className="card-pad" style={{ paddingTop: 12 }}>
              {discrepancyKey ? (
                <div className="note-box" style={{ borderColor: 'var(--warn-bg)', background: 'var(--warn-bg)', color: 'var(--warn)' }}>
                  <Icon name="alert" size={14} />
                  <span>{t(discrepancyKey)}</span>
                </div>
              ) : (
                <p style={{ fontSize: 11.5, color: 'var(--muted)' }}>{t('st.detail.noDiscrepancies')}</p>
              )}
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
