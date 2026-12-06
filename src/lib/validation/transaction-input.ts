import { parseDateOnly } from '@/domain/dates';
import { DEBT_PAYMENT_SUBTYPE, findSubtypeOption, isTransactionType, type TransactionSubtypeOption, type TransactionType } from '@/domain/transaction';
import { parseNumber, readText, type FieldErrors, type RawFormValues, type ValidationResult } from './form-values';

const DESCRIPTION_MAX_LENGTH = 120;
const CATEGORY_MAX_LENGTH = 40;

export interface TransactionInput {
  type: TransactionType;
  subtype: string;
  amount: number;
  description: string;
  category: string | null;
  date: Date;
  accountId: string | null;
  debtId: string | null;
}

// `subtypes` son las opciones activas configuradas por el administrador.
export function parseTransactionInput(values: RawFormValues, subtypes: readonly TransactionSubtypeOption[]): ValidationResult<TransactionInput> {
  const errors: FieldErrors<keyof TransactionInput> = {};

  const type = readText(values, 'type');
  if (!isTransactionType(type)) errors.type = 'Selecciona entrada o salida.';

  const subtype = readText(values, 'subtype');
  const subtypeOption = findSubtypeOption(subtypes, type, subtype);
  if (isTransactionType(type) && !subtypeOption) errors.subtype = 'Selecciona el tipo de movimiento.';

  const isDebtPayment = type === 'EXPENSE' && subtype === DEBT_PAYMENT_SUBTYPE;
  const debtId = isDebtPayment ? readText(values, 'debtId') : '';
  if (isDebtPayment && debtId === '') errors.debtId = 'Selecciona la deuda que estás pagando.';

  const amount = parseNumber(readText(values, 'amount'));
  if (amount === null || amount <= 0) errors.amount = 'Ingresa un monto mayor a 0.';

  // En un pago de deuda la descripción se completa con el nombre de la deuda; si la opción no la pide, se usa su nombre.
  let description = readText(values, 'description');
  const requiresDescription = !isDebtPayment && (subtypeOption?.requiresDescription ?? true);
  if (description === '' && requiresDescription) errors.description = 'Ingresa una descripción.';
  else if (description.length > DESCRIPTION_MAX_LENGTH) errors.description = `Máximo ${DESCRIPTION_MAX_LENGTH} caracteres.`;
  else if (description === '' && !isDebtPayment && subtypeOption) description = subtypeOption.label;

  const category = readText(values, 'category');
  if (category.length > CATEGORY_MAX_LENGTH) errors.category = `Máximo ${CATEGORY_MAX_LENGTH} caracteres.`;

  const date = parseDateOnly(readText(values, 'date'));
  if (date === null) errors.date = 'Selecciona una fecha válida.';

  if (Object.keys(errors).length > 0 || !isTransactionType(type) || amount === null || date === null) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      type,
      subtype,
      amount,
      description,
      category: category || null,
      date,
      accountId: readText(values, 'accountId') || null,
      debtId: debtId || null,
    },
  };
}
