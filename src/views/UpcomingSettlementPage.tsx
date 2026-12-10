import { useLocale } from '../app/LocaleContext';
import { Link } from '../app/router';
import { ShipmentsTable } from '../components/ShipmentsTable';
import { openSettlement, openTotals, upcomingBreakdown, wallet } from '../lib/data';
import { currencyLabel, formatDate, formatMinor } from '../lib/format';
import { CarrierMark, CarrierName, SectionLabel, StatusBadge } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { Money } from '../ui/Money';

export function UpcomingSettlementPage() {
  const { t, locale } = useLocale();
  const b = upcomingBreakdown;

  const deductions: Array<{ key: string; label: string; minor: number; show: boolean }> = [
    { key: 'shipping', label: t('upcoming.shippingFees'), minor: -b.shippingFeesMinor, show: true },
    { key: 'pickup', label: t('upcoming.pickupFees'), minor: -b.pickupFeesMinor, show: b.pickupFeesMinor > 0 },
    { key: 'return', label: t('upcoming.returnFees'), minor: -b.returnFeesMinor, show: b.returnFeesMinor > 0 },
    { key: 'compensation', label: t('upcoming.compensation'), minor: b.compensationMinor, show: b.compensationMinor !== 0 },
    { key: 'adjustments', label: t('upcoming.otherAdjustments'), minor: b.otherAdjustmentsMinor, show: b.otherAdjustmentsMinor !== 0 },
    { key: 'reservations', label: t('upcoming.reservations'), minor: -b.reservationsMinor, show: b.reservationsMinor > 0 },
  ].filter((row) => row.show);

  const equation = `${formatMinor(b.currentBalanceMinor)} + ${formatMinor(b.expectedCodMinor)} − ${formatMinor(
    b.shippingFeesMinor,
  )}${b.otherAdjustmentsMinor ? ` − ${formatMinor(Math.abs(b.otherAdjustmentsMinor))}` : ''} = ${formatMinor(
    b.estimatedFinalMinor,
  )} ${currencyLabel(locale)}`;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">{t('upcoming.title')}</h1>
          <p className="page-sub">{t('upcoming.subtitle')}</p>
        </div>
        <div className="page-head-actions">
          <Link to={`/finance/settlements/${openSettlement.id}`} className="btn btn-sm">
            <Icon name="settlements" size={13} />
            {t('tx.detail.viewSettlement')}
          </Link>
        </div>
      </div>

      <div className="detail-grid" style={{ marginBottom: 16 }}>
        <div className="section-stack">
          <section className="card">
            <div className="card-head">
              <div>
                <div className="card-title">{t('upcoming.sectionA')}</div>
                <div className="card-hint">{t('upcoming.subtitle')}</div>
              </div>
              <div className="card-head-actions">
                <span className="est-tag">{t('common.estimated')}</span>
              </div>
            </div>
            <div className="card-pad">
              <div className="breakdown-row">
                <span className="breakdown-label">
                  <span className="dot-ind" />
                  {t('upcoming.currentBalance')}
                </span>
                <Money minor={b.currentBalanceMinor} tone="neutral" size="md" />
              </div>
              <div className="breakdown-row">
                <span className="breakdown-label">
                  <span className="dot-ind" />
                  {t('upcoming.expectedCod')}
                </span>
                <Money minor={b.expectedCodMinor} tone="in" size="md" showSign />
              </div>
              {deductions.map((row) => (
                <div className="breakdown-row" key={row.key}>
                  <span className="breakdown-label">
                    <span className="dot-ind" />
                    {row.label}
                  </span>
                  <Money minor={row.minor} tone={row.minor < 0 ? 'out' : 'in'} size="md" showSign={row.minor > 0} />
                </div>
              ))}
              <div className="breakdown-row is-total">
                <span className="breakdown-label">{t('upcoming.estimatedFinal')}</span>
                <Money minor={b.estimatedFinalMinor} tone="pending" size="lg" />
              </div>
              <div className="eq-box">{equation}</div>
              <p className="popover-note" style={{ marginTop: 10 }}>
                {t('upcoming.estimatedNote')}
              </p>
            </div>
          </section>
        </div>

        <aside className="section-stack">
          <section className="card">
            <div className="card-head">
              <div className="card-title">{t('upcoming.sectionB')}</div>
            </div>
            <div className="card-pad" style={{ paddingTop: 4 }}>
              <div className="kv">
                <span className="kv-k">{t('upcoming.carrier')}</span>
                <span className="kv-v" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <CarrierMark id={openSettlement.carrierId} size={22} />
                  <CarrierName id={openSettlement.carrierId} />
                </span>
              </div>
              <div className="kv">
                <span className="kv-k">{t('upcoming.cycle')}</span>
                <span className="kv-v mono">{openSettlement.ref}</span>
              </div>
              <div className="kv">
                <span className="kv-k">{t('upcoming.period')}</span>
                <span className="kv-v">
                  {formatDate(openSettlement.periodStart, locale, 'short')} –{' '}
                  {formatDate(openSettlement.periodEnd, locale, 'medium')}
                </span>
              </div>
              <div className="kv">
                <span className="kv-k">{t('upcoming.expectedDate')}</span>
                <span className="kv-v">{formatDate(openSettlement.expectedAt, locale, 'datetime')}</span>
              </div>
              <div className="kv">
                <span className="kv-k">{t('upcoming.lastSync')}</span>
                <span className="kv-v">{formatDate(openSettlement.lastSyncAt, locale, 'datetime')}</span>
              </div>
              <div className="kv">
                <span className="kv-k">{t('upcoming.shipmentCount')}</span>
                <span className="kv-v mono">{openTotals.shipmentCount}</span>
              </div>
              <div className="kv">
                <span className="kv-k">{t('upcoming.financialStatus')}</span>
                <span className="kv-v">
                  <StatusBadge kind="settlement" status={openSettlement.status} />
                </span>
              </div>
              <div className="kv">
                <span className="kv-k">{t('upcoming.amountBasis')}</span>
                <span className="kv-v">
                  <span className="est-tag">{t('upcoming.estimatedOnly')}</span>
                </span>
              </div>
            </div>
          </section>

          <div className="note-box">
            <Icon name="info" size={14} />
            <span>
              <b>{t('upcoming.partialNoteTitle')}</b> {t('upcoming.partialNote')}
            </span>
          </div>
        </aside>
      </div>

      <div className="section-stack">
        <ShipmentsTable
          shipments={openSettlement.shipments}
          showFilters
          pageSize={6}
          title={t('upcoming.sectionC')}
          subtitle={`${openSettlement.ref} · ${formatDate(openSettlement.periodStart, locale, 'short')} – ${formatDate(
            openSettlement.periodEnd,
            locale,
            'short',
          )}`}
        />

        <section className="card">
          <div className="card-head">
            <div>
              <div className="card-title">{t('upcoming.sectionD')}</div>
              <div className="card-hint">{t('upcoming.tableSubtotal')}</div>
            </div>
            <SectionLabel>{openSettlement.ref}</SectionLabel>
          </div>
          <div className="card-pad">
            <div className="breakdown-row">
              <span className="breakdown-label">{t('upcoming.tableSubtotal')}</span>
              <Money minor={openTotals.netMinor} tone="neutral" size="md" />
            </div>
            <div className="breakdown-row">
              <span className="breakdown-label">{t('upcoming.currentBalance')}</span>
              <Money minor={wallet.postedBalanceMinor} tone="neutral" size="md" />
            </div>
            <div className="breakdown-row is-total">
              <span className="breakdown-label">{t('upcoming.estimatedFinal')}</span>
              <Money minor={b.estimatedFinalMinor} tone="pending" size="lg" />
            </div>
            <div className="note-box" style={{ marginTop: 14 }}>
              <Icon name="info" size={14} />
              <span>{t('upcoming.reconciliationText')}</span>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
