import { describe, expect, it } from 'vitest';
import { parseDateOnly, toMonthKey } from '../dates';
import { withSchedule, type ScheduledDebt } from '../debt-schedule';
import { listDebtMonthReport } from '../debt-report';

const date = (value: string) => parseDateOnly(value)!;
const REFERENCE_DAY = date('2026-12-08');

const report = (debt: ScheduledDebt, monthCount = 3) =>
  listDebtMonthReport(
    withSchedule([{ id: '1', name: 'Alquiler', ...debt }], REFERENCE_DAY),
    REFERENCE_DAY,
    monthCount,
  ).map((row) => [toMonthKey(row.month), row.paid, row.pending]);

const rent: ScheduledDebt = { type: 'MONTHLY_RECURRING', totalAmount: 100, remainingInstallments: 1, dueDate: date('2026-12-10') };

describe('listDebtMonthReport', () => {
  it('lista lo pagado y lo pendiente de cada mes, hasta el horizonte pedido', () => {
    const paidNovember = { month: date('2026-11-01'), amount: 90, paidAmount: 90, checkedAmount: 90, paidAt: date('2026-11-09') };
    const partialDecember = { month: date('2026-12-01'), amount: 100, paidAmount: 40, checkedAmount: 0, paidAt: null };

    expect(report({ ...rent, months: [paidNovember, partialDecember] })).toEqual([
      ['2026-11', 90, 0],
      ['2026-12', 40, 60],
      ['2027-01', 0, 100],
      ['2027-02', 0, 100],
    ]);
  });

  it('incluye una deuda marcada como pagada en el mes en que se pagó', () => {
    expect(report({ ...rent, paidAt: date('2026-12-05') })).toEqual([['2026-12', 100, 0]]);
  });
});
