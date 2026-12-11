import { monthsBetween } from './dates';
import { estimateInstallmentAmount, isRecurringDebt, type DebtRecord } from './debt';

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

export function calculateDebtLoadPercent(monthlyInstallments: number, monthlyIncome: number | null): number | null {
  if (monthlyIncome === null || monthlyIncome <= 0) return null;
  return (monthlyInstallments / monthlyIncome) * 100;
}

export function classifyDebtLoad(debtLoadPercent: number): DebtLoadLevel {
  if (debtLoadPercent < HEALTHY_MAX_PERCENT) return 'healthy';
  if (debtLoadPercent < MODERATE_MAX_PERCENT) return 'moderate';
  return 'high';
}
