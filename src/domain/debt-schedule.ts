import { addMonths, monthsBetween, startOfMonthOffset, toMonthKey } from './dates';
import {
  applyInstallmentPayment,
  estimateInstallmentAmount,
  getDueInfo,
  isRecurringDebt,
  usesInstallments,
  type DebtRecord,
  type DueInfo,
} from './debt';

// Los gastos sin fecha de fin no se generan indefinidamente.
const RECURRING_HORIZON_MONTHS = 120;
const MONEY_DECIMALS = 2;

export interface DebtMonthRecord {
  month: Date;
  amount: number;
  paidAmount: number;
  /** Parte pagada con ✓, sin un movimiento asociado. */
  checkedAmount: number;
  paidAt: Date | null;
}

export interface ScheduledDebt extends Pick<DebtRecord, 'type' | 'totalAmount' | 'remainingInstallments' | 'dueDate' | 'paidAt'> {
  endMonth?: Date | null;
  months?: readonly DebtMonthRecord[];
}

export interface DebtState {
  totalAmount: number;
  remainingInstallments: number;
  dueDate: Date;
  endMonth: Date | null;
  paidAt: Date | null;
  months: DebtMonthRecord[];
}

export interface PendingInstallment {
  month: Date;
  /** Mes en el que suma: lo atrasado cuenta en el mes actual. */
  countsIn: Date;
  dueDate: Date;
  amount: number;
}

export interface PlannedMonth {
  month: Date;
  amount: number;
}

export function roundMoney(amount: number): number {
  const factor = 10 ** MONEY_DECIMALS;
  return Math.round(amount * factor) / factor;
}

export function splitEvenly(total: number, count: number, decimals: number = MONEY_DECIMALS): number[] {
  const factor = 10 ** decimals;
  const units = Math.round(total * factor);
  const base = Math.floor(units / count);
  return Array.from({ length: count }, (_, index) => (index === count - 1 ? units - base * (count - 1) : base) / factor);
}

export function monthStart(date: Date): Date {
  return startOfMonthOffset(date, 0);
}

export function laterMonth(first: Date, second: Date): Date {
  return monthStart(monthsBetween(first, second) > 0 ? second : first);
}

export function dateInMonth(month: Date, dayReference: Date): Date {
  return addMonths(dayReference, monthsBetween(dayReference, month));
}

/*
 * La fecha guardada es la del próximo pago. Se respeta si cae en el primer mes pendiente, o si quedó atrasada
 * y ese mes ya llegó; en otro caso la fecha se lleva al mes que corresponde.
 */
export function resolveNextDueDate(dueDate: Date, firstMonth: Date | undefined, referenceDay: Date): Date {
  if (!firstMonth || monthsBetween(dueDate, firstMonth) === 0) return dueDate;
  if (dueDate < referenceDay && monthsBetween(referenceDay, firstMonth) <= 0) return dueDate;
  return dateInMonth(firstMonth, dueDate);
}

function hasPlanRows(debt: ScheduledDebt): boolean {
  return usesInstallments(debt.type) && Boolean(debt.months?.length);
}

function findRow<T extends DebtMonthRecord>(rows: readonly T[], month: Date): T | undefined {
  return rows.find((row) => toMonthKey(row.month) === toMonthKey(month));
}

function pendingOf(row: DebtMonthRecord): number {
  return row.paidAt ? 0 : roundMoney(Math.max(row.amount - row.paidAmount, 0));
}

function pendingRows<T extends DebtMonthRecord>(rows: readonly T[]): T[] {
  return rows.filter((row) => pendingOf(row) > 0).sort((first, second) => first.month.getTime() - second.month.getTime());
}

function listRecurringMonths(debt: ScheduledDebt, referenceDay: Date): { month: Date; amount: number }[] {
  const dueMonth = monthStart(debt.dueDate);
  const base = laterMonth(dueMonth, referenceDay);
  const result: { month: Date; amount: number }[] = [];
  // Si hay un mes atrasado, después de él siguen el mes actual y los siguientes.
  const overdueShift = monthsBetween(dueMonth, base) > 0 ? 1 : 0;
  for (let index = 0; index < RECURRING_HORIZON_MONTHS; index += 1) {
    const month = index === 0 ? dueMonth : startOfMonthOffset(base, index - overdueShift);
    if (debt.endMonth && monthsBetween(debt.endMonth, month) > 0) break;
    const row = findRow(debt.months ?? [], month);
    const amount = row ? pendingOf(row) : debt.totalAmount;
    if (!row?.paidAt) result.push({ month, amount });
  }
  return result;
}

