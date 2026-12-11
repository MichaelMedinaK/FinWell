import { describe, expect, it } from 'vitest';
import { parseFriendRequestInput, parseSettlementInput, parseSharedExpenseInput } from '../shared-expense-input';

describe('parseFriendRequestInput', () => {
  it('normalizes and validates the email', () => {
    expect(parseFriendRequestInput({ email: '  Ana@Correo.COM ' })).toEqual({ success: true, data: { email: 'ana@correo.com' } });
    expect(parseFriendRequestInput({ email: 'sin-arroba' }).success).toBe(false);
  });
});

describe('parseSharedExpenseInput', () => {
  const valid = { description: 'Arriendo', amount: '1000', paidBy: 'ME', date: '2026-12-01' };

  it('accepts an equal split and a personal share', () => {
    const equal = parseSharedExpenseInput(valid);
    expect(equal.success && equal.data).toMatchObject({ amount: 1000, paidByMe: true, myShare: null });
    const custom = parseSharedExpenseInput({ ...valid, paidBy: 'FRIEND', myShare: '300' });
    expect(custom.success && custom.data).toMatchObject({ paidByMe: false, myShare: 300 });
  });

  it('rejects a share above the total, bad payer, and non-positive amounts', () => {
    expect(parseSharedExpenseInput({ ...valid, myShare: '1500' }).success).toBe(false);
    expect(parseSharedExpenseInput({ ...valid, myShare: '-1' }).success).toBe(false);
    expect(parseSharedExpenseInput({ ...valid, paidBy: 'OTHER' }).success).toBe(false);
    expect(parseSharedExpenseInput({ ...valid, amount: '0' }).success).toBe(false);
    expect(parseSharedExpenseInput({ ...valid, description: '' }).success).toBe(false);
  });
});

describe('parseSettlementInput', () => {
  it('maps the direction and requires a positive amount', () => {
    const paid = parseSettlementInput({ amount: '250', direction: 'PAID', date: '2026-12-02' });
    expect(paid.success && paid.data.paidByMe).toBe(true);
    const received = parseSettlementInput({ amount: '250', direction: 'RECEIVED', date: '2026-12-02' });
    expect(received.success && received.data.paidByMe).toBe(false);
    expect(parseSettlementInput({ amount: '0', direction: 'PAID', date: '2026-12-02' }).success).toBe(false);
    expect(parseSettlementInput({ amount: '5', direction: 'X', date: '2026-12-02' }).success).toBe(false);
  });
});
