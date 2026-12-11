import { describe, expect, it } from 'vitest';
import { addDays, parseDateOnly } from '../dates';
import {
  classifyDueStatus,
  estimateInstallmentAmount,
  selectDebtsNeedingAttention,
  sortDebts,
  sumOutstandingDebt,
  summarizeDebtProgress,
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

describe('sortDebts', () => {
  const debts = withDueInfo([
    { ...buildDebt('rent', 8), name: 'Alquiler', type: 'MONTHLY_RECURRING', totalAmount: 100, remainingInstallments: 1 },
    { ...buildDebt('phone', 0), name: 'Teléfono', type: 'INSTALLMENT_PURCHASE', totalAmount: 80, remainingInstallments: 2 },
    { ...buildDebt('water', -1), name: 'Agua', totalAmount: 110, remainingInstallments: 1 },
    { ...buildDebt('card', 6), name: 'Tarjeta', type: 'CREDIT_CARD', totalAmount: 90, remainingInstallments: 3 },
    { ...buildDebt('paid', -10), paidAt: referenceDay },
  ], referenceDay);

  it.each([
    ['name', ['water', 'rent', 'card', 'phone'], ['phone', 'card', 'rent', 'water']],
    ['totalAmount', ['phone', 'card', 'rent', 'water'], ['water', 'rent', 'card', 'phone']],
    ['remainingInstallments', ['phone', 'card', 'rent', 'water'], ['card', 'phone', 'rent', 'water']],
    ['installmentAmount', ['card', 'phone', 'rent', 'water'], ['rent', 'phone', 'card', 'water']],
    ['dueDate', ['water', 'phone', 'card', 'rent'], ['rent', 'card', 'phone', 'water']],
    ['status', ['water', 'phone', 'rent', 'card'], ['rent', 'card', 'phone', 'water']],
  ] as const)('sorts pending debts by %s in both directions without mutating the input', (key, ascending, descending) => {
    expect(sortDebts(debts, { key, direction: 'ascending' }, 'es-CL').map((debt) => debt.id)).toEqual([...ascending, 'paid']);
    expect(sortDebts(debts, { key, direction: 'descending' }, 'es-CL').map((debt) => debt.id)).toEqual([...descending, 'paid']);
    expect(debts.map((debt) => debt.id)).toEqual(['rent', 'phone', 'water', 'card', 'paid']);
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

  it('splits the total into paid and remaining using registered payments and settled debts', () => {
    const progress = summarizeDebtProgress(
      [
        { totalAmount: 600, type: 'DEBT', paidAt: null },
        { totalAmount: 200, type: 'DEBT', paidAt: new Date() },
        { totalAmount: 500, type: 'MONTHLY_RECURRING', paidAt: null },
      ],
      200,
    );
    expect(progress).toEqual({ total: 1000, paid: 400, remaining: 600, paidPercent: 40 });
  });

  it('reports no progress when there are no debts', () => {
    expect(summarizeDebtProgress([], 0)).toEqual({ total: 0, paid: 0, remaining: 0, paidPercent: 0 });
  });
});

describe('usesInstallments', () => {
  it('applies only to installment purchases and credit cards', () => {
    expect(usesInstallments('INSTALLMENT_PURCHASE')).toBe(true);
    expect(usesInstallments('CREDIT_CARD')).toBe(true);
    expect(usesInstallments('DEBT')).toBe(false);
  });
});
