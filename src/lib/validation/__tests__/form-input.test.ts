import { describe, expect, it } from 'vitest';
import { DEFAULT_TRANSACTION_SUBTYPES } from '@/domain/transaction';
import { parseDebtInput } from '../debt-input';
import { parseTransactionInput as parseWithSubtypes } from '../transaction-input';

const parseTransactionInput = (values: Record<string, unknown>) => parseWithSubtypes(values, DEFAULT_TRANSACTION_SUBTYPES);

describe('parseDebtInput', () => {
  const validValues = {
    name: '  Tarjeta Visa ',
    type: 'CREDIT_CARD',
    totalAmount: '450000',
    remainingInstallments: '6',
    dueDate: '2026-10-25',
  };

  it('returns normalized data for valid input', () => {
    const result = parseDebtInput(validValues);
    expect(result).toEqual({
      success: true,
      data: {
        name: 'Tarjeta Visa',
        type: 'CREDIT_CARD',
        totalAmount: 450000,
        remainingInstallments: 7,
        dueDate: new Date('2026-10-25T00:00:00.000Z'),
      },
    });
  });

  it('adds the current installment to the remaining installments entered', () => {
    const result = parseDebtInput({ ...validValues, type: 'INSTALLMENT_PURCHASE', remainingInstallments: '0' });
    expect(result.success && result.data.remainingInstallments).toBe(1);
    expect(parseDebtInput({ ...validValues, remainingInstallments: '-1' }).success).toBe(false);
  });

  it('reports every invalid field', () => {
    const result = parseDebtInput({ name: '', type: 'CREDIT_CARD', totalAmount: '-5',     remainingInstallments: '1.5', dueDate: 'x' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(Object.keys(result.errors).sort()).toEqual(
            ['dueDate', 'name', 'remainingInstallments', 'totalAmount'].sort(),
      );
    }
  });

  it('rejects an unknown debt type', () => {
    const result = parseDebtInput({ ...validValues, type: 'LOAN' });
    expect(!result.success && Object.keys(result.errors)).toEqual(['type']);
  });

  it('requires installments for installment purchases', () => {
    const result = parseDebtInput({ ...validValues, type: 'INSTALLMENT_PURCHASE', remainingInstallments: '' });
    expect(!result.success && result.errors.remainingInstallments).toBeTruthy();
  });

  it('ignores installments for debts without them and stores a single payment', () => {
    const result = parseDebtInput({ ...validValues, type: 'DEBT', remainingInstallments: '' });
    expect(result.success && result.data.remainingInstallments).toBe(1);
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
