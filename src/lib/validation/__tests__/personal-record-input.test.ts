import { describe, expect, it } from 'vitest';
import { parsePersonalDebtInput, parsePersonalDebtPaymentInput, parsePersonalNoteInput } from '../personal-record-input';

describe('personal debt payments', () => {
  it('requires a positive amount', () => {
    expect(parsePersonalDebtPaymentInput({ amount: '250' })).toEqual({ success: true, data: { amount: 250 } });
    for (const amount of ['', '0', '-5']) {
      expect(parsePersonalDebtPaymentInput({ amount }).success).toBe(false);
    }
  });
});

describe('personal debts', () => {
  const valid = { direction: 'RECEIVABLE', reference: 'Derek - préstamo', amount: '15000' };

  it('accepts both directions without a payment date', () => {
    for (const direction of ['PAYABLE', 'RECEIVABLE']) {
      expect(parsePersonalDebtInput({ ...valid, direction })).toEqual({
        success: true, data: { direction, reference: valid.reference, amount: 15000, dueDate: null, notes: null },
      });
    }
  });

  it('keeps notes and normalizes the optional date to UTC', () => {
    const result = parsePersonalDebtInput({ ...valid, dueDate: '2026-11-03', notes: 'Derek me pagó por Mercado Pago' });
    expect(result.success && result.data.dueDate?.toISOString()).toBe('2026-11-03T00:00:00.000Z');
    expect(result.success && result.data.notes).toBe('Derek me pagó por Mercado Pago');
  });

  it.each(['0', '-1', 'Infinity', 'abc', ''])('rejects invalid amount %s', (amount) => {
    expect(parsePersonalDebtInput({ ...valid, amount }).success).toBe(false);
  });

  it('rejects invalid direction, impossible date and oversized text', () => {
    for (const invalid of [{ direction: 'INCOME' }, { dueDate: '2026-02-30' }, { reference: ' ' }, { reference: 'a'.repeat(121) }, { notes: 'a'.repeat(2001) }]) {
      expect(parsePersonalDebtInput({ ...valid, ...invalid }).success).toBe(false);
    }
  });
});

describe('personal notes', () => {
  it('allows a note without a reminder', () => {
    expect(parsePersonalNoteInput({ content: '  Derek me pagó por Mercado Pago  ' })).toEqual({
      success: true, data: { content: 'Derek me pagó por Mercado Pago', reminderDate: null },
    });
  });

  it('accepts a reminder date at UTC midnight', () => {
    const result = parsePersonalNoteInput({ content: 'Cobrar a Derek', reminderDate: '2026-11-01' });
    expect(result.success && result.data.reminderDate?.toISOString()).toBe('2026-11-01T00:00:00.000Z');
  });

  it('rejects empty notes, oversized notes and invalid reminder dates', () => {
    for (const invalid of [{ content: ' ' }, { content: 'a'.repeat(2001) }, { content: 'Cobrar', reminderDate: 'mañana' }]) {
      expect(parsePersonalNoteInput(invalid).success).toBe(false);
    }
  });
});