// Sin un plan propio, las cuotas pendientes son iguales y ocupan meses consecutivos.
function listEvenMonths(debt: ScheduledDebt, referenceDay: Date): { month: Date; amount: number }[] {
  const base = laterMonth(debt.dueDate, referenceDay);
  // Una deuda de un solo pago sigue pendiente mientras tenga saldo, aunque haya recibido un abono.
  const count = usesInstallments(debt.type) ? debt.remainingInstallments : Number(debt.totalAmount > 0);
  return Array.from({ length: count }, (_, index) => ({
    month: startOfMonthOffset(base, index),
    amount: count === 1 && !usesInstallments(debt.type) ? debt.totalAmount : estimateInstallmentAmount(debt),
  }));
}

function listPendingMonths(debt: ScheduledDebt, referenceDay: Date): { month: Date; amount: number }[] {
  if (debt.paidAt) return [];
  if (isRecurringDebt(debt.type)) return listRecurringMonths(debt, referenceDay);
  if (hasPlanRows(debt)) return pendingRows(debt.months!).map((row) => ({ month: monthStart(row.month), amount: pendingOf(row) }));
  return listEvenMonths(debt, referenceDay);
}

export function listPendingInstallments(debt: ScheduledDebt, referenceDay: Date): PendingInstallment[] {
  return listPendingMonths(debt, referenceDay).map(({ month, amount }, index) => ({
    month,
    countsIn: laterMonth(month, referenceDay),
    dueDate: index === 0 ? resolveNextDueDate(debt.dueDate, month, referenceDay) : dateInMonth(month, debt.dueDate),
    amount,
  }));
}

/** Saldo de una compra en cuotas o tarjeta que todavía no tiene mes asignado. */
export function calculateUnplanned(debt: ScheduledDebt, referenceDay: Date): number {
  if (debt.paidAt || !usesInstallments(debt.type)) return 0;
  const planned = listPendingInstallments(debt, referenceDay).reduce((total, installment) => total + installment.amount, 0);
  return Math.max(roundMoney(debt.totalAmount - planned), 0);
}

export interface ScheduleSummary extends DueInfo {
  dueDate: Date;
  /** Monto del próximo pago; null si no queda ningún mes pendiente. */
  nextAmount: number | null;
  unplanned: number;
}

export type DebtView = DebtRecord & ScheduledDebt & ScheduleSummary;

export function withSchedule<T extends ScheduledDebt>(debts: readonly T[], referenceDay: Date): (T & ScheduleSummary)[] {
  return debts.map((debt) => {
    const [next] = listPendingInstallments(debt, referenceDay);
    const dueDate = next?.dueDate ?? debt.dueDate;
    return {
      ...debt,
      dueDate,
      nextAmount: next?.amount ?? null,
      unplanned: calculateUnplanned(debt, referenceDay),
      ...getDueInfo(dueDate, referenceDay),
    };
  });
}

/** Filas del plan; si la deuda aún no tiene, las que equivalen a sus cuotas iguales. */
export function toPlanRows(debt: ScheduledDebt, referenceDay: Date): DebtMonthRecord[] {
  if (debt.months?.length) return debt.months.map((row) => ({ ...row }));
  if (!usesInstallments(debt.type) || debt.paidAt || debt.remainingInstallments <= 0) return [];
  const base = laterMonth(debt.dueDate, referenceDay);
  return splitEvenly(debt.totalAmount, debt.remainingInstallments).map((amount, index) => newRow(startOfMonthOffset(base, index), amount));
}

function newRow(month: Date, amount: number): DebtMonthRecord {
  return { month: monthStart(month), amount, paidAmount: 0, checkedAmount: 0, paidAt: null };
}

function toState(debt: ScheduledDebt, months: DebtMonthRecord[], changes: Partial<DebtState> = {}): DebtState {
  return {
    totalAmount: debt.totalAmount,
    remainingInstallments: usesInstallments(debt.type) ? pendingRows(months).length : debt.remainingInstallments,
    dueDate: debt.dueDate,
    endMonth: debt.endMonth ?? null,
    paidAt: debt.paidAt ?? null,
    months,
    ...changes,
  };
}

