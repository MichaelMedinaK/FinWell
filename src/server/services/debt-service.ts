import { prisma } from '@/lib/prisma';
import { addDays, today } from '@/domain/dates';
import { ALERT_WINDOW_DAYS, estimateInstallmentAmount, selectDebtsNeedingAttention, withDueInfo } from '@/domain/debt';
import { isNewCustomConcept } from '@/domain/debt-concept';
import type { DebtInput } from '@/lib/validation/debt-input';

export async function listDebtsWithDueInfo(userId: string, referenceDay: Date = today()) {
  const debts = await prisma.debt.findMany({ where: { userId }, orderBy: { dueDate: 'asc' } });
  return withDueInfo(debts, referenceDay);
}

export async function listDebtAlerts(userId: string, referenceDay: Date = today()) {
  const debts = await prisma.debt.findMany({
    where: { userId, dueDate: { lte: addDays(referenceDay, ALERT_WINDOW_DAYS) } },
    orderBy: { dueDate: 'asc' },
  });
  return selectDebtsNeedingAttention(debts, referenceDay);
}

export async function listDebtPaymentOptions(userId: string) {
  const debts = await prisma.debt.findMany({ where: { userId }, orderBy: { dueDate: 'asc' } });
  return debts.map((debt) => ({ id: debt.id, name: debt.name, installmentAmount: estimateInstallmentAmount(debt) }));
}

export function listInstallmentSources(userId: string) {
  return prisma.debt.findMany({ where: { userId }, select: { totalAmount: true, remainingInstallments: true } });
}

export async function listCustomDebtConcepts(userId: string): Promise<string[]> {
  const concepts = await prisma.debtConcept.findMany({ where: { userId }, orderBy: { name: 'asc' }, select: { name: true } });
  return concepts.map((concept) => concept.name);
}

export async function createDebt(userId: string, input: DebtInput) {
  const customConcepts = await listCustomDebtConcepts(userId);
  const saveConcept = isNewCustomConcept(input.name, customConcepts);
  const debt = prisma.debt.create({ data: { ...input, userId } });
  if (!saveConcept) return debt;

  const concept = prisma.debtConcept.createMany({ data: [{ userId, name: input.name }], skipDuplicates: true });
  const [created] = await prisma.$transaction([debt, concept]);
  return created;
}

export function deleteDebt(userId: string, id: string) {
  return prisma.debt.deleteMany({ where: { id, userId } });
}
