import { parseDateOnly } from '@/domain/dates';
import { parseNumber, readText, type FieldErrors, type RawFormValues, type ValidationResult } from './form-values';

export interface PersonalDebtInput {
  direction: 'PAYABLE' | 'RECEIVABLE';
  reference: string;
  amount: number;
  dueDate: Date | null;
  notes: string | null;
}

export interface PersonalNoteInput {
  content: string;
  reminderDate: Date | null;
}

export function parsePersonalDebtInput(values: RawFormValues): ValidationResult<PersonalDebtInput> {
  const errors: FieldErrors<keyof PersonalDebtInput> = {};
  const direction = readText(values, 'direction');
  const reference = readText(values, 'reference');
  const amount = parseNumber(readText(values, 'amount'));
  const dateText = readText(values, 'dueDate');
  const dueDate = dateText ? parseDateOnly(dateText) : null;
  const notes = readText(values, 'notes') || null;

  if (direction !== 'PAYABLE' && direction !== 'RECEIVABLE') errors.direction = 'Selecciona Debo o Me deben.';
  if (!reference || reference.length > 120) errors.reference = 'Ingresa una referencia de hasta 120 caracteres.';
  if (amount === null || !Number.isFinite(amount) || amount <= 0) errors.amount = 'Ingresa un monto mayor a 0.';
  if (dateText && !dueDate) errors.dueDate = 'Selecciona una fecha válida.';
  if (notes && notes.length > 2000) errors.notes = 'Máximo 2000 caracteres.';

  if (Object.keys(errors).length || (direction !== 'PAYABLE' && direction !== 'RECEIVABLE') || amount === null) {
    return { success: false, errors };
  }
  return { success: true, data: { direction, reference, amount, dueDate, notes } };
}

export function parsePersonalDebtPaymentInput(values: RawFormValues): ValidationResult<{ amount: number }> {
  const amount = parseNumber(readText(values, 'amount'));
  if (amount === null || !Number.isFinite(amount) || amount <= 0) return { success: false, errors: { amount: 'Ingresa un abono mayor a 0.' } };
  return { success: true, data: { amount } };
}

export function parsePersonalNoteInput(values: RawFormValues): ValidationResult<PersonalNoteInput> {
  const errors: FieldErrors<keyof PersonalNoteInput> = {};
  const content = readText(values, 'content');
  const dateText = readText(values, 'reminderDate');
  const reminderDate = dateText ? parseDateOnly(dateText) : null;
  if (!content || content.length > 2000) errors.content = 'Escribe una nota de hasta 2000 caracteres.';
  if (dateText && !reminderDate) errors.reminderDate = 'Selecciona una fecha válida.';
  if (Object.keys(errors).length) return { success: false, errors };
  return { success: true, data: { content, reminderDate } };
}