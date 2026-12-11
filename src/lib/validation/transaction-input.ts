import { parseDateOnly } from '@/domain/dates';
import { DEBT_PAYMENT_SUBTYPE, findSubtypeOption, isInformationalExpense, isTransactionType, type TransactionSubtypeOption, type TransactionType } from '@/domain/transaction';
import { parseNumber, readText, type FieldErrors, type RawFormValues, type ValidationResult } from './form-values';

const DESCRIPTION_MAX_LENGTH = 120;

export interface TransactionInput {
  type: TransactionType;
  subtype: string;
  amount: number;
  description: string;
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
  if (isTransactionType(type) && !subtypeOption) errors.subtype = 'Selecciona la categoría.';

  const isDebtPayment = type === 'EXPENSE' && subtype === DEBT_PAYMENT_SUBTYPE;
  const isInformational = isInformationalExpense(type, subtype);
  const debtId = isDebtPayment ? readText(values, 'debtId') : '';
  if (isDebtPayment && debtId === '') errors.debtId = 'Selecciona la deuda que estás pagando.';

  const amount = parseNumber(readText(values, 'amount'));
  if (amount === null || amount <= 0) errors.amount = 'Ingresa un monto mayor a 0.';

  // Los pagos de deuda completan su descripción al guardar; los demás movimientos sin detalle usan la categoría.
  let description = readText(values, 'description');
  const requiresDescription = type !== 'INCOME' && !isDebtPayment && (subtypeOption?.requiresDescription ?? true);
  if (description === '' && requiresDescription) errors.description = 'Ingresa una descripción.';
  else if (description.length > DESCRIPTION_MAX_LENGTH) errors.description = `Máximo ${DESCRIPTION_MAX_LENGTH} caracteres.`;
  else if (description === '' && !isDebtPayment && subtypeOption) description = subtypeOption.label;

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
      date,
      // Un gasto informativo no pertenece a ninguna cuenta: así no mueve saldos.
      accountId: isInformational ? null : readText(values, 'accountId') || null,
      debtId: debtId || null,
    },
  };
}
