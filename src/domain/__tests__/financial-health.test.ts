import { describe, expect, it } from 'vitest';
import {
  calculateDebtLoadPercent,
  classifyDebtLoad,
  countProjectionMonths,
  DEBT_PROJECTION_MONTHS,
  listMonthlyDebtPayments,
  listProjectionMonths,
  MAX_DEBT_PROJECTION_MONTHS,
  resolveProjectionMonth,
  sortMonthlyPayments,
  summarizeMonthlyDebtProgress,
  sumMonthlyInstallments,
} from '../financial-health';

const REFERENCE_DAY = new Date(Date.UTC(2026, 11, 8));
const debt = (overrides: Partial<Parameters<typeof summarizeMonthlyDebtProgress>[0][number]> = {}) => ({
  type: 'INSTALLMENT_PURCHASE',
  totalAmount: 300000,
  remainingInstallments: 3,
  dueDate: new Date(Date.UTC(2026, 11, 20)),
  ...overrides,
});

describe('sumMonthlyInstallments', () => {
  it('suma la cuota estimada de las deudas que vencen en el mes', () => {
    const debts = [debt(), debt({ type: 'DEBT', totalAmount: 50000, remainingInstallments: 1 })];
    expect(sumMonthlyInstallments(debts, REFERENCE_DAY)).toBe(150000);
  });

  it('devuelve 0 sin deudas', () => {
    expect(sumMonthlyInstallments([], REFERENCE_DAY)).toBe(0);
  });

  it('una tarjeta que vence el mes próximo suma solo en ese mes', () => {
    const card = debt({ type: 'CREDIT_CARD', totalAmount: 90000, remainingInstallments: 1, dueDate: new Date(Date.UTC(2027, 0, 10)) });
    expect(sumMonthlyInstallments([card], REFERENCE_DAY, 0)).toBe(0);
    expect(sumMonthlyInstallments([card], REFERENCE_DAY, 1)).toBe(90000);
    expect(sumMonthlyInstallments([card], REFERENCE_DAY, 2)).toBe(0);
  });

  it('las cuotas restantes ocupan meses consecutivos', () => {
    const purchase = debt();
    expect([0, 1, 2, 3].map((offset) => sumMonthlyInstallments([purchase], REFERENCE_DAY, offset))).toEqual([100000, 100000, 100000, 0]);
  });

  it('un pago vencido sigue pendiente y cuenta en el mes actual', () => {
    const overdue = debt({ type: 'DEBT', remainingInstallments: 1, dueDate: new Date(Date.UTC(2026, 9, 5)) });
    expect(sumMonthlyInstallments([overdue], REFERENCE_DAY, 0)).toBe(300000);
    expect(sumMonthlyInstallments([overdue], REFERENCE_DAY, 1)).toBe(0);
  });

  it('un pago recurrente cuenta cada mes desde su vencimiento', () => {
    const rent = debt({ type: 'MONTHLY_RECURRING', totalAmount: 400000, remainingInstallments: 1, dueDate: new Date(Date.UTC(2027, 0, 5)) });
    expect([0, 1, 5].map((offset) => sumMonthlyInstallments([rent], REFERENCE_DAY, offset))).toEqual([0, 400000, 400000]);
  });
});

describe('calculateDebtLoadPercent', () => {
  it('calcula el porcentaje del ingreso destinado a cuotas', () => {
    expect(calculateDebtLoadPercent(250000, 1000000)).toBe(25);
  });

  it('devuelve null si no hay ingreso declarado o es 0', () => {
    expect(calculateDebtLoadPercent(100000, null)).toBeNull();
    expect(calculateDebtLoadPercent(100000, 0)).toBeNull();
  });
});

describe('classifyDebtLoad', () => {
  it.each([
    [0, 'healthy'],
    [29.9, 'healthy'],
    [30, 'moderate'],
    [49.9, 'moderate'],
    [50, 'high'],
    [120, 'high'],
  ] as const)('%s%% es %s', (percent, expected) => {
    expect(classifyDebtLoad(percent)).toBe(expected);
  });
});

describe('projection months', () => {
  it('lists the current month and the next six months', () => {
    expect(listProjectionMonths(REFERENCE_DAY).map((month) => month.key)).toEqual(['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06']);
  });

  it('extends the projection to the month of the last pending installment', () => {
    const loan = debt({ remainingInstallments: 8, dueDate: new Date(Date.UTC(2027, 0, 10)) });
    const rent = debt({ type: 'MONTHLY_RECURRING', dueDate: new Date(Date.UTC(2027, 0, 5)) });
    expect(countProjectionMonths([loan, rent], REFERENCE_DAY)).toBe(9);
    expect(countProjectionMonths([rent], REFERENCE_DAY)).toBe(DEBT_PROJECTION_MONTHS);
    expect(countProjectionMonths([debt({ remainingInstallments: 500 })], REFERENCE_DAY)).toBe(MAX_DEBT_PROJECTION_MONTHS);
  });

  it('falls back to the current month for missing or out-of-range months', () => {
    const months = listProjectionMonths(REFERENCE_DAY);
    expect(resolveProjectionMonth('2027-02', months).offset).toBe(2);
    expect(resolveProjectionMonth('2027-07', months).offset).toBe(0);
    expect(resolveProjectionMonth(undefined, months).offset).toBe(0);
  });
});

