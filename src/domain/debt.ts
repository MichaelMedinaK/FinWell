import { addMonths, daysBetween } from './dates';

export const ALERT_WINDOW_DAYS = 5;
const URGENT_THRESHOLD_DAYS = 2;

export const DEBT_TYPES = ['DEBT', 'INSTALLMENT_PURCHASE', 'CREDIT_CARD', 'MONTHLY_RECURRING'] as const;
export type DebtType = (typeof DEBT_TYPES)[number];

export const DEBT_TYPE_LABELS: Record<DebtType, string> = {
  DEBT: 'Deuda',
  INSTALLMENT_PURCHASE: 'Compra en cuotas',
  CREDIT_CARD: 'Tarjeta de crédito',
  MONTHLY_RECURRING: 'Pago mensual recurrente',
};

const INSTALLMENT_DEBT_TYPES: readonly DebtType[] = ['INSTALLMENT_PURCHASE', 'CREDIT_CARD'];

export function isDebtType(value: unknown): value is DebtType {
  return typeof value === 'string' && (DEBT_TYPES as readonly string[]).includes(value);
}

export function usesInstallments(type: string): boolean {
  return (INSTALLMENT_DEBT_TYPES as readonly string[]).includes(type);
}

/*
 * En el formulario, "Cuotas restantes" no incluye la cuota de la fecha límite (la actual); en la base
 * `remainingInstallments` guarda todos los pagos pendientes, así que ambas cifras difieren en esa cuota.
 */
const CURRENT_INSTALLMENT = 1;

export function toPendingInstallments(installmentsAfterCurrent: number): number {
  return installmentsAfterCurrent + CURRENT_INSTALLMENT;
}

export function toInstallmentsAfterCurrent(pendingInstallments: number): number {
  return Math.max(pendingInstallments - CURRENT_INSTALLMENT, 0);
}

// Se repite cada mes sin fecha de término (alquiler, luz…): el monto es la cuota mensual, no un saldo que baje.
export function isRecurringDebt(type: string): boolean {
  return type === 'MONTHLY_RECURRING';
}

export function getDebtTypeLabel(type: string): string {
  return isDebtType(type) ? DEBT_TYPE_LABELS[type] : type;
}

export type DueStatus = 'overdue' | 'urgent' | 'soon' | 'ok';

export interface DueInfo {
  daysUntilDue: number;
  status: DueStatus;
}

export interface DebtRecord {
  id: string;
  name: string;
  type: string;
  totalAmount: number;
  remainingInstallments: number;
  dueDate: Date;
  paidAt?: Date | null;
}

export type DebtWithDueInfo<T extends DebtRecord = DebtRecord> = T & DueInfo;

export function classifyDueStatus(daysUntilDue: number): DueStatus {
  if (daysUntilDue < 0) return 'overdue';
  if (daysUntilDue <= URGENT_THRESHOLD_DAYS) return 'urgent';
  if (daysUntilDue <= ALERT_WINDOW_DAYS) return 'soon';
  return 'ok';
}

export function getDueInfo(dueDate: Date, referenceDay: Date): DueInfo {
  const daysUntilDue = daysBetween(referenceDay, dueDate);
  return { daysUntilDue, status: classifyDueStatus(daysUntilDue) };
}

export function withDueInfo<T extends DebtRecord>(debts: readonly T[], referenceDay: Date): DebtWithDueInfo<T>[] {
  return debts.map((debt) => ({ ...debt, ...getDueInfo(debt.dueDate, referenceDay) }));
}

/*
 * Incluye también las deudas ya vencidas: un pago atrasado requiere más atención
 * que uno próximo, por lo que no debe desaparecer del panel de avisos.
 */
export function selectDebtsNeedingAttention<T extends DebtRecord>(
  debts: readonly T[],
  referenceDay: Date,
  windowDays: number = ALERT_WINDOW_DAYS,
): DebtWithDueInfo<T>[] {
  return withDueInfo(debts, referenceDay)
    .filter((debt) => debt.daysUntilDue <= windowDays)
    .sort((first, second) => first.daysUntilDue - second.daysUntilDue);
}

