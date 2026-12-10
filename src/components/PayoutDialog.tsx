import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '../app/LocaleContext';
import { useWallet } from '../app/WalletContext';
import { payoutPolicy } from '../lib/data';
import { formatMinor, parseAmountToMinor } from '../lib/format';
import { Icon } from '../ui/Icon';
import { Money } from '../ui/Money';
import { Modal } from '../ui/Overlay';

type Step = 'form' | 'confirm' | 'success';

export function PayoutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, locale } = useLocale();
  const { availableMinor, requestPayout } = useWallet();
  const [step, setStep] = useState<Step>('form');
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  const minor = parseAmountToMinor(amount);
  const feeMinor = payoutPolicy.feeMinor;
  const valid = minor !== null && minor > 0 && minor <= availableMinor && minor > feeMinor;
  const receiveMinor = valid && minor !== null ? minor - feeMinor : 0;

  useEffect(() => {
    if (open) {
      setStep('form');
      setAmount((availableMinor / 100).toFixed(2));
      setError(null);
      setSubmitting(false);
    }
    // Reset only when the dialog opens; reserving a payout changes the available balance
    // and must not reset the success step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const submit = () => {
    if (minor === null || !valid) {
      setError(minor !== null && minor > availableMinor ? t('tr.dialog.insufficient') : t('tr.dialog.invalid'));
      return;
    }
    setSubmitting(true);
    timer.current = window.setTimeout(() => {
      const payout = requestPayout(minor);
      setSubmitting(false);
      if (payout) {
        setStep('success');
      } else {
        setError(t('tr.dialog.insufficient'));
      }
    }, 650);
  };

  const summary = useMemo(
    () => (
      <div className="payout-summary">
        <div className="breakdown-row">
          <span className="breakdown-label">{t('tr.dialog.amount')}</span>
          <Money minor={minor ?? 0} tone="neutral" size="md" />
        </div>
        <div className="breakdown-row">
          <span className="breakdown-label">{t('tr.dialog.fee')}</span>
          <Money minor={-feeMinor} tone="out" size="md" currency={false} />
        </div>
        <div className="breakdown-row is-total">
          <span className="breakdown-label">{t('tr.dialog.receive')}</span>
          <Money minor={receiveMinor} tone="neutral" size="lg" />
        </div>
      </div>
    ),
    [feeMinor, minor, receiveMinor, t],
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={step === 'success' ? t('tr.dialog.successTitle') : step === 'confirm' ? t('tr.dialog.confirmTitle') : t('tr.dialog.title')}
      subtitle={step === 'success' ? undefined : t('tr.dialog.subtitle')}
      footer={
        step === 'success' ? (
          <button type="button" className="btn btn-primary" onClick={onClose}>
            {t('tr.dialog.done')}
          </button>
        ) : step === 'confirm' ? (
          <>
            <button type="button" className="btn" onClick={() => setStep('form')} disabled={submitting}>
              {t('tr.dialog.back')}
            </button>
            <button type="button" className="btn btn-primary" onClick={submit} disabled={submitting}>
              {submitting ? t('common.loading') : t('tr.dialog.submit')}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn" onClick={onClose}>
              {t('common.close')}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!valid}
              onClick={() => {
                if (!valid) {
                  setError(t('tr.dialog.invalid'));
                  return;
                }
                setError(null);
                setStep('confirm');
              }}
            >
              {t('tr.dialog.submit')}
            </button>
          </>
        )
      }
    >
      {step === 'success' ? (
        <div className="modal-success">
          <div className="success-ico">
            <Icon name="check" size={22} />
          </div>
          <p style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.7 }}>
            {t('tr.dialog.successText', {
              amount: `${formatMinor(minor ?? 0)} ${locale === 'ar' ? 'ج.م' : 'EGP'}`,
            })}
          </p>
        </div>
      ) : step === 'confirm' ? (
        <>
          <div className="kv">
            <span className="kv-k">{t('tr.dialog.destination')}</span>
            <span className="kv-v">{locale === 'ar' ? payoutPolicy.destinationAr : payoutPolicy.destinationEn}</span>
          </div>
          <div className="kv">
            <span className="kv-k">{t('tr.dialog.method')}</span>
            <span className="kv-v">{locale === 'ar' ? 'تحويل بنكي' : 'Bank transfer'}</span>
          </div>
          {summary}
          <p style={{ fontSize: 11, color: 'var(--warn)', marginTop: 12, lineHeight: 1.6 }}>
            {t('tr.dialog.confirmText', {
              amount: `${formatMinor(minor ?? 0)} ${locale === 'ar' ? 'ج.م' : 'EGP'}`,
            })}
          </p>
        </>
      ) : (
        <>
          <div className="field">
            <label className="field-label" htmlFor="payout-amount">
              {t('tr.dialog.amount')}
            </label>
            <div className="amount-input-wrap">
              <input
                id="payout-amount"
                className="input"
                inputMode="decimal"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setError(null);
                }}
                aria-label={t('tr.dialog.amount')}
                aria-invalid={Boolean(error)}
              />
              <span className="amount-cur">{locale === 'ar' ? 'ج.م' : 'EGP'}</span>
            </div>
          </div>
          <div className="available-note">
            <span className="nowrap">
              {t('tr.dialog.available')}: <Money minor={availableMinor} tone="neutral" size="sm" />
            </span>
            <button
              type="button"
              className="link-muted"
              onClick={() => {
                setAmount((availableMinor / 100).toFixed(2));
                setError(null);
              }}
            >
              {t('tr.dialog.max')}
            </button>
          </div>
          <div className="kv" style={{ marginTop: 10 }}>
            <span className="kv-k">{t('tr.dialog.destination')}</span>
            <span className="kv-v" style={{ fontSize: 11.5 }}>
              {locale === 'ar' ? payoutPolicy.destinationAr : payoutPolicy.destinationEn}
            </span>
          </div>
          {summary}
          {error ? (
            <p role="alert" style={{ color: 'var(--neg)', fontSize: 11, marginTop: 10 }}>
              {error}
            </p>
          ) : (
            <p style={{ color: 'var(--muted)', fontSize: 10.5, marginTop: 10 }}>{t('tr.dialog.feeNote')}</p>
          )}
        </>
      )}
    </Modal>
  );
}
