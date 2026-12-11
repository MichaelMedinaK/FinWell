export interface PersonalDebtBalance {
  amount: number;
  paidAmount: number;
}

export interface PersonalDebtPaymentOutcome {
  paidAmount: number;
  settled: boolean;
}

// Se redondea a centavos para que sumar abonos decimales no deje un saldo residual como 0.000000001.
function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

export function remainingPersonalDebt(debt: PersonalDebtBalance): number {
  return Math.max(roundCents(debt.amount - debt.paidAmount), 0);
}

// Un abono mayor al saldo no es válido; al completar el saldo el compromiso queda saldado.
export function applyPersonalDebtPayment(debt: PersonalDebtBalance, payment: number): PersonalDebtPaymentOutcome | null {
  const remaining = remainingPersonalDebt(debt);
  if (payment <= 0 || roundCents(payment) > remaining) return null;
  const paidAmount = roundCents(debt.paidAmount + payment);
  return { paidAmount, settled: remainingPersonalDebt({ amount: debt.amount, paidAmount }) === 0 };
}