export function estimateInstallmentAmount(debt: Pick<DebtRecord, 'totalAmount' | 'remainingInstallments'>): number {
  return debt.remainingInstallments > 0 ? debt.totalAmount / debt.remainingInstallments : debt.totalAmount;
}

export type DebtSortKey = 'name' | 'totalAmount' | 'remainingInstallments' | 'installmentAmount' | 'dueDate' | 'status';

export interface DebtSort {
  key: DebtSortKey;
  direction: 'ascending' | 'descending';
}

const DUE_STATUS_RANK: Record<DueStatus, number> = { overdue: 0, urgent: 1, soon: 2, ok: 3 };

const DEBT_SORT_VALUES: Record<Exclude<DebtSortKey, 'name'>, (debt: DebtWithDueInfo) => number | null> = {
  totalAmount: (debt) => debt.totalAmount,
  remainingInstallments: (debt) => usesInstallments(debt.type) ? debt.remainingInstallments : null,
  installmentAmount: (debt) => usesInstallments(debt.type) || isRecurringDebt(debt.type) ? estimateInstallmentAmount(debt) : null,
  dueDate: (debt) => debt.dueDate.getTime(),
  status: (debt) => DUE_STATUS_RANK[debt.status],
};

export function sortDebts(
  debts: readonly DebtWithDueInfo[],
  { key, direction }: DebtSort,
  locale: string,
): DebtWithDueInfo[] {
  const sign = direction === 'ascending' ? 1 : -1;

  return [...debts].sort((first, second) => {
    const paidOrder = Number(Boolean(first.paidAt)) - Number(Boolean(second.paidAt));
    if (paidOrder !== 0 || first.paidAt) return paidOrder;

    if (key === 'name') return sign * first.name.localeCompare(second.name, locale);

    const firstValue = DEBT_SORT_VALUES[key](first);
    const secondValue = DEBT_SORT_VALUES[key](second);
    if (firstValue === null) return secondValue === null ? 0 : 1;
    if (secondValue === null) return -1;
    return sign * (firstValue - secondValue);
  });
}

export function sumOutstandingDebt(debts: readonly Pick<DebtRecord, 'totalAmount' | 'type'>[]): number {
  return debts.reduce((total, debt) => (isRecurringDebt(debt.type) ? total : total + debt.totalAmount), 0);
}

export interface FundsCoverage {
  /** Dinero disponible menos lo que falta por pagar: positivo sobra, negativo es lo que hay que conseguir. */
  difference: number;
  shortfall: number;
  surplus: number;
}

export function computeFundsCoverage(balance: number, outstandingDebt: number): FundsCoverage {
  const difference = balance - outstandingDebt;
  return { difference, shortfall: Math.max(-difference, 0), surplus: Math.max(difference, 0) };
}

export interface DebtProgress {
  total: number;
  paid: number;
  remaining: number;
  paidPercent: number;
}

export interface DebtPaymentOutcome {
  totalAmount: number;
  remainingInstallments: number;
  dueDate: Date;
}

// El saldo adeudado baja con cada pago y el vencimiento pasa al mes siguiente mientras queden cuotas.
// Un pago recurrente no consume saldo ni cuotas: solo avanza el vencimiento un mes.
export function applyInstallmentPayment(debt: Pick<DebtRecord, 'type' | 'totalAmount' | 'remainingInstallments' | 'dueDate'>, paidAmount: number): DebtPaymentOutcome {
  if (isRecurringDebt(debt.type)) {
    return { totalAmount: debt.totalAmount, remainingInstallments: debt.remainingInstallments, dueDate: addMonths(debt.dueDate, 1) };
  }
  const remainingInstallments = Math.max(debt.remainingInstallments - 1, 0);
  return {
    totalAmount: Math.max(debt.totalAmount - paidAmount, 0),
    remainingInstallments,
    dueDate: remainingInstallments > 0 ? addMonths(debt.dueDate, 1) : debt.dueDate,
  };
}
