import { prisma } from '@/lib/prisma';
import { startOfMonthOffset, today } from '@/domain/dates';
import { isRecurringDebt, selectDebtsNeedingAttention } from '@/domain/debt';
import { isNewCustomConcept } from '@/domain/debt-concept';
import {
  buildDebtState,
  checkDebtMonth,
  setRecurrenceEnd,
  setRecurringAmount,
  uncheckDebtMonth,
  withSchedule,
  type DebtState,
  type ScheduledDebt,
} from '@/domain/debt-schedule';
import { DEBT_PAYMENT_SUBTYPE } from '@/domain/transaction';
import type { DebtInput } from '@/lib/validation/debt-input';
import type { MonthAmountInput } from '@/lib/validation/debt-month-input';
import { saveDebtState, toMonthData } from './debt-state';

export async function listDebtsWithDueInfo(userId: string, referenceDay: Date = today()) {
  const debts = await prisma.debt.findMany({
    where: { userId },
    include: { months: true },
    orderBy: [{ paidAt: { sort: 'asc', nulls: 'first' } }, { dueDate: 'asc' }],
  });
  return withSchedule(debts, referenceDay);
}

export function listOpenDebts(userId: string) {
  return prisma.debt.findMany({ where: { userId, paidAt: null }, include: { months: true }, orderBy: { dueDate: 'asc' } });
}

export async function listDebtAlerts(userId: string, referenceDay: Date = today()) {
  const debts = withSchedule(await listOpenDebts(userId), referenceDay);
  return selectDebtsNeedingAttention(debts.filter((debt) => debt.nextAmount !== null), referenceDay);
}

/** Saldos sin ningún mes asignado: no aparecen entre los pagos, así que se avisan aparte. */
export async function listUnplannedDebts(userId: string, referenceDay: Date = today()) {
  const debts = withSchedule(await listOpenDebts(userId), referenceDay);
  return debts.filter((debt) => debt.nextAmount === null && debt.unplanned > 0);
}

export async function listDebtPaymentOptions(userId: string) {
  const debts = withSchedule(await listOpenDebts(userId), today());
  return debts
    .filter((debt) => debt.nextAmount !== null || !isRecurringDebt(debt.type))
    .map((debt) => ({ id: debt.id, name: debt.name, installmentAmount: debt.nextAmount ?? debt.totalAmount }));
}

export async function sumDebtPaymentsInMonth(userId: string, monthStart: Date): Promise<number> {
  const result = await prisma.transaction.aggregate({
    where: { userId, subtype: DEBT_PAYMENT_SUBTYPE, date: { gte: monthStart, lt: startOfMonthOffset(monthStart, 1) } },
    _sum: { amount: true },
  });
  return result._sum.amount ?? 0;
}

export async function listCustomDebtConcepts(userId: string): Promise<string[]> {
  const concepts = await prisma.debtConcept.findMany({ where: { userId }, orderBy: { name: 'asc' }, select: { name: true } });
  return concepts.map((concept) => concept.name);
}

async function rememberCustomConcept(userId: string, name: string) {
  if (!isNewCustomConcept(name, await listCustomDebtConcepts(userId))) return;
  await prisma.debtConcept.createMany({ data: [{ userId, name }], skipDuplicates: true });
}

export async function createDebt(userId: string, input: DebtInput) {
  // Sin una deuda previa no hay meses pagados, así que el estado siempre se puede construir.
  const { months, ...state } = buildDebtState(null, input, today())!;
  const debt = await prisma.debt.create({
    data: { ...state, userId, name: input.name, type: input.type, months: { create: toMonthData(months) } },
  });
  await rememberCustomConcept(userId, input.name);
  return debt;
}

/** Aplica un cambio de dominio a una deuda del usuario. Devuelve false si no existe o el cambio no corresponde. */
function changeDebt(
  userId: string,
  id: string,
  change: (debt: ScheduledDebt) => DebtState | null,
  fields: { name?: string; type?: string } = {},
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const debt = await tx.debt.findFirst({ where: { id, userId }, include: { months: true } });
    const state = debt && change(debt);
    if (!state) return false;
    await saveDebtState(tx, id, state, fields);
    return true;
  });
}

export async function findDebtType(userId: string, id: string): Promise<string | undefined> {
  const debt = await prisma.debt.findFirst({ where: { id, userId }, select: { type: true } });
  return debt?.type;
}

export async function updateDebt(userId: string, id: string, input: DebtInput): Promise<boolean> {
  const saved = await changeDebt(userId, id, (debt) => buildDebtState(debt, input, today()), { name: input.name, type: input.type });
  if (saved) await rememberCustomConcept(userId, input.name);
  return saved;
}

export function setDebtMonthPaid(userId: string, id: string, month: Date, paid: boolean) {
  // Fecha "solo día": con la hora, un pago de fin de mes por la noche podría caer en el mes siguiente.
  return changeDebt(userId, id, (debt) =>
    paid ? checkDebtMonth(debt, month, today(), today()) : uncheckDebtMonth(debt, month, today()),
  );
}

export function setDebtMonthAmount(userId: string, id: string, { month, amount, scope }: MonthAmountInput) {
  return changeDebt(userId, id, (debt) => setRecurringAmount(debt, month, amount, scope, today()));
}

export function setDebtEndMonth(userId: string, id: string, endMonth: Date | null) {
  return changeDebt(userId, id, (debt) => setRecurrenceEnd(debt, endMonth));
}

export function setDebtPaid(userId: string, id: string, paid: boolean) {
  return prisma.debt.updateMany({ where: { id, userId }, data: { paidAt: paid ? new Date() : null } });
}

export function deleteDebt(userId: string, id: string) {
  return prisma.debt.deleteMany({ where: { id, userId } });
}