function editableRows(debt: ScheduledDebt, referenceDay: Date): DebtMonthRecord[] {
  return isRecurringDebt(debt.type) ? (debt.months ?? []).map((row) => ({ ...row })) : toPlanRows(debt, referenceDay);
}

// Solo al saldar el primer mes pendiente avanza el próximo vencimiento.
function advanceDueDate(debt: ScheduledDebt, rows: readonly DebtMonthRecord[], referenceDay: Date): Date {
  const [first] = listPendingInstallments(debt, referenceDay);
  if (!first || !findRow(rows, first.month)?.paidAt) return debt.dueDate;

  if (isRecurringDebt(debt.type)) {
    let month = startOfMonthOffset(first.month, 1);
    while (findRow(rows, month)?.paidAt) month = startOfMonthOffset(month, 1);
    return dateInMonth(month, debt.dueDate);
  }

  const [next] = pendingRows(rows);
  return next ? dateInMonth(next.month, debt.dueDate) : debt.dueDate;
}

/** Marca un mes como pagado sin registrar un movimiento. Devuelve null si ese mes no está pendiente. */
export function checkDebtMonth(debt: ScheduledDebt, month: Date, referenceDay: Date, paidAt: Date): DebtState | null {
  const installment = listPendingInstallments(debt, referenceDay).find((item) => toMonthKey(item.month) === toMonthKey(month));
  if (!installment) return null;

  const rows = editableRows(debt, referenceDay);
  let row = findRow(rows, month);
  if (!row) {
    row = newRow(month, installment.amount);
    rows.push(row);
  }
  const amount = pendingOf(row);
  row.paidAmount = row.amount;
  row.checkedAmount = roundMoney(row.checkedAmount + amount);
  row.paidAt = paidAt;

  const dueDate = advanceDueDate(debt, rows, referenceDay);
  if (isRecurringDebt(debt.type)) return toState(debt, rows, { dueDate });
  const totalAmount = Math.max(roundMoney(debt.totalAmount - amount), 0);
  return toState(debt, rows, { dueDate, totalAmount, paidAt: totalAmount === 0 ? paidAt : null });
}

/** Revierte un ✓. Los pagos registrados como movimientos no se deshacen desde aquí. */
export function uncheckDebtMonth(debt: ScheduledDebt, month: Date, referenceDay: Date): DebtState | null {
  const rows = (debt.months ?? []).map((row) => ({ ...row }));
  const row = findRow(rows, month);
  if (!row || row.checkedAmount <= 0) return null;

  const refund = row.checkedAmount;
  row.paidAmount = Math.max(roundMoney(row.paidAmount - refund), 0);
  row.checkedAmount = 0;
  row.paidAt = null;

  const [first] = listPendingInstallments(debt, referenceDay);
  const isEarlier = !first || monthsBetween(row.month, first.month) > 0;
  const dueDate = isEarlier ? dateInMonth(row.month, debt.dueDate) : debt.dueDate;

  if (isRecurringDebt(debt.type)) {
    const followsDefault = row.paidAmount === 0 && row.amount === debt.totalAmount;
    return toState(debt, followsDefault ? rows.filter((item) => item !== row) : rows, { dueDate });
  }
  return toState(debt, rows, { dueDate, totalAmount: roundMoney(debt.totalAmount + refund), paidAt: null });
}

/*
 * Pago registrado en Movimientos. En un gasto mensual salda el próximo mes con el monto realmente pagado;
 * en un plan cubre los meses pendientes en orden y el excedente reduce lo que falta planificar.
 */
