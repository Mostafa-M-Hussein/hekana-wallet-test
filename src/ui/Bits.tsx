import { useState, type ReactNode } from 'react';
import { useLocale } from '../app/LocaleContext';
import { settlementStatusTone, payoutStatusTone } from '../lib/i18n';
import { carriers } from '../lib/data';
import type { ActivityStatus, CarrierId, PayoutStatus, SettlementStatus, ShipmentStatus } from '../lib/types';
import { Icon } from './Icon';

type BadgeTone = 'neutral' | 'pending' | 'pos' | 'neg' | 'dark' | 'outline';

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: BadgeTone }) {
  return <span className={`badge tone-${tone}`}>{children}</span>;
}

export function StatusBadge({
  kind,
  status,
}: {
  kind: 'settlement' | 'shipment' | 'payout' | 'activity';
  status: string;
}) {
  const { t } = useLocale();

  if (kind === 'settlement') {
    const tone = (settlementStatusTone[status] ?? 'neutral') as BadgeTone;
    return <Badge tone={tone}>{t(`settle.${status}`)}</Badge>;
  }
  if (kind === 'shipment') {
    const tone: BadgeTone = status === 'delivered' ? 'outline' : status === 'returned' ? 'pending' : 'neutral';
    return <Badge tone={tone}>{t(`shipment.${status}`)}</Badge>;
  }
  if (kind === 'payout') {
    const tone = (payoutStatusTone[status] ?? 'neutral') as BadgeTone;
    return <Badge tone={tone}>{t(`payout.${status}`)}</Badge>;
  }
  const tone: BadgeTone =
    status === 'estimated'
      ? 'pending'
      : status === 'failed'
        ? 'neg'
        : status === 'processing' || status === 'pending'
          ? 'pending'
          : 'neutral';
  return <Badge tone={tone}>{t(`actStatus.${status as ActivityStatus}`)}</Badge>;
}

export function CarrierMark({ id, size = 30 }: { id: CarrierId; size?: number }) {
  const carrier = carriers[id];
  return (
    <span
      className="carrier-mark"
      style={{ width: size, height: size, fontSize: size < 28 ? 8 : 9 }}
      title={carrier.nameEn}
      aria-label={carrier.nameEn}
    >
      {carrier.mark}
    </span>
  );
}

export function CarrierName({ id }: { id: CarrierId }) {
  const { locale } = useLocale();
  const carrier = carriers[id];
  return <span>{locale === 'ar' ? carrier.nameAr : carrier.nameEn}</span>;
}

export function CopyButton({ value, label }: { value: string; label?: string }) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard can be unavailable in insecure contexts; the UI still acknowledges the action.
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button type="button" className="link-muted" onClick={copy} style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
      <Icon name={copied ? 'check' : 'copy'} size={12} />
      {copied ? t('common.copied') : label ?? t('common.copy')}
    </button>
  );
}

export function SectionLabel({ index, children }: { index?: string; children: ReactNode }) {
  return (
    <div className="section-label">
      {index && <span className="idx">{index}</span>}
      {children}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="toast" role="status">
      {message}
    </div>
  );
}

export function useTransientMessage(timeout = 2600) {
  const [message, setMessage] = useState<string | null>(null);
  const show = (text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage(null), timeout);
  };
  return { message, show };
}
