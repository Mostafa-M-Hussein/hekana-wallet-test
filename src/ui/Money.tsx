import { useLocale } from '../app/LocaleContext';
import { currencyLabel, formatMinor } from '../lib/format';

export type MoneyTone = 'auto' | 'in' | 'out' | 'neutral' | 'pending' | 'muted';

interface MoneyProps {
  minor: number;
  tone?: MoneyTone;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSign?: boolean;
  currency?: boolean;
  className?: string;
  label?: string;
}

export function Money({
  minor,
  tone = 'auto',
  size = 'md',
  showSign = false,
  currency = true,
  className = '',
  label,
}: MoneyProps) {
  const { locale } = useLocale();
  const resolved = tone === 'auto' ? (minor > 0 ? 'in' : minor < 0 ? 'out' : 'neutral') : tone;
  const sign = showSign && minor !== 0 ? 'always' : 'auto';
  const toneClass =
    resolved === 'in'
      ? 'is-pos'
      : resolved === 'out'
        ? 'is-neg'
        : resolved === 'pending'
          ? 'is-pending'
          : resolved === 'muted'
            ? 'is-muted'
            : 'is-neutral';
  const aria =
    label ??
    `${formatMinor(minor, { sign: 'auto' })} ${locale === 'ar' ? 'جنيه مصري' : 'Egyptian pounds'}`;

  return (
    <span className={`money ${toneClass} size-${size} ${className}`.trim()} aria-label={aria}>
      <span className="money-num">{formatMinor(minor, { sign })}</span>
      {currency && <span className="money-cur">{currencyLabel(locale)}</span>}
    </span>
  );
}
