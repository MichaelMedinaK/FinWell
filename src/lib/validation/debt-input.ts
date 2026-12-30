import { monthsBetween, parseDateOnly, parseMonthKey, toMonthKey } from '@/domain/dates';
import { isDebtType, isRecurringDebt, usesInstallments, type DebtType } from '@/domain/debt';
import { allowsInstallments, normalizeConceptName } from '@/domain/debt-concept';
import { roundMoney, type PlannedMonth } from '@/domain/debt-schedule';
import { parseNumber, readText, type FieldErrors, type RawFormValues, type ValidationResult } from './form-values';

const NAME_MAX_LENGTH = 80;
const MAX_PLAN_MONTHS = 120;

export interface DebtInput {
  name: string;
  type: DebtType;
  totalAmount: number;
  dueDate: Date;
  /** Último mes de un pago mensual recurrente; null = sin fecha de fin. */
  endMonth: Date | null;
  /** Montos por mes: el plan de una compra o tarjeta, o los meses de un gasto mensual con fecha de fin. */
  plan: PlannedMonth[];
}

function parsePlanRow(value: unknown): PlannedMonth | null {
  if (typeof value !== 'object' || value === null) return null;
  const { month, amount } = value as { month?: unknown; amount?: unknown };
  const parsedMonth = typeof month === 'string' ? parseMonthKey(month) : null;
  if (parsedMonth === null || typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) return null;
  return { month: parsedMonth, amount: roundMoney(amount) };
}

function parsePlan(serialized: string): PlannedMonth[] | null {
  if (serialized === '') return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length > MAX_PLAN_MONTHS) return null;

  const rows: PlannedMonth[] = [];
  for (const item of parsed) {
    const row = parsePlanRow(item);
    if (row === null || rows.some((other) => toMonthKey(other.month) === toMonthKey(row.month))) return null;
    rows.push(row);
  }
  return rows;
}

function validatePlan(plan: PlannedMonth[] | null, totalAmount: number | null, dueDate: Date | null): string | undefined {
  if (plan === null) return 'Revisa los meses del plan: cada uno necesita un monto mayor a 0.';
  if (dueDate && plan.some(({ month }) => monthsBetween(dueDate, month) < 0)) return 'Hay meses anteriores al primer pago.';
  const assigned = roundMoney(plan.reduce((total, row) => total + row.amount, 0));
  if (totalAmount !== null && assigned > totalAmount) return 'El plan no puede superar el saldo que debes.';
  return undefined;
}

// `currentType` es el tipo guardado de la deuda que se está editando.
export function parseDebtInput(values: RawFormValues, currentType?: string): ValidationResult<DebtInput> {
  const errors: FieldErrors<keyof DebtInput> = {};

  const name = normalizeConceptName(readText(values, 'name'));
  if (name === '') errors.name = 'Ingresa un nombre.';
  else if (name.length > NAME_MAX_LENGTH) errors.name = `Máximo ${NAME_MAX_LENGTH} caracteres.`;

  const type = readText(values, 'type') || 'DEBT';
  if (!isDebtType(type)) errors.type = 'Selecciona un tipo válido.';
  else if (name && usesInstallments(type) && !allowsInstallments(name, currentType)) errors.type = 'Las cuotas son solo para préstamos.';

  const totalAmount = parseNumber(readText(values, 'totalAmount'));
  if (totalAmount === null || totalAmount <= 0) errors.totalAmount = 'Ingresa un monto mayor a 0.';

  const dueDate = parseDateOnly(readText(values, 'dueDate'));
  if (dueDate === null) errors.dueDate = 'Selecciona una fecha válida.';

  let endMonth: Date | null = null;
  const hasEndMonth = isRecurringDebt(type) && readText(values, 'duration') === 'until';
  if (hasEndMonth) {
    endMonth = parseMonthKey(readText(values, 'endMonth'));
    if (endMonth === null) errors.endMonth = 'Elige el último mes.';
    // El mes anterior al vencimiento es válido: significa que ya no quedan pagos.
    else if (dueDate && monthsBetween(dueDate, endMonth) < -1) errors.endMonth = 'El último mes no puede ser anterior al próximo vencimiento.';
  }

  let plan: PlannedMonth[] = [];
  if (isDebtType(type) && (usesInstallments(type) || hasEndMonth)) {
    const parsed = parsePlan(readText(values, 'plan'));
    // En un gasto mensual el monto es por mes, así que los meses no tienen un saldo que respetar.
    const planError = validatePlan(parsed, hasEndMonth ? null : totalAmount, dueDate);
    if (planError) errors.plan = planError;
    plan = parsed ?? [];
  }

  if (Object.keys(errors).length > 0 || !isDebtType(type) || totalAmount === null || dueDate === null) {
    return { success: false, errors };
  }

  return { success: true, data: { name, type, totalAmount, dueDate, endMonth, plan } };
}
