import { describe, expect, it } from 'vitest';
import { DEFAULT_TRANSACTION_SUBTYPES } from '@/domain/transaction';
import { parseAccountBalanceInput, parseMoneyAccountInput } from '../money-account-input';
import { parseTransactionInput as parseWithSubtypes } from '../transaction-input';

const parseTransactionInput = (values: Record<string, unknown>) => parseWithSubtypes(values, DEFAULT_TRANSACTION_SUBTYPES);

const validExpense = { type: 'EXPENSE', subtype: 'DAILY', amount: '1500', description: 'Café', date: '2026-03-10' };

describe('parseTransactionInput', () => {
  it('acepta un gasto diario válido', () => {
    const result = parseTransactionInput(validExpense);
    expect(result.success).toBe(true);
  });

  it('rechaza un subtipo que no corresponde al tipo', () => {
    const result = parseTransactionInput({ ...validExpense, type: 'INCOME', subtype: 'DAILY' });
    expect(result.success).toBe(false);
  });

  it('rechaza un subtipo que el administrador desactivó', () => {
    const withoutDaily = DEFAULT_TRANSACTION_SUBTYPES.filter((option) => option.code !== 'DAILY');
    expect(parseWithSubtypes(validExpense, withoutDaily).success).toBe(false);
  });

  it('no pide descripción en el sueldo y usa el nombre de la opción', () => {
    const result = parseTransactionInput({ type: 'INCOME', subtype: 'FIXED', amount: '900000', description: '', date: '2026-03-10' });
    expect(result.success && result.data.description).toBe('Sueldo');
  });

  it.each([
    { detail: '   ', expected: 'Me pagaron una deuda' },
    { detail: ' Ana ', expected: 'Ana' },
  ])('permite registrar un ingreso con el detalle "$detail"', ({ detail, expected }) => {
    const option = { type: 'INCOME', code: 'DEBT_RECEIVED', label: 'Me pagaron una deuda', requiresDescription: true } as const;
    const result = parseWithSubtypes({ type: 'INCOME', subtype: option.code, amount: '1500', description: detail, date: '2026-03-10' }, [option]);
    expect(result.success && result.data.description).toBe(expected);
  });

  it('exige la deuda en un pago de deuda y permite descripción vacía', () => {
    const base = { ...validExpense, subtype: 'DEBT_PAYMENT', description: '' };
    const missing = parseTransactionInput(base);
    expect(missing.success).toBe(false);
    if (!missing.success) expect(missing.errors.debtId).toBeDefined();

    const ok = parseTransactionInput({ ...base, debtId: 'debt-1' });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.debtId).toBe('debt-1');
  });

  it('exige descripción en gastos que no son pago de deuda', () => {
    const result = parseTransactionInput({ ...validExpense, description: '' });
    expect(result.success).toBe(false);
  });
});

describe('parseMoneyAccountInput', () => {
  it('acepta solo el nombre y recorta los espacios', () => {
    expect(parseMoneyAccountInput({ name: ' Mercado Pago ' })).toEqual({
      success: true,
      data: { name: 'Mercado Pago' },
    });
  });

  it('ignora los campos que ya no forman parte del alta', () => {
    expect(parseMoneyAccountInput({ name: 'Mercado Pago', kind: 'WALLET', currency: 'USD', initialBalance: '500' })).toEqual({
      success: true,
      data: { name: 'Mercado Pago' },
    });
  });

  it.each(['   ', 'a'.repeat(41)])('rechaza un nombre inválido (%j)', (name) => {
    expect(parseMoneyAccountInput({ name })).toEqual({
      success: false,
      errors: { name: expect.any(String) },
    });
  });
});

describe('parseAccountBalanceInput', () => {
  it('acepta saldos negativos y con decimales', () => {
    expect(parseAccountBalanceInput({ balance: '-1500.5' })).toEqual({ success: true, data: { balance: -1500.5 } });
  });

  it('rechaza un saldo vacío o no numérico', () => {
    expect(parseAccountBalanceInput({ balance: '' }).success).toBe(false);
    expect(parseAccountBalanceInput({ balance: 'mucho' }).success).toBe(false);
  });
});
