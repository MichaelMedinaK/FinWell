import { addDays, today } from '@/domain/dates';
import { ALERT_WINDOW_DAYS } from '@/domain/debt';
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

export function createPersonalNote(userId: string, input: PersonalNoteInput) {
  return prisma.personalNote.create({ data: { ...input, userId } });
}

export function setPersonalDebtSettled(userId: string, id: string, settled: boolean) {
  return prisma.personalDebt.updateMany({ where: { id, userId }, data: { settled } });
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