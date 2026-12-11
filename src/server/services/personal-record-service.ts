import { addDays, today } from '@/domain/dates';
import { ALERT_WINDOW_DAYS } from '@/domain/debt';
import { applyPersonalDebtPayment, remainingPersonalDebt, reviseAmountSettled } from '@/domain/personal-debt';
import { formatCurrency } from '@/lib/format';
import { prisma } from '@/lib/prisma';
import type { PersonalDebtInput, PersonalNoteInput } from '@/lib/validation/personal-record-input';

export async function listPersonalRecords(userId: string) {
  const [debts, notes] = await Promise.all([
    prisma.personalDebt.findMany({ where: { userId }, orderBy: [{ settled: 'asc' }, { createdAt: 'desc' }] }),
    prisma.personalNote.findMany({ where: { userId }, orderBy: [{ completed: 'asc' }, { createdAt: 'desc' }] }),
  ]);
  return { debts, notes };
}

export async function listPersonalAlerts(userId: string, referenceDay: Date = today()) {
  const deadline = addDays(referenceDay, ALERT_WINDOW_DAYS);
  const [debts, notes] = await Promise.all([
    prisma.personalDebt.findMany({
      where: { userId, settled: false, dueDate: { lte: deadline } }, orderBy: { dueDate: 'asc' },
    }),
    prisma.personalNote.findMany({
      where: { userId, completed: false, reminderDate: { lte: deadline } }, orderBy: { reminderDate: 'asc' },
    }),
  ]);
  return { debts, notes };
}

export function createPersonalDebt(userId: string, input: PersonalDebtInput) {
  return prisma.personalDebt.create({ data: { ...input, userId } });
}

export function updatePersonalDebt(userId: string, id: string, input: PersonalDebtInput) {
  return prisma.$transaction(async (tx) => {
    const debt = await tx.personalDebt.findFirst({ where: { id, userId } });
    if (!debt) throw new PersonalDebtPaymentError('El compromiso seleccionado no existe.');
    const settled = reviseAmountSettled(debt, input.amount);
    if (settled === null) {
      throw new PersonalDebtPaymentError(`El monto no puede ser menor a lo ya abonado (${formatCurrency(debt.paidAmount)}).`);
    }
    // La dirección no se edita: el formulario solo la conserva.
    const { direction: _direction, ...data } = input;
    return tx.personalDebt.update({ where: { id }, data: { ...data, settled } });
  });
}

export function createPersonalNote(userId: string, input: PersonalNoteInput) {
  return prisma.personalNote.create({ data: { ...input, userId } });
}

export function setPersonalDebtSettled(userId: string, id: string, settled: boolean) {
  return prisma.personalDebt.updateMany({ where: { id, userId }, data: { settled } });
}

export class PersonalDebtPaymentError extends Error {}

export function registerPersonalDebtPayment(userId: string, id: string, payment: number) {
  return prisma.$transaction(async (tx) => {
    const debt = await tx.personalDebt.findFirst({ where: { id, userId } });
    if (!debt) throw new PersonalDebtPaymentError('El compromiso seleccionado no existe.');
    const outcome = applyPersonalDebtPayment(debt, payment);
    if (!outcome) {
      throw new PersonalDebtPaymentError(`El abono no puede superar el saldo pendiente (${formatCurrency(remainingPersonalDebt(debt))}).`);
    }
    return tx.personalDebt.update({ where: { id }, data: outcome });
  });
}

export function setPersonalNoteCompleted(userId: string, id: string, completed: boolean) {
  return prisma.personalNote.updateMany({ where: { id, userId }, data: { completed } });
}

export function deletePersonalDebt(userId: string, id: string) {
  return prisma.personalDebt.deleteMany({ where: { id, userId } });
}

export function deletePersonalNote(userId: string, id: string) {
  return prisma.personalNote.deleteMany({ where: { id, userId } });
}