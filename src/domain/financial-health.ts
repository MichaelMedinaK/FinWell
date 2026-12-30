import { monthsBetween, startOfMonthOffset, toMonthKey } from './dates';
import { getDueInfo, isRecurringDebt, type DebtProgress, type DebtRecord, type DueInfo } from './debt';
import { dateInMonth, laterMonth, listPendingInstallments, type ScheduledDebt } from './debt-schedule';

/*
 * Umbrales de carga financiera (cuotas mensuales / ingreso mensual) usados como referencia
 * habitual por la banca: hasta 30% se considera sano y desde 50% compromete el presupuesto.
 */
export const HEALTHY_MAX_PERCENT = 30;
export const MODERATE_MAX_PERCENT = 50;

export type DebtLoadLevel = 'healthy' | 'moderate' | 'high';

export type InstallmentSource = ScheduledDebt;

// `monthOffset`: 0 = mes de `referenceDay`, 1 = mes siguiente, etc.
export function sumMonthlyInstallments(debts: readonly InstallmentSource[], referenceDay: Date, monthOffset: number = 0): number {
  return debts.reduce(
    (total, debt) =>
      listPendingInstallments(debt, referenceDay).reduce(
        (sum, installment) => (monthsBetween(referenceDay, installment.countsIn) === monthOffset ? sum + installment.amount : sum),
        total,
      ),
    0,
  );
}

function isSettledInMonth(debt: Pick<DebtRecord, 'paidAt'>, referenceDay: Date, monthOffset: number): boolean {
  return Boolean(debt.paidAt) && monthsBetween(referenceDay, debt.paidAt!) === monthOffset;
}

/*
 * Un movimiento cuenta en el mes de su fecha. Un ✓ adelantado cuenta en el mes del plan
 * y uno atrasado, en el mes en que se marcó.
 */
function listRowsPaidInMonth(debt: InstallmentSource, referenceDay: Date, monthOffset: number) {
  return (debt.months ?? []).filter((row) => {
    if (!row.paidAt) return false;
    const countsIn = row.checkedAmount > 0 ? laterMonth(row.month, row.paidAt) : row.paidAt;
    return monthsBetween(referenceDay, countsIn) === monthOffset;
  });
}

export interface MonthlyDebtPayment<T> extends DueInfo {
  debt: T;
  /** Mes del plan al que pertenece el pago. */
  month: Date;
  /** Vencimiento que corresponde al mes consultado, no necesariamente el próximo de la deuda. */
  dueDate: Date;
  amount: number;
  /** Cuotas que quedan después de la de este mes. */
  installmentsAfter: number;
  isPaid: boolean;
  /** Parte pagada con ✓, que se puede revertir. */
  checkedAmount: number;
}

/*
 * Detalle de lo que compone el mes: las cuotas pendientes que vencen en él (ordenadas por fecha)
 * y, al final, lo pagado en ese mes.
 */
export function listMonthlyDebtPayments<T extends InstallmentSource>(
  debts: readonly T[],
  referenceDay: Date,
  monthOffset: number,
): MonthlyDebtPayment<T>[] {
  const payments = debts.flatMap((debt) => {
    const entry = (month: Date, dueDate: Date, amount: number, installmentsAfter: number, isPaid: boolean, checkedAmount = 0) => ({
      debt, month, dueDate, amount, installmentsAfter, isPaid, checkedAmount, ...getDueInfo(dueDate, referenceDay),
    });

    const paid = listRowsPaidInMonth(debt, referenceDay, monthOffset).map((row) =>
      entry(row.month, dateInMonth(row.month, debt.dueDate), row.paidAmount, 0, true, row.checkedAmount),
    );
    if (debt.paidAt) {
      const settled = isSettledInMonth(debt, referenceDay, monthOffset) && debt.totalAmount > 0;
      return settled ? [...paid, entry(startOfMonthOffset(debt.paidAt, 0), debt.dueDate, debt.totalAmount, 0, true)] : paid;
    }

    const installments = listPendingInstallments(debt, referenceDay);
    const pending = installments.flatMap((installment, index) => {
      if (monthsBetween(referenceDay, installment.countsIn) !== monthOffset) return [];
      const installmentsAfter = isRecurringDebt(debt.type) ? 0 : installments.length - index - 1;
      return [entry(installment.month, installment.dueDate, installment.amount, installmentsAfter, false)];
    });
    return [...pending, ...paid];
  });

  return payments.sort(
    (first, second) => Number(first.isPaid) - Number(second.isPaid) || first.dueDate.getTime() - second.dueDate.getTime(),
  );
}

export type PaymentSortKey = 'dueDate' | 'name' | 'amount';

// Lo pagado queda al final en cualquier orden; el monto va de mayor a menor.
export function sortMonthlyPayments<T extends { name: string }>(
  payments: readonly MonthlyDebtPayment<T>[],
  key: PaymentSortKey,
  locale: string,
): MonthlyDebtPayment<T>[] {
  const byDate = (first: MonthlyDebtPayment<T>, second: MonthlyDebtPayment<T>) => first.dueDate.getTime() - second.dueDate.getTime();
  const compare: Record<PaymentSortKey, typeof byDate> = {
    dueDate: byDate,
    name: (first, second) => first.debt.name.localeCompare(second.debt.name, locale) || byDate(first, second),
    amount: (first, second) => second.amount - first.amount || byDate(first, second),
  };
  return [...payments].sort((first, second) => Number(first.isPaid) - Number(second.isPaid) || compare[key](first, second));
}

// Mínimo de la proyección de deudas: mes actual más los seis siguientes.
export const DEBT_PROJECTION_MONTHS = 7;
// Tope para que una deuda con muchas cuotas no genere una lista de meses interminable.
export const MAX_DEBT_PROJECTION_MONTHS = 60;

export interface ProjectionMonth {
  offset: number;
  key: string;
  start: Date;
}

// La proyección se extiende hasta el mes de la última cuota pendiente (los gastos sin fecha de fin no la alargan).
export function countProjectionMonths(debts: readonly InstallmentSource[], referenceDay: Date): number {
  const lastInstallmentMonths = debts
    .filter((debt) => !isRecurringDebt(debt.type) || debt.endMonth)
    .map((debt) => {
      const last = listPendingInstallments(debt, referenceDay).at(-1);
      return last ? monthsBetween(referenceDay, last.countsIn) + 1 : 0;
    });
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
 * Lo pagado en el mes son los pagos registrados con fecha en ese mes, los meses marcados con ✓ y el saldo de las
 * deudas marcadas como pagadas en ese mes; lo que falta son las cuotas pendientes que vencen en él.
 */
export function summarizeMonthlyDebtProgress(
  debts: readonly InstallmentSource[],
  monthPayments: number,
  referenceDay: Date,
  monthOffset: number,
): DebtProgress {
  const remaining = sumMonthlyInstallments(debts, referenceDay, monthOffset);
  const settled = debts.reduce((total, debt) => (isSettledInMonth(debt, referenceDay, monthOffset) ? total + debt.totalAmount : total), 0);
  const checked = debts
    .flatMap((debt) => listRowsPaidInMonth(debt, referenceDay, monthOffset))
    .reduce((total, row) => total + row.checkedAmount, 0);
  const paid = monthPayments + settled + checked;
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
