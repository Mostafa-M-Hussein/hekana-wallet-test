import { useState } from 'react';
import { useLocale } from '../app/LocaleContext';
import { useWallet } from '../app/WalletContext';
import { PayoutDialog } from '../components/PayoutDialog';
import { payoutPolicy } from '../lib/data';
import { formatDate, formatMinor } from '../lib/format';
import { EmptyState, StatusBadge } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { Money } from '../ui/Money';

export function TransfersPage() {
  const { t, locale } = useLocale();
  const { availableMinor, payouts } = useWallet();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">{t('tr.title')}</h1>
          <p className="page-sub">{t('tr.subtitle')}</p>
        </div>
        <div className="page-head-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setOpen(true)}
            disabled={availableMinor <= payoutPolicy.feeMinor}
          >
            <Icon name="transfer" size={13} />
            {t('tr.request')}
          </button>
        </div>
      </div>

      <section className="card card-pad" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 200 }}>
            <div className="balance-label">{t('tr.available')}</div>
            <Money minor={availableMinor} tone="neutral" size="xl" />
            <p className="balance-hint">{t('tr.availableHint')}</p>
          </div>
          <div style={{ marginInlineStart: 'auto', display: 'flex', gap: 28, flexWrap: 'wrap' }}>
            <div>
              <div className="info-k">{t('tr.destination')}</div>
              <div className="info-v">{locale === 'ar' ? payoutPolicy.destinationAr : payoutPolicy.destinationEn}</div>
            </div>
            <div>
              <div className="info-k">{t('tr.fee')}</div>
              <div className="info-v">
                <Money minor={payoutPolicy.feeMinor} tone="neutral" size="sm" />
              </div>
            </div>
            <div>
              <div className="info-k">{t('set.schedule')}</div>
              <div className="info-v">{locale === 'ar' ? payoutPolicy.scheduleAr : payoutPolicy.scheduleEn}</div>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <div className="card-title">{t('nav.transfers')}</div>
          <div className="card-head-actions">
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>
              {payouts.length} {t('common.results')}
            </span>
          </div>
        </div>
        {payouts.length === 0 ? (
          <EmptyState>{t('tr.empty')}</EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('tr.ref')}</th>
                  <th className="col-md">{t('tr.requestedAt')}</th>
                  <th className="num">{t('tr.amount')}</th>
                  <th className="num col-md">{t('tr.fee')}</th>
                  <th className="num">{t('tr.received')}</th>
                  <th className="col-md">{t('tr.method')}</th>
                  <th className="col-md">{t('tr.bankRef')}</th>
                  <th>{t('tr.status')}</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((payout) => (
                  <tr key={payout.id}>
                    <td className="mono" style={{ fontWeight: 500 }}>
                      {payout.ref}
                    </td>
                    <td className="col-md">{formatDate(payout.requestedAt, locale, 'datetime')}</td>
                    <td className="num">
                      <Money minor={payout.amountMinor} tone="neutral" size="sm" currency={false} />
                    </td>
                    <td className="num col-md">
                      <Money minor={-payout.feeMinor} tone="out" size="sm" currency={false} />
                    </td>
                    <td className="num">
                      <Money minor={payout.netMinor} tone="neutral" size="sm" currency={false} />
                    </td>
                    <td className="col-md">{locale === 'ar' ? payout.methodAr : payout.methodEn}</td>
                    <td className="col-md mono" style={{ color: 'var(--muted)' }}>
                      {payout.bankRef ?? '—'}
                    </td>
                    <td>
                      <StatusBadge kind="payout" status={payout.status} />
                      {payout.status === 'failed' && payout.failureReasonKey && (
                        <span className="cell-sub">{t(payout.failureReasonKey)}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="note-box" style={{ marginTop: 14 }}>
        <Icon name="info" size={14} />
        <span>
          {t('tr.policyNote', {
            fee: `${formatMinor(payoutPolicy.feeMinor)} ${locale === 'ar' ? 'ج.م' : 'EGP'}`,
          })}
        </span>
      </div>

      <PayoutDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
