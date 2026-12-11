import { describe, expect, it } from 'vitest';
import { applyPersonalDebtPayment, remainingPersonalDebt, reviseAmountSettled } from '../personal-debt';

describe('personal debt amount revision', () => {
  it('rejects an amount below what was already paid', () => {
    expect(reviseAmountSettled({ amount: 100, paidAmount: 60, settled: false }, 50)).toBeNull();
  });

  it('reopens a settled debt when the amount grows past the paid total', () => {
    expect(reviseAmountSettled({ amount: 100, paidAmount: 100, settled: true }, 150)).toBe(false);
  });

  it('settles when the new amount equals what was paid', () => {
    expect(reviseAmountSettled({ amount: 100, paidAmount: 60, settled: false }, 60)).toBe(true);
  });

  it('keeps the manual state when there are no payments', () => {
    expect(reviseAmountSettled({ amount: 100, paidAmount: 0, settled: true }, 80)).toBe(true);
  });
});

describe('personal debt payments', () => {
  it('discounts a partial payment from the remaining balance', () => {
    const outcome = applyPersonalDebtPayment({ amount: 1000, paidAmount: 0 }, 300);
    expect(outcome).toEqual({ paidAmount: 300, settled: false });
    expect(remainingPersonalDebt({ amount: 1000, paidAmount: 300 })).toBe(700);
  });

  it('settles the debt when the payments cover the full amount', () => {
    expect(applyPersonalDebtPayment({ amount: 1000, paidAmount: 300 }, 700)).toEqual({ paidAmount: 1000, settled: true });
  });

  it('rejects payments above the remaining balance or not positive', () => {
    expect(applyPersonalDebtPayment({ amount: 1000, paidAmount: 300 }, 701)).toBeNull();
    expect(applyPersonalDebtPayment({ amount: 1000, paidAmount: 0 }, 0)).toBeNull();
  });

  it('does not leave residual cents when adding decimal payments', () => {
    const first = applyPersonalDebtPayment({ amount: 0.3, paidAmount: 0 }, 0.1)!;
    expect(applyPersonalDebtPayment({ amount: 0.3, paidAmount: first.paidAmount }, 0.2)?.settled).toBe(true);
  });
});