describe('listMonthlyDebtPayments', () => {
  const date = (year: number, month: number, day: number) => new Date(Date.UTC(year, month - 1, day));

  it('projects the due date and installment of each debt into the selected month', () => {
    const purchase = debt({ dueDate: date(2026, 12, 31) });
    const rent = debt({ type: 'MONTHLY_RECURRING', totalAmount: 40000, remainingInstallments: 1, dueDate: date(2027, 1, 5) });

    expect(listMonthlyDebtPayments([purchase, rent], REFERENCE_DAY, 2)).toMatchObject([
      { debt: rent, dueDate: date(2027, 2, 5), amount: 40000, installmentsAfter: 0 },
      { debt: purchase, dueDate: date(2027, 2, 28), amount: 100000, installmentsAfter: 0 },
    ]);
    expect(listMonthlyDebtPayments([purchase, rent], REFERENCE_DAY, 3)).toMatchObject([{ debt: rent }]);
  });

  it('keeps the real date of an overdue payment in the current month', () => {
    const overdue = debt({ dueDate: date(2026, 10, 5) });
    expect(listMonthlyDebtPayments([overdue], REFERENCE_DAY, 0)).toMatchObject([{ dueDate: date(2026, 10, 5), status: 'overdue', installmentsAfter: 2 }]);
    expect(listMonthlyDebtPayments([overdue], REFERENCE_DAY, 1)).toMatchObject([{ dueDate: date(2027, 1, 5), installmentsAfter: 1 }]);
  });

  it('lists debts settled in the month after the pending ones', () => {
    const settled = debt({ paidAt: date(2026, 12, 3), dueDate: date(2026, 12, 1) });
    const pending = debt();
    expect(listMonthlyDebtPayments([settled, pending], REFERENCE_DAY, 0).map((payment) => payment.debt)).toEqual([pending, settled]);
    expect(listMonthlyDebtPayments([settled], REFERENCE_DAY, 1)).toEqual([]);
  });
});

describe('sortMonthlyPayments', () => {
  const named = (name: string, totalAmount: number, day: number, paidAt: Date | null = null) => ({
    ...debt({ type: 'DEBT', totalAmount, remainingInstallments: 1, dueDate: new Date(Date.UTC(2026, 11, day)), paidAt }),
    name,
  });
  const payments = listMonthlyDebtPayments(
    [named('Luz', 50, 10), named('Árbol', 300, 20), named('Gas', 90, 15), named('Agua', 900, 5, new Date(Date.UTC(2026, 11, 2)))],
    REFERENCE_DAY,
    0,
  );

  it.each([
    ['dueDate', ['Luz', 'Gas', 'Árbol', 'Agua']],
    ['name', ['Árbol', 'Gas', 'Luz', 'Agua']],
    ['amount', ['Árbol', 'Gas', 'Luz', 'Agua']],
  ] as const)('sorts by %s keeping what is already paid at the end', (key, expected) => {
    expect(sortMonthlyPayments(payments, key, 'es-CL').map((payment) => payment.debt.name)).toEqual(expected);
  });
});

describe('summarizeMonthlyDebtProgress', () => {
  const debts = [
    debt(),
    debt({ type: 'MONTHLY_RECURRING', totalAmount: 40000, remainingInstallments: 1, dueDate: new Date(Date.UTC(2027, 0, 5)), paidAt: null }),
    debt({ type: 'DEBT', totalAmount: 70000, remainingInstallments: 1, paidAt: new Date(Date.UTC(2026, 11, 3, 15)) }),
  ];

  it('counts only installments due in the month and payments made in it', () => {
    expect(summarizeMonthlyDebtProgress(debts, 30000, REFERENCE_DAY, 0)).toEqual({ total: 200000, paid: 100000, remaining: 100000, paidPercent: 50 });
  });

  it('projects a future month with only its pending installments', () => {
    expect(summarizeMonthlyDebtProgress(debts, 0, REFERENCE_DAY, 1)).toEqual({ total: 140000, paid: 0, remaining: 140000, paidPercent: 0 });
    expect(summarizeMonthlyDebtProgress(debts, 0, REFERENCE_DAY, 3)).toEqual({ total: 40000, paid: 0, remaining: 40000, paidPercent: 0 });
  });
});