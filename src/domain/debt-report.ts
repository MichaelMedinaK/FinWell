import { monthsBetween } from './dates';
import { dateInMonth, listPendingInstallments, listRecordedMonths, roundMoney, type DebtView } from './debt-schedule';

export interface DebtMonthReportRow {
  name: string;
  month: Date;
  dueDate: Date;
  paid: number;
  pending: number;
}

/*
 * Una fila por deuda y mes: todo lo pagado que quedó registrado y lo pendiente de los próximos
 * `monthCount` meses (un gasto sin fecha de fin no termina nunca).
 */
export function listDebtMonthReport(
  debts: readonly DebtView[],
  referenceDay: Date,
  monthCount: number,
): DebtMonthReportRow[] {
  const rows = debts.flatMap((debt) => {
    const byMonth = new Map<number, DebtMonthReportRow>();
    const rowFor = (month: Date, dueDate: Date) => {
      let row = byMonth.get(month.getTime());
      if (!row) {
        row = { name: debt.name, month, dueDate, paid: 0, pending: 0 };
        byMonth.set(month.getTime(), row);
      }
      return row;
    };

    for (const recorded of listRecordedMonths(debt)) {
      if (recorded.paidAmount > 0) rowFor(recorded.month, dateInMonth(recorded.month, debt.dueDate)).paid = recorded.paidAmount;
    }
    for (const installment of listPendingInstallments(debt, referenceDay)) {
      if (monthsBetween(referenceDay, installment.countsIn) >= monthCount) continue;
      const row = rowFor(installment.month, installment.dueDate);
      row.dueDate = installment.dueDate;
      row.pending = roundMoney(installment.amount);
    }
    return [...byMonth.values()];
  });

  return rows.sort((first, second) => first.month.getTime() - second.month.getTime() || first.dueDate.getTime() - second.dueDate.getTime());
}