export function applyDebtPayment(debt: ScheduledDebt, paidAmount: number, referenceDay: Date, paidAt: Date): DebtState {
  if (isRecurringDebt(debt.type)) {
    const rows = editableRows(debt, referenceDay);
    const [next] = listPendingInstallments(debt, referenceDay);
    if (!next) return toState(debt, rows);
    let row = findRow(rows, next.month);
    if (!row) {
      row = newRow(next.month, next.amount);
      rows.push(row);
    }
    row.paidAmount = roundMoney(row.paidAmount + paidAmount);
    row.amount = row.paidAmount;
    row.paidAt = paidAt;
    return toState(debt, rows, { dueDate: advanceDueDate(debt, rows, referenceDay) });
  }

  if (!usesInstallments(debt.type)) {
    const outcome = applyInstallmentPayment(debt, paidAmount);
    return toState(debt, [...(debt.months ?? [])], { ...outcome, paidAt: outcome.totalAmount === 0 ? paidAt : null });
  }

  const rows = toPlanRows(debt, referenceDay);
  let available = paidAmount;
  for (const row of pendingRows(rows)) {
    if (available <= 0) break;
    const applied = Math.min(available, pendingOf(row));
    row.paidAmount = roundMoney(row.paidAmount + applied);
    if (row.paidAmount >= row.amount) row.paidAt = paidAt;
    available = roundMoney(available - applied);
  }
  const totalAmount = Math.max(roundMoney(debt.totalAmount - paidAmount), 0);
  return toState(debt, rows, {
    totalAmount,
    dueDate: advanceDueDate(debt, rows, referenceDay),
    paidAt: totalAmount === 0 ? paidAt : null,
  });
}

export type AmountScope = 'single' | 'forward';

/** Cambia el monto de un mes de un gasto mensual, o de ese mes en adelante sin tocar los anteriores. */
export function setRecurringAmount(debt: ScheduledDebt, month: Date, amount: number, scope: AmountScope, referenceDay: Date): DebtState | null {
  if (!isRecurringDebt(debt.type)) return null;
  const pending = listPendingInstallments(debt, referenceDay);
  const first = pending[0];
  const isEditable = first && monthsBetween(first.month, month) >= 0 && !findRow(debt.months ?? [], month)?.paidAt
    && !(debt.endMonth && monthsBetween(debt.endMonth, month) > 0);
  if (!isEditable) return null;

  let rows = editableRows(debt, referenceDay);
  if (scope === 'single') {
    const row = findRow(rows, month);
    if (row) row.amount = amount;
    else rows.push(newRow(month, amount));
    return toState(debt, rows);
  }

  for (let previous = first.month; monthsBetween(previous, month) > 0; previous = startOfMonthOffset(previous, 1)) {
    if (!findRow(rows, previous)) rows.push(newRow(previous, debt.totalAmount));
  }
  rows = rows.filter((row) => row.paidAmount > 0 || row.paidAt || monthsBetween(month, row.month) < 0);
  return toState(debt, rows, { totalAmount: amount });
}

function keepUntil(rows: readonly DebtMonthRecord[], endMonth: Date | null): DebtMonthRecord[] {
  return rows.filter((row) => row.paidAt || row.paidAmount > 0 || !endMonth || monthsBetween(endMonth, row.month) <= 0);
}

// El próximo vencimiento de un gasto mensual no puede quedar en un mes ya pagado.
function skipPaidMonths(dueDate: Date, rows: readonly DebtMonthRecord[]): Date {
  let month = monthStart(dueDate);
  while (findRow(rows, month)?.paidAt) month = startOfMonthOffset(month, 1);
  return dateInMonth(month, dueDate);
}

function repeatsAfter(paidAt: Date, endMonth: Date | null): boolean {
  return endMonth === null || monthsBetween(paidAt, endMonth) > 0;
}

/** Corta (o reanuda) la repetición conservando los meses anteriores y lo ya pagado. */
export function setRecurrenceEnd(debt: ScheduledDebt, endMonth: Date | null): DebtState | null {
  if (!isRecurringDebt(debt.type)) return null;
  // Una deuda marcada como pagada que vuelve a tener meses por delante queda pendiente otra vez.
  if (!debt.paidAt || !repeatsAfter(debt.paidAt, endMonth)) {
    return toState(debt, keepUntil(debt.months ?? [], endMonth), { endMonth });
  }
  const months = keepUntil(listRecordedMonths(debt), endMonth);
  const dueDate = dateInMonth(laterMonth(debt.dueDate, debt.paidAt), debt.dueDate);
  return toState(debt, months, { endMonth, paidAt: null, dueDate: skipPaidMonths(dueDate, months) });
}

export interface DebtPlanInput {
  type: string;
  totalAmount: number;
  dueDate: Date;
  endMonth: Date | null;
  plan: readonly PlannedMonth[];
}

