import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseDateOnly } from '@/domain/dates';

const database = vi.hoisted(() => ({
  personalDebt: { findMany: vi.fn(), create: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
  personalNote: { findMany: vi.fn(), create: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
}));

vi.mock('@/lib/prisma', () => ({ prisma: database }));

import {
  createPersonalDebt, createPersonalNote, deletePersonalDebt, deletePersonalNote,
  listPersonalAlerts, listPersonalRecords, setPersonalDebtSettled, setPersonalNoteCompleted,
} from '../personal-record-service';

describe('personal records ownership and reminders', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    database.personalDebt.findMany.mockResolvedValue([]);
    database.personalNote.findMany.mockResolvedValue([]);
  });

  it('only lists records belonging to the current user', async () => {
    await listPersonalRecords('owner');
    for (const model of [database.personalDebt, database.personalNote]) {
      expect(model.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'owner' } }));
    }
  });

  it('includes overdue records and the fifth day, excluding completed and undated records', async () => {
    const referenceDay = parseDateOnly('2026-10-28')!;
    const deadline = parseDateOnly('2026-11-02')!;
    await listPersonalAlerts('owner', referenceDay);
    expect(database.personalDebt.findMany).toHaveBeenCalledWith({
      where: { userId: 'owner', settled: false, dueDate: { lte: deadline } }, orderBy: { dueDate: 'asc' },
    });
    expect(database.personalNote.findMany).toHaveBeenCalledWith({
      where: { userId: 'owner', completed: false, reminderDate: { lte: deadline } }, orderBy: { reminderDate: 'asc' },
    });
  });

  it('assigns ownership on creation', async () => {
    const debt = { direction: 'RECEIVABLE' as const, reference: 'Derek', amount: 100, dueDate: null, notes: null };
    const note = { content: 'Derek me pagó por Mercado Pago', reminderDate: null };
    await createPersonalDebt('owner', debt);
    await createPersonalNote('owner', note);
    expect(database.personalDebt.create).toHaveBeenCalledWith({ data: { ...debt, userId: 'owner' } });
    expect(database.personalNote.create).toHaveBeenCalledWith({ data: { ...note, userId: 'owner' } });
  });

  it('scopes settlement and completion updates to the owner, including reopening', async () => {
    for (const completed of [true, false]) {
      await setPersonalDebtSettled('owner', 'debt-id', completed);
      await setPersonalNoteCompleted('owner', 'note-id', completed);
      expect(database.personalDebt.updateMany).toHaveBeenCalledWith({ where: { id: 'debt-id', userId: 'owner' }, data: { settled: completed } });
      expect(database.personalNote.updateMany).toHaveBeenCalledWith({ where: { id: 'note-id', userId: 'owner' }, data: { completed } });
    }
  });

  it('never deletes records without checking ownership', async () => {
    await deletePersonalDebt('other-user', 'debt-id');
    await deletePersonalNote('other-user', 'note-id');
    expect(database.personalDebt.deleteMany).toHaveBeenCalledWith({ where: { id: 'debt-id', userId: 'other-user' } });
    expect(database.personalNote.deleteMany).toHaveBeenCalledWith({ where: { id: 'note-id', userId: 'other-user' } });
  });
});