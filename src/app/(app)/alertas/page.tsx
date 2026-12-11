import type { Metadata } from 'next';
import Link from 'next/link';
import { ALERT_WINDOW_DAYS } from '@/domain/debt';
import { balanceReminderNotificationKey, friendRequestNotificationKey } from '@/domain/notification';
import { cn } from '@/lib/cn';
import { BalanceReminderCard } from '@/components/accounts/BalanceReminderCard';
import { AlertsPanel } from '@/components/alerts/AlertsPanel';
import { MarkAllReadButton } from '@/components/alerts/MarkAllReadButton';
import { NotificationReadToggle, UnreadDot } from '@/components/alerts/NotificationReadToggle';
import { PageHeader } from '@/components/ui/PageHeader';
import { requireCompleteUser } from '@/server/auth/session';
import { getNotifications } from '@/server/services/notification-service';
import { PersonalRecordsList } from '@/components/debts/PersonalRecordsList';

export const metadata: Metadata = { title: 'Alertas' };

export default async function AlertsPage() {
  const user = await requireCompleteUser();
  const { debtAlerts, personal, balanceReminder, friendRequests, readKeys, unreadCount } = await getNotifications(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alertas y recordatorios"
        description={`Pagos, cobros y recordatorios de los próximos ${ALERT_WINDOW_DAYS} días, además de los pendientes de días anteriores.`}
        action={<MarkAllReadButton unreadCount={unreadCount} />}
      />
      {balanceReminder && <BalanceReminderCard reminder={balanceReminder} isRead={readKeys.has(balanceReminderNotificationKey(balanceReminder))} />}
      {friendRequests.length > 0 && (
        <section className="space-y-3" aria-labelledby="friend-requests-heading">
          <h2 id="friend-requests-heading" className="font-semibold text-slate-900">Solicitudes de amistad</h2>
          <ul className="space-y-2">
            {friendRequests.map((request) => {
              const key = friendRequestNotificationKey(request.id);
              const isRead = readKeys.has(key);
              return (
                <li key={request.id} className={cn('card space-y-1', isRead && 'opacity-70')}>
                  <p className="flex items-center gap-2 font-medium text-slate-900">
                    <UnreadDot isRead={isRead} />
                    <span className="truncate">{request.requester.name ?? request.requester.email} quiere conectarse contigo</span>
                  </p>
                  <Link href="/amigos" className="text-sm font-medium text-emerald-700 hover:underline">Responder en Amigos</Link>
                  <div><NotificationReadToggle notificationKey={key} isRead={isRead} /></div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <AlertsPanel alerts={debtAlerts} readKeys={readKeys} />
      <section className="space-y-3">
        <h2 className="font-semibold text-slate-900">Compromisos personales y notas</h2>
        {personal.debts.length + personal.notes.length === 0 && <p className="text-sm text-slate-500">No hay recordatorios personales próximos ni vencidos.</p>}
        <PersonalRecordsList debts={personal.debts} notes={personal.notes} readKeys={readKeys} />
      </section>
      <p className="text-sm text-slate-500">
        ¿Pagaste o cambió una fecha?{' '}
        <Link href="/deudas" className="font-medium text-emerald-700 hover:underline">
          Gestiona tus deudas y tarjetas
        </Link>
        .
      </p>
    </div>
  );
}
