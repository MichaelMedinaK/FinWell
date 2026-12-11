import { daysBetween, toDateOnly, today } from './dates';

export const ACCOUNT_KINDS = ['BANK', 'WALLET', 'CASH', 'OTHER'] as const;
export type AccountKind = (typeof ACCOUNT_KINDS)[number];

export const ACCOUNT_KIND_LABELS: Record<AccountKind, string> = {
  BANK: 'Cuenta bancaria',
  WALLET: 'Billetera digital (Mercado Pago, etc.)',
  CASH: 'Efectivo / dinero físico',
  OTHER: 'Otra',
};

const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;

export function isAccountKind(value: unknown): value is AccountKind {
  return typeof value === 'string' && (ACCOUNT_KINDS as readonly string[]).includes(value);
}

export function isCurrencyCode(value: unknown): value is string {
  return typeof value === 'string' && CURRENCY_CODE_PATTERN.test(value);
}

export interface MovementRecord {
  type: string;
  amount: number;
}

export function computeAccountBalance(initialBalance: number, movements: readonly MovementRecord[]): number {
  return movements.reduce(
    (balance, movement) => (movement.type === 'INCOME' ? balance + movement.amount : movement.type === 'EXPENSE' ? balance - movement.amount : balance),
    initialBalance,
  );
}

// El dinero disponible es la suma de los saldos de las cuentas de esa moneda; los movimientos sin cuenta no cuentan.
export function sumAccountBalances(accounts: readonly { currency: string; balance: number }[], currency: string): number {
  return accounts.filter((account) => account.currency === currency).reduce((total, account) => total + account.balance, 0);
}

// Al confirmar el saldo real se recalcula el saldo inicial para no perder los movimientos ya registrados.
export function initialBalanceFor(targetBalance: number, movements: readonly MovementRecord[]): number {
  return targetBalance - computeAccountBalance(0, movements);
}

// Días que una cuenta puede pasar sin confirmar su saldo antes de recordárselo al usuario.
export const BALANCE_REMINDER_DAYS = 3;

export interface AccountBalanceRecord {
  id: string;
  name: string;
  balanceUpdatedAt: Date;
}

export interface StaleAccount {
  id: string;
  name: string;
  daysSinceUpdate: number;
}

export type BalanceReminder = { kind: 'NO_ACCOUNTS' } | { kind: 'STALE_BALANCES'; accounts: StaleAccount[] };

export function daysSinceBalanceUpdate(balanceUpdatedAt: Date, referenceDay: Date = today()): number {
  return Math.max(0, daysBetween(toDateOnly(balanceUpdatedAt), referenceDay));
}

export function buildBalanceReminder(accounts: readonly AccountBalanceRecord[], referenceDay: Date = today()): BalanceReminder | null {
  if (accounts.length === 0) return { kind: 'NO_ACCOUNTS' };

  const stale = accounts
    .map((account) => ({ id: account.id, name: account.name, daysSinceUpdate: daysSinceBalanceUpdate(account.balanceUpdatedAt, referenceDay) }))
    .filter((account) => account.daysSinceUpdate > BALANCE_REMINDER_DAYS)
    .sort((a, b) => b.daysSinceUpdate - a.daysSinceUpdate);

  return stale.length > 0 ? { kind: 'STALE_BALANCES', accounts: stale } : null;
}

