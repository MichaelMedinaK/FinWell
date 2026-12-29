import type { BalanceReminder } from './account';
import { toDateKey } from './dates';

/*
 * Las notificaciones no se guardan: se calculan desde deudas, cobros, notas y saldos.
 * Para recordar cuáles se leyeron, cada una tiene una clave estable. Si el motivo cambia
 * (p. ej. una deuda mueve su vencimiento tras pagar una cuota) la clave cambia y vuelve como no leída.
 */
export function debtNotificationKey(debt: { id: string; dueDate: Date }): string {
  return `debt:${debt.id}:${toDateKey(debt.dueDate)}`;
}

export function unplannedDebtNotificationKey(debt: { id: string; unplanned: number }): string {
  return `debt-unplanned:${debt.id}:${debt.unplanned}`;
}

export function personalDebtNotificationKey(id: string): string {
  return `personal-debt:${id}`;
}

export function personalNoteNotificationKey(id: string): string {
  return `personal-note:${id}`;
}

export function friendRequestNotificationKey(friendshipId: string): string {
  return `friend-request:${friendshipId}`;
}

export function balanceReminderNotificationKey(reminder: BalanceReminder): string {
  if (reminder.kind === 'NO_ACCOUNTS') return 'balance:no-accounts';
  const accountIds = reminder.accounts.map((account) => account.id).sort();
  return `balance:stale:${accountIds.join(',')}`;
}

export function countUnread(keys: readonly string[], readKeys: ReadonlySet<string>): number {
  return keys.filter((key) => !readKeys.has(key)).length;
}
