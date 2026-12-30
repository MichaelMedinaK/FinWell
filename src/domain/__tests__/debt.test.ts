import { describe, expect, it } from 'vitest';
import { addDays, parseDateOnly } from '../dates';
import {
  classifyDueStatus,
  computeFundsCoverage,
  estimateInstallmentAmount,
  selectDebtsNeedingAttention,
  sumOutstandingDebt,
  usesInstallments,
  withDueInfo,
  type DebtRecord,
} from '../debt';

const referenceDay = parseDateOnly('2026-10-23')!;

function buildDebt(id: string, daysFromReference: number): DebtRecord {
  return {
    id,
    name: `Deuda ${id}`,
    type: 'DEBT',
    totalAmount: 1000,
    remainingInstallments: 4,
    dueDate: addDays(referenceDay, daysFromReference),
  };
}

describe('classifyDueStatus', () => {
  it.each([
    [-1, 'overdue'],
    [0, 'urgent'],
    [2, 'urgent'],
    [3, 'soon'],
    [5, 'soon'],
    [6, 'ok'],
  ] as const)('classifies %i days as %s', (days, expected) => {
    expect(classifyDueStatus(days)).toBe(expected);
  });
});

describe('selectDebtsNeedingAttention', () => {
  it('returns overdue debts and debts due within 5 days, sorted by urgency', () => {
    const debts = [buildDebt('later', 6), buildDebt('soon', 5), buildDebt('today', 0), buildDebt('late', -2)];

    const result = selectDebtsNeedingAttention(debts, referenceDay);

    expect(result.map((debt) => debt.id)).toEqual(['late', 'today', 'soon']);
    expect(result.map((debt) => debt.status)).toEqual(['overdue', 'urgent', 'soon']);
  });

  it('returns an empty list when nothing is due', () => {
    expect(selectDebtsNeedingAttention([buildDebt('far', 30)], referenceDay)).toEqual([]);
  });
});

describe('debt amounts', () => {
  it('estimates the installment by dividing the total by remaining installments', () => {
    expect(estimateInstallmentAmount({ totalAmount: 1000, remainingInstallments: 4 })).toBe(250);
    expect(estimateInstallmentAmount({ totalAmount: 1000, remainingInstallments: 0 })).toBe(1000);
  });

  it('sums the outstanding debt, ignoring monthly recurring payments', () => {
    expect(
      sumOutstandingDebt([
        { totalAmount: 100, type: 'DEBT' },
        { totalAmount: 250.5, type: 'CREDIT_CARD' },
        { totalAmount: 500, type: 'MONTHLY_RECURRING' },
      ]),
    ).toBe(350.5);
  });

  it('computes how much money is missing or left over after paying every debt', () => {
    expect(computeFundsCoverage(300, 1000)).toEqual({ difference: -700, shortfall: 700, surplus: 0 });
    expect(computeFundsCoverage(1500, 1000)).toEqual({ difference: 500, surplus: 500, shortfall: 0 });
  });
});

describe('usesInstallments', () => {
  it('applies only to installment purchases and credit cards', () => {
    expect(usesInstallments('INSTALLMENT_PURCHASE')).toBe(true);
    expect(usesInstallments('CREDIT_CARD')).toBe(true);
    expect(usesInstallments('DEBT')).toBe(false);
  });
});
