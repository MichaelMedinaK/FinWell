import { prisma } from '@/lib/prisma';
import { addDays, today } from '@/domain/dates';
import { ALERT_WINDOW_DAYS, estimateInstallmentAmount, selectDebtsNeedingAttention, withDueInfo } from '@/domain/debt';
import { isNewCustomConcept } from '@/domain/debt-concept';
import { DEBT_PAYMENT_SUBTYPE } from '@/domain/transaction';
import type { DebtInput } from '@/lib/validation/debt-input';

export async function listDebtsWithDueInfo(userId: string, referenceDay: Date = today()) {
  const debts = await prisma.debt.findMany({ where: { userId }, orderBy: [{ paidAt: { sort: 'asc', nulls: 'first' } }, { dueDate: 'asc' }] });
  return withDueInfo(debts, referenceDay);
}

export async function listDebtAlerts(userId: string, referenceDay: Date = today()) {
  const debts = await prisma.debt.findMany({
    where: { userId, paidAt: null, dueDate: { lte: addDays(referenceDay, ALERT_WINDOW_DAYS) } },
    orderBy: { dueDate: 'asc' },
  });
  return selectDebtsNeedingAttention(debts, referenceDay);
}

export async function listDebtPaymentOptions(userId: string) {
  const debts = await prisma.debt.findMany({ where: { userId, paidAt: null }, orderBy: { dueDate: 'asc' } });
  return debts.map((debt) => ({ id: debt.id, name: debt.name, installmentAmount: estimateInstallmentAmount(debt) }));
}

// Pagos ya registrados contra deudas con saldo (los recurrentes no cuentan como saldo).
export async function sumDebtPayments(userId: string): Promise<number> {
  const result = await prisma.transaction.aggregate({
    where: { userId, subtype: DEBT_PAYMENT_SUBTYPE, debt: { is: { type: { not: 'MONTHLY_RECURRING' } } } },
    _sum: { amount: true },
  });
  return result._sum.amount ?? 0;
}

export function listInstallmentSources(userId: string) {
  return prisma.debt.findMany({ where: { userId, paidAt: null }, select: { type: true, totalAmount: true, remainingInstallments: true, dueDate: true } });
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
  const debt = await prisma.debt.create({ data: { ...input, userId } });
  await rememberCustomConcept(userId, input.name);
  return debt;
}

export async function updateDebt(userId: string, id: string, input: DebtInput) {
  const result = await prisma.debt.updateMany({ where: { id, userId }, data: input });
  if (result.count > 0) await rememberCustomConcept(userId, input.name);
  return result;
}

export function setDebtPaid(userId: string, id: string, paid: boolean) {
  return prisma.debt.updateMany({ where: { id, userId }, data: { paidAt: paid ? new Date() : null } });
}

export function deleteDebt(userId: string, id: string) {
  return prisma.debt.deleteMany({ where: { id, userId } });
}
