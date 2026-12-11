import { addDays, startOfMonthOffset, toDateKey, toMonthKey } from './dates';

export const TRANSACTION_TYPES = ['INCOME', 'EXPENSE'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  INCOME: 'Entrada',
  EXPENSE: 'Salida',
};

export function isTransactionType(value: unknown): value is TransactionType {
  return typeof value === 'string' && (TRANSACTION_TYPES as readonly string[]).includes(value);
}

export const DEBT_PAYMENT_SUBTYPE = 'DEBT_PAYMENT';
export const ANT_CASH_SUBTYPE = 'ANT_CASH';
export const ANT_CARD_SUBTYPE = 'ANT_CARD';

// Los gastos hormiga son solo un informe: suman a las salidas del mes pero no mueven ningún saldo ni cuenta.
export const INFORMATIONAL_SUBTYPES: readonly string[] = [ANT_CASH_SUBTYPE, ANT_CARD_SUBTYPE];

export function isInformationalExpense(type: string, subtype: string | null | undefined): boolean {
  return type === 'EXPENSE' && subtype != null && INFORMATIONAL_SUBTYPES.includes(subtype);
}

// Las opciones viven en la base (TransactionSubtype) y las administra un ADMIN; estas son las iniciales de la migración.
export interface TransactionSubtypeOption {
  type: TransactionType;
  code: string;
  label: string;
  requiresDescription: boolean;
}

export const DEFAULT_TRANSACTION_SUBTYPES: readonly TransactionSubtypeOption[] = [
  { type: 'EXPENSE', code: 'DAILY', label: 'Gasto diario', requiresDescription: true },
  { type: 'EXPENSE', code: DEBT_PAYMENT_SUBTYPE, label: 'Pago de deuda agendada', requiresDescription: false },
  { type: 'EXPENSE', code: 'FIXED', label: 'Gasto fijo (luz, agua, arriendo…)', requiresDescription: true },
  { type: 'EXPENSE', code: 'OTHER', label: 'Otro gasto', requiresDescription: true },
  { type: 'EXPENSE', code: ANT_CASH_SUBTYPE, label: 'Gasto hormiga (pagado al momento)', requiresDescription: true },
  { type: 'EXPENSE', code: ANT_CARD_SUBTYPE, label: 'Gasto hormiga con tarjeta (a pagar el próximo mes)', requiresDescription: true },
  { type: 'INCOME', code: 'FIXED', label: 'Sueldo', requiresDescription: false },
  { type: 'INCOME', code: 'VARIABLE', label: 'Ingreso informal', requiresDescription: true },
  { type: 'INCOME', code: 'OTHER', label: 'Otro ingreso', requiresDescription: true },
];

export function findSubtypeOption<T extends TransactionSubtypeOption>(options: readonly T[], type: string, code: string): T | undefined {
  return options.find((option) => option.type === type && option.code === code);
}

// El code se guarda en cada movimiento, por eso se deriva una sola vez del nombre y no cambia al renombrar la opción.
export function buildSubtypeCode(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export interface TransactionRecord {
  type: string;
  amount: number;
  date: Date;
}

export interface FlowTotals {
  income: number;
  expense: number;
  net: number;
}

export interface PeriodFlow extends FlowTotals {
  key: string;
  start: Date;
}

export interface FinancialSummary {
  today: FlowTotals;
  month: FlowTotals;
}

export function sumFlows(transactions: readonly TransactionRecord[]): FlowTotals {
  let income = 0;
  let expense = 0;
  for (const transaction of transactions) {
    if (transaction.type === 'INCOME') income += transaction.amount;
    else if (transaction.type === 'EXPENSE') expense += transaction.amount;
  }
  return { income, expense, net: income - expense };
}

function groupByKey<T extends TransactionRecord>(transactions: readonly T[], toKey: (date: Date) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const transaction of transactions) {
    const key = toKey(transaction.date);
    groups.set(key, [...(groups.get(key) ?? []), transaction]);
  }
  return groups;
}

export function summarizePeriod(transactions: readonly TransactionRecord[], referenceDay: Date): FinancialSummary {
  const dayKey = toDateKey(referenceDay);
  const monthKey = toMonthKey(referenceDay);
  return {
    today: sumFlows(transactions.filter((transaction) => toDateKey(transaction.date) === dayKey)),
    month: sumFlows(transactions.filter((transaction) => toMonthKey(transaction.date) === monthKey)),
  };
}

// Gastos hormiga con tarjeta del mes: lo que se verá en el estado de cuenta (informativo).
export function sumMonthCardExpenses(transactions: readonly (TransactionRecord & { subtype?: string | null })[], referenceDay: Date): number {
  const monthKey = toMonthKey(referenceDay);
  return transactions
    .filter((transaction) => transaction.type === 'EXPENSE' && transaction.subtype === ANT_CARD_SUBTYPE && toMonthKey(transaction.date) === monthKey)
    .reduce((total, transaction) => total + transaction.amount, 0);
}

export function buildDailyFlows(transactions: readonly TransactionRecord[], referenceDay: Date, days = 7): PeriodFlow[] {
  const groups = groupByKey(transactions, toDateKey);
  return Array.from({ length: days }, (_, index) => {
    const start = addDays(referenceDay, index - (days - 1));
    const key = toDateKey(start);
    return { key, start, ...sumFlows(groups.get(key) ?? []) };
  });
}

export function buildMonthlyFlows(transactions: readonly TransactionRecord[], referenceDay: Date, months = 6): PeriodFlow[] {
  const groups = groupByKey(transactions, toMonthKey);
  return Array.from({ length: months }, (_, index) => {
    const start = startOfMonthOffset(referenceDay, index - (months - 1));
    const key = toMonthKey(start);
    return { key, start, ...sumFlows(groups.get(key) ?? []) };
  });
}
