import { parseMonthKey } from '@/domain/dates';
import type { AmountScope } from '@/domain/debt-schedule';
import type { ValidationResult } from './form-values';

export interface MonthAmountInput {
  month: Date;
  amount: number;
  scope: AmountScope;
}

// Los valores llegan como argumentos de una Server Action: no se puede confiar en sus tipos.
export function parseMonthAmountInput(monthKey: unknown, amount: unknown, scope: unknown): ValidationResult<MonthAmountInput> {
  const month = typeof monthKey === 'string' ? parseMonthKey(monthKey) : null;
  if (month === null) return { success: false, errors: { month: 'Selecciona un mes válido.' } };
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    return { success: false, errors: { amount: 'Ingresa un monto mayor a 0.' } };
  }
  if (scope !== 'single' && scope !== 'forward') return { success: false, errors: { scope: 'Selecciona qué meses cambiar.' } };
  return { success: true, data: { month, amount, scope } };
}
