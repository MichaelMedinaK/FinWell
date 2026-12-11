import { describe, expect, it } from 'vitest';
import { computeSharedBalance, describeSharedBalance, owedAmountFor } from '../shared-expense';

describe('owedAmountFor', () => {
  it('splits evenly when no personal share is given', () => {
    expect(owedAmountFor(100, true, null)).toBe(50);
    expect(owedAmountFor(100, false, null)).toBe(50);
  });

  it('charges the non-payer according to my share', () => {
    expect(owedAmountFor(100, true, 30)).toBe(70);
    expect(owedAmountFor(100, false, 30)).toBe(30);
  });
});

describe('computeSharedBalance', () => {
  const expenses = [
    { paidById: 'me', owedAmount: 500 },
    { paidById: 'friend', owedAmount: 200 },
  ];

  it('is positive when the friend owes me and mirrored for the friend', () => {
    expect(computeSharedBalance('me', expenses, [])).toBe(300);
    expect(computeSharedBalance('friend', expenses, [])).toBe(-300);
  });

  it('reduces the debt with settlements in either direction', () => {
    expect(computeSharedBalance('me', expenses, [{ fromUserId: 'friend', toUserId: 'me', amount: 100 }])).toBe(200);
    expect(computeSharedBalance('me', expenses, [{ fromUserId: 'me', toUserId: 'friend', amount: 100 }])).toBe(400);
  });

  it('ignores floating point noise', () => {
    const noisy = [{ paidById: 'me', owedAmount: 0.1 }, { paidById: 'me', owedAmount: 0.2 }];
    expect(computeSharedBalance('me', noisy, [])).toBe(0.3);
  });
});

describe('describeSharedBalance', () => {
  it('classifies who owes whom', () => {
    expect(describeSharedBalance(0)).toEqual({ kind: 'EVEN' });
    expect(describeSharedBalance(40)).toEqual({ kind: 'FRIEND_OWES_ME', amount: 40 });
    expect(describeSharedBalance(-40)).toEqual({ kind: 'I_OWE_FRIEND', amount: 40 });
  });
});
