import { buildBalanceReminder } from '@/domain/account';
import { today } from '@/domain/dates';
import {
  balanceReminderNotificationKey, countUnread, debtNotificationKey, friendRequestNotificationKey,
  personalDebtNotificationKey, personalNoteNotificationKey, unplannedDebtNotificationKey,
} from '@/domain/notification';
import { prisma } from '@/lib/prisma';
import { listDebtAlerts, listUnplannedDebts } from './debt-service';
import { listIncomingRequests } from './friendship-service';
import { listPersonalAlerts } from './personal-record-service';

export async function listReadNotificationKeys(userId: string): Promise<Set<string>> {
  const rows = await prisma.notificationRead.findMany({ where: { userId }, select: { key: true } });
  return new Set(rows.map((row) => row.key));
}

export async function getNotifications(userId: string, referenceDay: Date = today()) {
  const [debtAlerts, unplannedDebts, personal, accounts, friendRequests, readKeys] = await Promise.all([
    listDebtAlerts(userId, referenceDay),
    listUnplannedDebts(userId, referenceDay),
    listPersonalAlerts(userId, referenceDay),
    prisma.moneyAccount.findMany({ where: { userId }, select: { id: true, name: true, balanceUpdatedAt: true } }),
    listIncomingRequests(userId),
    listReadNotificationKeys(userId),
  ]);
  const balanceReminder = buildBalanceReminder(accounts, referenceDay);

  const keys = [
    ...debtAlerts.map(debtNotificationKey),
    ...unplannedDebts.map(unplannedDebtNotificationKey),
    ...personal.debts.map((debt) => personalDebtNotificationKey(debt.id)),
    ...personal.notes.map((note) => personalNoteNotificationKey(note.id)),
    ...(balanceReminder ? [balanceReminderNotificationKey(balanceReminder)] : []),
    ...friendRequests.map((request) => friendRequestNotificationKey(request.id)),
  ];

  return { debtAlerts, unplannedDebts, personal, balanceReminder, friendRequests, readKeys, keys, unreadCount: countUnread(keys, readKeys) };
}

export async function setNotificationRead(userId: string, key: string, isRead: boolean): Promise<void> {
  if (isRead) {
    await prisma.notificationRead.createMany({ data: [{ userId, key }], skipDuplicates: true });
  } else {
    await prisma.notificationRead.deleteMany({ where: { userId, key } });
  }
}

export async function markNotificationsRead(userId: string, keys: readonly string[]): Promise<void> {
  if (keys.length === 0) return;
  await prisma.notificationRead.createMany({ data: keys.map((key) => ({ userId, key })), skipDuplicates: true });
}
