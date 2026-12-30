import { describe, expect, it } from 'vitest';
import { DEFAULT_TRANSACTION_SUBTYPES } from '@/domain/transaction';
import { parseDebtInput } from '../debt-input';
import { parseMonthAmountInput } from '../debt-month-input';
import { parseTransactionInput as parseWithSubtypes } from '../transaction-input';

const parseTransactionInput = (values: Record<string, unknown>) => parseWithSubtypes(values, DEFAULT_TRANSACTION_SUBTYPES);

describe('parseDebtInput', () => {
  const plan = (...rows: [string, number][]) => JSON.stringify(rows.map(([month, amount]) => ({ month, amount })));
  const validValues = {
    name: '  Préstamo auto ',
    type: 'INSTALLMENT_PURCHASE',
    totalAmount: '450000',
    dueDate: '2026-10-25',
    plan: plan(['2026-10', 100000], ['2026-11', 150000]),
  };
  const recurring = { ...validValues, type: 'MONTHLY_RECURRING', plan: '' };

  it('returns normalized data and accepts an incomplete plan', () => {
    expect(parseDebtInput(validValues)).toEqual({
      success: true,
      data: {
        name: 'Préstamo auto',
        type: 'INSTALLMENT_PURCHASE',
        totalAmount: 450000,
        dueDate: new Date('2026-10-25T00:00:00.000Z'),
        endMonth: null,
        plan: [
          { month: new Date('2026-10-01T00:00:00.000Z'), amount: 100000 },
          { month: new Date('2026-11-01T00:00:00.000Z'), amount: 150000 },
        ],
      },
    });
  });

  it.each([
    ['assigns more than the balance', plan(['2026-10', 450001])],
    ['repeats a month', plan(['2026-10', 1], ['2026-10', 2])],
    ['has a month before the first payment', plan(['2026-09', 1])],
    ['has a month without amount', plan(['2026-10', 0])],
    ['is not valid JSON', '['],
  ])('rejects a plan that %s', (_case, serialized) => {
    const result = parseDebtInput({ ...validValues, plan: serialized });
    expect(!result.success && Object.keys(result.errors)).toEqual(['plan']);
  });

  it('reads the last month only when the monthly expense has an end', () => {
    const until = parseDebtInput({ ...recurring, duration: 'until', endMonth: '2027-03' });
    expect(until.success && until.data.endMonth).toEqual(new Date('2027-03-01T00:00:00.000Z'));
    const forever = parseDebtInput({ ...recurring, duration: 'forever', endMonth: '2027-03' });
    expect(forever.success && forever.data.endMonth).toBeNull();
  });

  it('keeps the monthly amounts of an expense with an end, even above the monthly amount', () => {
    const result = parseDebtInput({ ...recurring, duration: 'until', endMonth: '2027-03', plan: plan(['2026-11', 900000]) });
    expect(result.success && result.data.plan).toEqual([{ month: new Date('2026-11-01T00:00:00.000Z'), amount: 900000 }]);
  });

  it('rejects a missing or too early last month', () => {
    for (const endMonth of ['', '2026-08']) {
      const result = parseDebtInput({ ...recurring, duration: 'until', endMonth });
      expect(!result.success && Object.keys(result.errors)).toEqual(['endMonth']);
    }
  });

  it('reports every invalid field', () => {
    const result = parseDebtInput({ name: '', type: 'CREDIT_CARD', totalAmount: '-5', dueDate: 'x', plan: '{}' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(Object.keys(result.errors).sort()).toEqual(['dueDate', 'name', 'plan', 'totalAmount']);
    }
  });

  it('only allows new installments for loans, keeping the ones already saved', () => {
    const card = { ...validValues, name: 'Tarjeta Visa', type: 'CREDIT_CARD' };
    const created = parseDebtInput(card);
    expect(!created.success && Object.keys(created.errors)).toEqual(['type']);
    expect(parseDebtInput(card, 'CREDIT_CARD').success).toBe(true);
  });

  it('rejects an unknown debt type', () => {
    const result = parseDebtInput({ ...validValues, type: 'LOAN' });
    expect(!result.success && Object.keys(result.errors)).toEqual(['type']);
  });
});

describe('parseMonthAmountInput', () => {
  it('accepts a month, a positive amount and a known scope', () => {
    expect(parseMonthAmountInput('2027-01', 150, 'forward')).toEqual({
      success: true,
      data: { month: new Date('2027-01-01T00:00:00.000Z'), amount: 150, scope: 'forward' },
    });
  });

  it.each([
    ['2027-13', 150, 'single'],
    ['2027-01', 0, 'single'],
    ['2027-01', '150', 'single'],
    ['2027-01', 150, 'all'],
  ])('rejects month %s, amount %s and scope %s', (month, amount, scope) => {
    expect(parseMonthAmountInput(month, amount, scope).success).toBe(false);
  });
});

describe('parseTransactionInput', () => {
  it('returns normalized data', () => {
    const result = parseTransactionInput({ type: 'INCOME', subtype: 'FIXED', amount: '1200.50', description: 'Sueldo', date: '2026-10-01' });
    expect(result).toEqual({
      success: true,
      data: {
        type: 'INCOME',
        subtype: 'FIXED',
        amount: 1200.5,
        description: 'Sueldo',
        date: new Date('2026-10-01T00:00:00.000Z'),
        accountId: null,
        debtId: null,
      },
    });
  });

  it('rejects missing required fields', () => {
    const result = parseTransactionInput({});
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(Object.keys(result.errors).sort()).toEqual(['amount', 'date', 'description', 'type']);
    }
  });
});
