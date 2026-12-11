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

// Al cambiar el monto no puede quedar bajo lo ya abonado. Con abonos, el estado sigue al saldo
// (subir el monto reabre un cobro saldado); sin abonos se respeta el estado manual.
export function reviseAmountSettled(debt: PersonalDebtBalance & { settled: boolean }, amount: number): boolean | null {
  if (roundCents(amount) < debt.paidAmount) return null;
  if (debt.paidAmount === 0) return debt.settled;
  return remainingPersonalDebt({ amount, paidAmount: debt.paidAmount }) === 0;
}

// Un abono mayor al saldo no es válido; al completar el saldo el compromiso queda saldado.
export function applyPersonalDebtPayment(debt: PersonalDebtBalance, payment: number): PersonalDebtPaymentOutcome | null {
  const remaining = remainingPersonalDebt(debt);
  if (payment <= 0 || roundCents(payment) > remaining) return null;
  const paidAmount = roundCents(debt.paidAmount + payment);
  return { paidAmount, settled: remainingPersonalDebt({ amount: debt.amount, paidAmount }) === 0 };
}
