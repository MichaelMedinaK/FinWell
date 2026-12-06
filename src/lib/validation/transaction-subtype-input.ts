import type { FieldErrors, RawFormValues, ValidationResult } from './form-values';
import { readText } from './form-values';
import { buildSubtypeCode } from '@/domain/transaction';

export const SUBTYPE_LABEL_MAX_LENGTH = 60;

export interface TransactionSubtypeInput {
  label: string;
  requiresDescription: boolean;
}

export function parseTransactionSubtypeInput(values: RawFormValues): ValidationResult<TransactionSubtypeInput> {
  const errors: FieldErrors<keyof TransactionSubtypeInput> = {};

  const label = readText(values, 'label');
  if (label === '') errors.label = 'Ingresa un nombre.';
  else if (label.length > SUBTYPE_LABEL_MAX_LENGTH) errors.label = `Máximo ${SUBTYPE_LABEL_MAX_LENGTH} caracteres.`;
  else if (buildSubtypeCode(label) === '') errors.label = 'Usa al menos una letra o un número.';

  if (Object.keys(errors).length > 0) return { success: false, errors };

  // Un checkbox desmarcado no viaja en el formulario.
  return { success: true, data: { label, requiresDescription: values.requiresDescription === 'on' } };
}
