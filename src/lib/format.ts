import type { Locale } from './types';

const NUM_LOCALE: Record<Locale, string> = {
  ar: 'ar-EG-u-nu-latn',
  en: 'en-GB',
};

export function formatMinor(
  minor: number,
  opts: { sign?: 'auto' | 'always' | 'none'; decimals?: number } = {},
): string {
  const { sign = 'auto', decimals = 2 } = opts;
  const abs = Math.abs(minor) / 100;
  const body = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(abs);

  if (minor < 0) return `−${body}`;
  if (sign === 'always' && minor > 0) return `+${body}`;
  return body;
}

export function currencyLabel(locale: Locale): string {
  return locale === 'ar' ? 'ج.م' : 'EGP';
}

function intlLocale(locale: Locale) {
  return NUM_LOCALE[locale];
}

export function formatDate(
  iso: string,
  locale: Locale,
  variant: 'long' | 'medium' | 'short' | 'datetime' | 'time' | 'full' = 'medium',
): string {
  const date = new Date(iso);
  const loc = intlLocale(locale);
  if (Number.isNaN(date.getTime())) return iso;

  if (variant === 'datetime') {
    return new Intl.DateTimeFormat(loc, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  }
  if (variant === 'time') {
    return new Intl.DateTimeFormat(loc, { hour: 'numeric', minute: '2-digit' }).format(date);
  }
  if (variant === 'short') {
    return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short' }).format(date);
  }
  if (variant === 'long') {
    return new Intl.DateTimeFormat(loc, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  }
  if (variant === 'full') {
    return new Intl.DateTimeFormat(loc, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date);
  }
  return new Intl.DateTimeFormat(loc, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatPeriod(start: string, end: string, locale: Locale): string {
  return `${formatDate(start, locale, 'short')} – ${formatDate(end, locale, 'medium')}`;
}

export function isOverdue(iso: string, now = new Date()): boolean {
  return new Date(iso).getTime() < now.getTime();
}

export function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const escape = (value: string | number) => {
    const text = String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const csv = '\uFEFF' + rows.map((row) => row.map(escape).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function parseAmountToMinor(value: string): number | null {
  const cleaned = value.replace(/[,\s]/g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const minor = Math.round(Number(cleaned) * 100);
  return Number.isFinite(minor) ? minor : null;
}