// En un gasto mensual un mes solo necesita fila propia si difiere del monto mensual; los pagados no cambian.
function withMonthAmounts(
  rows: readonly DebtMonthRecord[],
  amounts: readonly PlannedMonth[],
  monthlyAmount: number,
): DebtMonthRecord[] {
  let result = [...rows];
  for (const { month, amount } of amounts) {
    const row = findRow(result, month);
    if (row?.paidAt) continue;
    result = result.filter((item) => item !== row);
    if (row && row.paidAmount > 0) result.push({ ...row, amount: roundMoney(row.paidAmount + amount) });
    else if (amount !== monthlyAmount) result.push(newRow(month, amount));
  }
  return result;
}

/*
 * "Marcar como pagada" salda la deuda completa sin dejar un mes pagado; aquí ese pago se expresa como
 * la fila del mes en que se hizo, para conservarlo si la deuda vuelve a tener pagos.
 */
export function listRecordedMonths(debt: ScheduledDebt): DebtMonthRecord[] {
  const months = [...(debt.months ?? [])];
  if (!debt.paidAt || debt.totalAmount <= 0) return months;

  const month = monthStart(debt.paidAt);
  const row = findRow(months, month);
  if (row?.paidAt) return months;
  const amount = debt.totalAmount;
  return [...months.filter((item) => item !== row), { month, amount, paidAmount: amount, checkedAmount: amount, paidAt: debt.paidAt }];
}

// Si la edición de una deuda pagada le agrega pagos, debe volver a quedar pendiente.
function addsPayments(existing: ScheduledDebt, paidAt: Date, input: DebtPlanInput): boolean {
  // Sin saldo (ej: nuevo resumen de la tarjeta) basta con que vuelva a tenerlo.
  if (existing.totalAmount === 0) return input.totalAmount > 0;
  if (isRecurringDebt(input.type)) return repeatsAfter(paidAt, input.endMonth);
  if (usesInstallments(input.type)) return input.plan.length > 0;
  return monthsBetween(paidAt, input.dueDate) > 0 && monthsBetween(existing.dueDate, input.dueDate) > 0;
}

/*
 * Estado a guardar al crear o editar. Los meses pagados nunca cambian; devuelve null si el plan
 * intenta asignar un monto a uno de ellos.
 */
export function buildDebtState(existing: ScheduledDebt | null, input: DebtPlanInput, referenceDay: Date): DebtState | null {
  const reopens = Boolean(existing?.paidAt && addsPayments(existing, existing.paidAt, input));
  const previous = existing && reopens ? listRecordedMonths(existing) : existing?.months ?? [];
  const paidAt = reopens ? null : existing?.paidAt ?? null;
  const base = { totalAmount: input.totalAmount, dueDate: input.dueDate, paidAt, endMonth: null };

  if (isRecurringDebt(input.type)) {
    const keepsOverrides = existing !== null && isRecurringDebt(existing.type);
    const rows = keepsOverrides ? previous : previous.filter((row) => row.paidAt);
    const months = keepUntil(withMonthAmounts(rows, input.plan, input.totalAmount), input.endMonth);
    return { ...base, dueDate: skipPaidMonths(input.dueDate, months), endMonth: input.endMonth, remainingInstallments: 1, months };
  }

  if (!usesInstallments(input.type)) {
    return { ...base, remainingInstallments: 1, months: previous.filter((row) => row.paidAt) };
  }

  const paid = previous.filter((row) => row.paidAt);
  if (input.plan.some(({ month }) => findRow(paid, month))) return null;

  const partial = existing && usesInstallments(existing.type) ? previous.filter((row) => !row.paidAt && row.paidAmount > 0) : [];
  const planned = input.plan.map(({ month, amount }) => {
    const row = findRow(partial, month);
    return row ? { ...row, amount: roundMoney(row.paidAmount + amount) } : newRow(month, amount);
  });
  const closed = partial
    .filter((row) => !findRow(planned, row.month))
    .map((row) => ({ ...row, amount: row.paidAmount, paidAt: referenceDay }));

  const months = [...paid, ...closed, ...planned].sort((first, second) => first.month.getTime() - second.month.getTime());
  const [next] = pendingRows(months);
  return {
    ...base,
    dueDate: resolveNextDueDate(input.dueDate, next?.month, referenceDay),
    remainingInstallments: pendingRows(months).length,
    months,
  };
}
