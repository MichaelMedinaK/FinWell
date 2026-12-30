import { getDebtTypeLabel, isRecurringDebt } from '@/domain/debt';
import { listDebtMonthReport, type DebtMonthReportRow } from '@/domain/debt-report';
import type { DebtView } from '@/domain/debt-schedule';
import { countProjectionMonths } from '@/domain/financial-health';
import { formatMonthYear } from '@/lib/format';
import { buildSheet, type ExcelColumn } from './excel';

function describeStatus(debt: DebtView): string {
  if (debt.paidAt) return 'Pagada';
  if (debt.nextAmount !== null) return 'Pendiente';
  return isRecurringDebt(debt.type) ? 'Terminada' : 'Sin planificar';
}

const DEBT_COLUMNS: readonly ExcelColumn<DebtView>[] = [
  { header: 'Concepto', width: 30, value: (debt) => debt.name },
  { header: 'Tipo', width: 24, value: (debt) => getDebtTypeLabel(debt.type) },
  { header: 'Estado', width: 16, value: describeStatus },
  { header: 'Monto mensual o saldo', width: 24, value: (debt) => debt.totalAmount },
  { header: 'Próximo vencimiento', width: 22, value: (debt) => (debt.nextAmount === null ? null : debt.dueDate) },
  { header: 'Próximo pago', width: 16, value: (debt) => debt.nextAmount },
  {
    header: 'Se repite hasta',
    width: 22,
    value: (debt) => {
      if (!isRecurringDebt(debt.type)) return null;
      return debt.endMonth ? formatMonthYear(debt.endMonth) : 'Sin fecha de fin';
    },
  },
  { header: 'Sin planificar', width: 16, value: (debt) => debt.unplanned || null },
];

const MONTH_COLUMNS: readonly ExcelColumn<DebtMonthReportRow>[] = [
  { header: 'Mes', width: 22, value: (row) => formatMonthYear(row.month) },
  { header: 'Concepto', width: 30, value: (row) => row.name },
  { header: 'Vence', width: 14, value: (row) => row.dueDate },
  { header: 'Pagado', width: 16, value: (row) => row.paid },
  { header: 'Por pagar', width: 16, value: (row) => row.pending },
];

export function buildDebtSheets(debts: readonly DebtView[], referenceDay: Date) {
  // Mismo horizonte que el selector de mes de Deudas.
  const monthCount = countProjectionMonths(debts.filter((debt) => !debt.paidAt), referenceDay);
  return [
    buildSheet('Deudas', DEBT_COLUMNS, debts),
    buildSheet('Pagos por mes', MONTH_COLUMNS, listDebtMonthReport(debts, referenceDay, monthCount)),
  ];
}
