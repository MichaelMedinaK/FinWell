export interface SharedExpenseRecord {
  paidById: string;
  owedAmount: number;
}

export interface SharedSettlementRecord {
  fromUserId: string;
  toUserId: string;
  amount: number;
}

const CENT = 100;

export function roundToCents(value: number): number {
  return Math.round(value * CENT) / CENT;
}

// Lo que le toca a quien NO pagó. Sin una parte propia indicada, el gasto se divide en partes iguales.
export function owedAmountFor(amount: number, paidByMe: boolean, myShare: number | null): number {
  const share = myShare ?? roundToCents(amount / 2);
  return roundToCents(paidByMe ? amount - share : share);
}

/*
 * Positivo: la otra persona le debe a `userId`; negativo: `userId` le debe a la otra.
 * Quien pagó un gasto es acreedor de la parte del otro, y cada pago de liquidación reduce esa deuda.
 */
export function computeSharedBalance(
  userId: string,
  expenses: readonly SharedExpenseRecord[],
  settlements: readonly SharedSettlementRecord[],
): number {
  const fromExpenses = expenses.reduce((total, expense) => total + (expense.paidById === userId ? expense.owedAmount : -expense.owedAmount), 0);
  const fromSettlements = settlements.reduce((total, settlement) => total + (settlement.fromUserId === userId ? settlement.amount : -settlement.amount), 0);
  return roundToCents(fromExpenses + fromSettlements);
}

export type SharedBalanceStatus =
  | { kind: 'EVEN' }
  | { kind: 'FRIEND_OWES_ME'; amount: number }
  | { kind: 'I_OWE_FRIEND'; amount: number };

export function describeSharedBalance(balance: number): SharedBalanceStatus {
  if (balance > 0) return { kind: 'FRIEND_OWES_ME', amount: balance };
  if (balance < 0) return { kind: 'I_OWE_FRIEND', amount: -balance };
  return { kind: 'EVEN' };
}
