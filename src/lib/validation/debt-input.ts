import { parseDateOnly } from '@/domain/dates';
import { isDebtType, toPendingInstallments, usesInstallments, type DebtType } from '@/domain/debt';
import { normalizeConceptName } from '@/domain/debt-concept';
import { parseNumber, readText, type FieldErrors, type RawFormValues, type ValidationResult } from './form-values';

const NAME_MAX_LENGTH = 80;
// Las deudas sin cuotas se guardan como un único pago pendiente.
const SINGLE_PAYMENT_INSTALLMENTS = 1;

export interface DebtInput {
  name: string;
  type: DebtType;
  totalAmount: number;
  remainingInstallments: number;
  dueDate: Date;
}

export function parseDebtInput(values: RawFormValues): ValidationResult<DebtInput> {
  const errors: FieldErrors<keyof DebtInput> = {};

  const name = normalizeConceptName(readText(values, 'name'));
  if (name === '') errors.name = 'Ingresa un nombre.';
  else if (name.length > NAME_MAX_LENGTH) errors.name = `Máximo ${NAME_MAX_LENGTH} caracteres.`;

  const type = readText(values, 'type') || 'DEBT';
  if (!isDebtType(type)) errors.type = 'Selecciona un tipo válido.';

  const totalAmount = parseNumber(readText(values, 'totalAmount'));
  if (totalAmount === null || totalAmount <= 0) errors.totalAmount = 'Ingresa un monto mayor a 0.';

  const needsInstallments = isDebtType(type) && usesInstallments(type);
  const installmentsAfterCurrent = needsInstallments ? parseNumber(readText(values, 'remainingInstallments')) : null;
  if (needsInstallments && (installmentsAfterCurrent === null || !Number.isInteger(installmentsAfterCurrent) || installmentsAfterCurrent < 0)) {
    errors.remainingInstallments = 'Ingresa un número entero de cuotas (0 o más).';
  }
  const remainingInstallments = !needsInstallments
    ? SINGLE_PAYMENT_INSTALLMENTS
    : installmentsAfterCurrent === null ? null : toPendingInstallments(installmentsAfterCurrent);

  const dueDate = parseDateOnly(readText(values, 'dueDate'));
  if (dueDate === null) errors.dueDate = 'Selecciona una fecha válida.';

  if (
    Object.keys(errors).length > 0 ||
    !isDebtType(type) ||
    totalAmount === null ||
    remainingInstallments === null ||
    dueDate === null
  ) {
    return { success: false, errors };
  }

  return { success: true, data: { name, type, totalAmount, remainingInstallments, dueDate } };
}
