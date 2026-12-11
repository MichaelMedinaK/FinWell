import { parseDateOnly } from '@/domain/dates';
import { parseNumber, readText, type FieldErrors, type RawFormValues, type ValidationResult } from './form-values';
import { normalizeEmail, validateEmail } from './user-input';

const DESCRIPTION_MAX_LENGTH = 120;

export interface FriendRequestInput {
  email: string;
}

export interface SharedExpenseInput {
  description: string;
  amount: number;
  date: Date;
  paidByMe: boolean;
  // Lo que le toca a quien llena el formulario; nulo = partes iguales.
  myShare: number | null;
}

export interface SettlementInput {
  amount: number;
  // true: yo le pagué a la otra persona; false: ella me pagó a mí.
  paidByMe: boolean;
  date: Date;
}

export function parseFriendRequestInput(values: RawFormValues): ValidationResult<FriendRequestInput> {
  const email = normalizeEmail(readText(values, 'email'));
  const error = validateEmail(email);
  if (error) return { success: false, errors: { email: error } };
  return { success: true, data: { email } };
}

export function parseSharedExpenseInput(values: RawFormValues): ValidationResult<SharedExpenseInput> {
  const errors: FieldErrors<keyof SharedExpenseInput> = {};

  const description = readText(values, 'description');
  if (description === '' || description.length > DESCRIPTION_MAX_LENGTH) {
    errors.description = `Escribe una descripción de hasta ${DESCRIPTION_MAX_LENGTH} caracteres.`;
  }

  const amount = parseNumber(readText(values, 'amount'));
  if (amount === null || amount <= 0) errors.amount = 'Ingresa un monto mayor a 0.';

  const paidBy = readText(values, 'paidBy');
  if (paidBy !== 'ME' && paidBy !== 'FRIEND') errors.paidByMe = 'Selecciona quién pagó.';

  const shareText = readText(values, 'myShare');
  const myShare = shareText === '' ? null : parseNumber(shareText);
  if (shareText !== '' && (myShare === null || myShare < 0 || (amount !== null && myShare > amount))) {
    errors.myShare = 'Ingresa tu parte, entre 0 y el monto total.';
  }

  const date = parseDateOnly(readText(values, 'date'));
  if (date === null) errors.date = 'Selecciona una fecha válida.';

  if (Object.keys(errors).length > 0 || amount === null || date === null) return { success: false, errors };
  return { success: true, data: { description, amount, date, paidByMe: paidBy === 'ME', myShare } };
}

export function parseSettlementInput(values: RawFormValues): ValidationResult<SettlementInput> {
  const errors: FieldErrors<keyof SettlementInput> = {};

  const amount = parseNumber(readText(values, 'amount'));
  if (amount === null || amount <= 0) errors.amount = 'Ingresa un monto mayor a 0.';

  const direction = readText(values, 'direction');
  if (direction !== 'PAID' && direction !== 'RECEIVED') errors.paidByMe = 'Selecciona si pagaste o recibiste.';

  const date = parseDateOnly(readText(values, 'date'));
  if (date === null) errors.date = 'Selecciona una fecha válida.';

  if (Object.keys(errors).length > 0 || amount === null || date === null) return { success: false, errors };
  return { success: true, data: { amount, paidByMe: direction === 'PAID', date } };
}
