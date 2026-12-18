import { monthsBetween, startOfMonthOffset, toMonthKey } from './dates';
import { estimateInstallmentAmount, isRecurringDebt, type DebtProgress, type DebtRecord } from './debt';

/*
 * Umbrales de carga financiera (cuotas mensuales / ingreso mensual) usados como referencia
 * habitual por la banca: hasta 30% se considera sano y desde 50% compromete el presupuesto.
 */
export const HEALTHY_MAX_PERCENT = 30;
export const MODERATE_MAX_PERCENT = 50;

export type DebtLoadLevel = 'healthy' | 'moderate' | 'high';

export type InstallmentSource = Pick<DebtRecord, 'type' | 'totalAmount' | 'remainingInstallments' | 'dueDate'>;

/*
 * Cada cuota pertenece al mes de su vencimiento: una tarjeta que vence el mes próximo suma en ese mes,
 * no en el actual. Un pago ya vencido sigue pendiente, así que cuenta en el mes actual. Las cuotas
 * restantes ocupan meses consecutivos desde el primero; un pago recurrente no tiene fin.
 */
function isInstallmentDueInMonth(debt: InstallmentSource, referenceDay: Date, monthOffset: number): boolean {
  const firstMonthOffset = Math.max(monthsBetween(referenceDay, debt.dueDate), 0);
  if (monthOffset < firstMonthOffset) return false;
  return isRecurringDebt(debt.type) || monthOffset < firstMonthOffset + debt.remainingInstallments;
}

// `monthOffset`: 0 = mes de `referenceDay`, 1 = mes siguiente, etc.
export function sumMonthlyInstallments(debts: readonly InstallmentSource[], referenceDay: Date, monthOffset: number = 0): number {
  return debts.reduce((total, debt) => (isInstallmentDueInMonth(debt, referenceDay, monthOffset) ? total + estimateInstallmentAmount(debt) : total), 0);
}

// Mínimo de la proyección de deudas: mes actual más los tres siguientes.
export const DEBT_PROJECTION_MONTHS = 4;
// Tope para que una deuda con muchas cuotas no genere una lista de meses interminable.
export const MAX_DEBT_PROJECTION_MONTHS = 60;

export interface ProjectionMonth {
  offset: number;
  key: string;
  start: Date;
}

// La proyección se extiende hasta el mes de la última cuota pendiente (los recurrentes no la alargan).
export function countProjectionMonths(debts: readonly InstallmentSource[], referenceDay: Date): number {
  const lastInstallmentMonths = debts
    .filter((debt) => !isRecurringDebt(debt.type))
    .map((debt) => Math.max(monthsBetween(referenceDay, debt.dueDate), 0) + debt.remainingInstallments);
  return Math.min(Math.max(DEBT_PROJECTION_MONTHS, ...lastInstallmentMonths), MAX_DEBT_PROJECTION_MONTHS);
}

export function listProjectionMonths(referenceDay: Date, monthCount: number = DEBT_PROJECTION_MONTHS): ProjectionMonth[] {
  return Array.from({ length: monthCount }, (_, offset) => {
    const start = startOfMonthOffset(referenceDay, offset);
    return { offset, key: toMonthKey(start), start };
  });
}

export function resolveProjectionMonth(monthKey: unknown, months: readonly ProjectionMonth[]): ProjectionMonth {
  return months.find((month) => month.key === monthKey) ?? months[0];
}

/*
 * Lo pagado en el mes son los pagos registrados con fecha en ese mes más el saldo de las deudas marcadas
 * como pagadas en ese mes; lo que falta son las cuotas pendientes que vencen en él (como la carga de deudas).
 */
export function summarizeMonthlyDebtProgress(
  debts: readonly (InstallmentSource & Pick<DebtRecord, 'paidAt'>)[],
  monthPayments: number,
  referenceDay: Date,
  monthOffset: number,
): DebtProgress {
  const remaining = sumMonthlyInstallments(debts.filter((debt) => !debt.paidAt), referenceDay, monthOffset);
  const settled = debts.reduce((total, debt) => (debt.paidAt && monthsBetween(referenceDay, debt.paidAt) === monthOffset ? total + debt.totalAmount : total), 0);
  const paid = monthPayments + settled;
  const total = paid + remaining;
  return { total, paid, remaining, paidPercent: total > 0 ? Math.round((paid / total) * 100) : 0 };
}

export function calculateDebtLoadPercent(monthlyInstallments: number, monthlyIncome: number | null): number | null {
  if (monthlyIncome === null || monthlyIncome <= 0) return null;
  return (monthlyInstallments / monthlyIncome) * 100;
}

export function classifyDebtLoad(debtLoadPercent: number): DebtLoadLevel {
  if (debtLoadPercent < HEALTHY_MAX_PERCENT) return 'healthy';
  if (debtLoadPercent < MODERATE_MAX_PERCENT) return 'moderate';
  return 'high';
}
