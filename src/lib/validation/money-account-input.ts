import { parseNumber, readText, type RawFormValues, type ValidationResult } from './form-values';

const NAME_MAX_LENGTH = 40;

export interface MoneyAccountInput {
  name: string;
}

export function parseMoneyAccountInput(values: RawFormValues): ValidationResult<MoneyAccountInput> {
  const name = readText(values, 'name');
  if (name === '') return { success: false, errors: { name: 'Ingresa un nombre para la cuenta.' } };
  if (name.length > NAME_MAX_LENGTH) {
    return { success: false, errors: { name: `Máximo ${NAME_MAX_LENGTH} caracteres.` } };
  }

  return { success: true, data: { name } };
}

export interface AccountBalanceInput {
  balance: number;
}

export function parseAccountBalanceInput(values: RawFormValues): ValidationResult<AccountBalanceInput> {
  const balance = parseNumber(readText(values, 'balance'));
  if (balance === null) return { success: false, errors: { balance: 'Ingresa un saldo válido.' } };

  return { success: true, data: { balance } };
}
