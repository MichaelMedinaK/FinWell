import { APP_CURRENCY, APP_LOCALE } from './config';

const percentFormatter = new Intl.NumberFormat(APP_LOCALE, { maximumFractionDigits: 2 });
const fullDateFormatter = new Intl.DateTimeFormat(APP_LOCALE, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const shortDateFormatter = new Intl.DateTimeFormat(APP_LOCALE, { day: 'numeric', month: 'short', timeZone: 'UTC' });
const weekdayFormatter = new Intl.DateTimeFormat(APP_LOCALE, { weekday: 'short', timeZone: 'UTC' });
const monthFormatter = new Intl.DateTimeFormat(APP_LOCALE, { month: 'short', timeZone: 'UTC' });
const monthYearFormatter = new Intl.DateTimeFormat(APP_LOCALE, { month: 'long', year: 'numeric', timeZone: 'UTC' });
const monthNameFormatter = new Intl.DateTimeFormat(APP_LOCALE, { month: 'long', timeZone: 'UTC' });

const currencyFormatters = new Map<string, Intl.NumberFormat>();

// Decimales que usa una moneda (CLP: 0; USD: 2).
export function currencyDecimals(currency: string): number {
  return new Intl.NumberFormat(APP_LOCALE, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
}

export const CURRENCY_DECIMALS = currencyDecimals(APP_CURRENCY);

export const CURRENCY_SYMBOL =
  new Intl.NumberFormat(APP_LOCALE, { style: 'currency', currency: APP_CURRENCY, currencyDisplay: 'narrowSymbol' })
    .formatToParts(0)
    .find((part) => part.type === 'currency')?.value ?? '$';

export function formatCurrency(amount: number, currency: string = APP_CURRENCY): string {
  let formatter = currencyFormatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat(APP_LOCALE, { style: 'currency', currency });
    currencyFormatters.set(currency, formatter);
  }
  return formatter.format(amount);
}

export function formatPercent(value: number): string {
  return `${percentFormatter.format(value)}%`;
}

export function formatDate(date: Date): string {
  return fullDateFormatter.format(date);
}

export function formatShortDate(date: Date): string {
  return shortDateFormatter.format(date);
}

export function formatDaysAgo(days: number): string {
  if (days <= 0) return 'hoy';
  if (days === 1) return 'ayer';
  return `hace ${days} días`;
}

export function formatWeekday(date: Date): string {
  return weekdayFormatter.format(date).replace('.', '');
}

export function formatMonth(date: Date): string {
  return monthFormatter.format(date).replace('.', '');
}

export function formatMonthYear(date: Date): string {
  return monthYearFormatter.format(date);
}

export function formatMonthName(date: Date): string {
  return monthNameFormatter.format(date);
}
