import { describe, expect, it } from 'vitest';
import { parseDateOnly } from '../dates';
import { DEFAULT_TRANSACTION_SUBTYPES, isInformationalExpense, sumMonthCardExpenses } from '../transaction';
import { parseTransactionInput } from '@/lib/validation/transaction-input';

describe('informational (ant) expenses', () => {
  it('flags only the ant expense subtypes as informational', () => {
    expect(isInformationalExpense('EXPENSE', 'ANT_CARD')).toBe(true);
    expect(isInformationalExpense('EXPENSE', 'ANT_CASH')).toBe(true);
    expect(isInformationalExpense('EXPENSE', 'DAILY')).toBe(false);
    expect(isInformationalExpense('INCOME', 'ANT_CARD')).toBe(false);
    expect(isInformationalExpense('EXPENSE', null)).toBe(false);
  });

  it('sums only this month card ant expenses', () => {
    const transactions = [
      { type: 'EXPENSE', subtype: 'ANT_CARD', amount: 1500, date: parseDateOnly('2026-12-02')! },
      { type: 'EXPENSE', subtype: 'ANT_CARD', amount: 500, date: parseDateOnly('2026-11-28')! },
      { type: 'EXPENSE', subtype: 'ANT_CASH', amount: 700, date: parseDateOnly('2026-12-03')! },
    ];
    expect(sumMonthCardExpenses(transactions, parseDateOnly('2026-12-11')!)).toBe(1500);
  });

  it('never assigns an account to an ant expense so it cannot move balances', () => {
    const result = parseTransactionInput(
      { type: 'EXPENSE', subtype: 'ANT_CARD', amount: '1200', description: 'Gaseosa', date: '2026-12-11', accountId: 'account-1' },
      DEFAULT_TRANSACTION_SUBTYPES,
    );
    expect(result).toMatchObject({ success: true, data: { accountId: null, subtype: 'ANT_CARD' } });
  });
});
