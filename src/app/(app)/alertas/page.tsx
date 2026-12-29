import type { Metadata } from 'next';
import {
  balanceReminderNotificationKey, debtNotificationKey, friendRequestNotificationKey,
  personalDebtNotificationKey, personalNoteNotificationKey, unplannedDebtNotificationKey,
} from '@/domain/notification';
import { formatCurrency, formatShortDate } from '@/lib/format';
import { MarkAllReadButton } from '@/components/alerts/MarkAllReadButton';
import { NotificationRow } from '@/components/alerts/NotificationRow';
import { describeDaysUntilDue } from '@/components/debts/due-status-presentation';
import { requireCompleteUser } from '@/server/auth/session';
import { getNotifications } from '@/server/services/notification-service';

export const metadata: Metadata = { title: 'Alertas' };

export default async function AlertsPage() {
  const user = await requireCompleteUser();
  const { debtAlerts, unplannedDebts, personal, balanceReminder, friendRequests, readKeys, unreadCount } = await getNotifications(user.id);
  const notifications = [
    ...debtAlerts.map((debt) => ({
      key: debtNotificationKey(debt),
      message: `${debt.name} ${describeDaysUntilDue(debt.daysUntilDue).toLowerCase()} · ${formatCurrency(debt.nextAmount ?? debt.totalAmount)}`,
      href: '/deudas',
      urgent: debt.daysUntilDue <= 0,
    })),
    ...unplannedDebts.map((debt) => ({
      key: unplannedDebtNotificationKey(debt),
      message: `Falta planificar ${formatCurrency(debt.unplanned)} de ${debt.name}`,
      href: '/deudas',
    })),
    ...personal.debts.map((debt) => ({
      key: personalDebtNotificationKey(debt.id),
      message: `${debt.direction === 'RECEIVABLE' ? 'Cobro' : 'Compromiso'}: ${debt.reference}${debt.dueDate ? ` · ${formatShortDate(debt.dueDate)}` : ''}`,
      href: '/deudas#cobros',
    })),
    ...personal.notes.map((note) => ({
      key: personalNoteNotificationKey(note.id),
      message: `Nota${note.reminderDate ? ` del ${formatShortDate(note.reminderDate)}` : ''}: ${note.content}`,
      href: '/deudas#notas',
    })),
    ...(balanceReminder ? [{
      key: balanceReminderNotificationKey(balanceReminder),
      message: balanceReminder.kind === 'NO_ACCOUNTS'
        ? 'Agrega tu primera cuenta'
        : `Confirma el saldo de ${balanceReminder.accounts.map((account) => account.name).join(', ')}`,
      href: '/movimientos#mis-cuentas',
    }] : []),
    ...friendRequests.map((request) => ({
      key: friendRequestNotificationKey(request.id),
      message: `${request.requester.name ?? request.requester.email} quiere conectarse contigo`,
      href: '/amigos',
    })),
  ];

  return (
    <div className="space-y-3">
      <header className="flex items-center justify-end gap-2 md:justify-between">
        <h1 className="sr-only text-2xl font-bold tracking-tight text-slate-900 md:not-sr-only">Alertas</h1>
        <MarkAllReadButton unreadCount={unreadCount} />
      </header>
      {notifications.length > 0 ? (
        <ul aria-label="Notificaciones" className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-surface">
          {notifications.map(({ key, ...notification }) => (
            <NotificationRow key={key} notificationKey={key} isRead={readKeys.has(key)} {...notification} />
          ))}
        </ul>
      ) : (
        <p className="card text-sm text-slate-500">No tienes alertas pendientes ni próximas.</p>
      )}
    </div>
  );
}
