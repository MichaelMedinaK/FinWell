import type { Metadata } from 'next';
import Link from 'next/link';
import { ALERT_WINDOW_DAYS } from '@/domain/debt';
import { balanceReminderNotificationKey } from '@/domain/notification';
import { BalanceReminderCard } from '@/components/accounts/BalanceReminderCard';
import { AlertsPanel } from '@/components/alerts/AlertsPanel';
import { MarkAllReadButton } from '@/components/alerts/MarkAllReadButton';
import { PageHeader } from '@/components/ui/PageHeader';
import { requireCompleteUser } from '@/server/auth/session';
import { getNotifications } from '@/server/services/notification-service';
import { PersonalRecordsList } from '@/components/debts/PersonalRecordsList';

export const metadata: Metadata = { title: 'Alertas' };

export default async function AlertsPage() {
  const user = await requireCompleteUser();
  const { debtAlerts, personal, balanceReminder, readKeys, unreadCount } = await getNotifications(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alertas y recordatorios"
        description={`Pagos, cobros y recordatorios de los próximos ${ALERT_WINDOW_DAYS} días, además de los pendientes de días anteriores.`}
        action={<MarkAllReadButton unreadCount={unreadCount} />}
      />
      {balanceReminder && <BalanceReminderCard reminder={balanceReminder} isRead={readKeys.has(balanceReminderNotificationKey(balanceReminder))} />}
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
