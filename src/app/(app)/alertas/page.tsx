import type { Metadata } from 'next';
import Link from 'next/link';
import { ALERT_WINDOW_DAYS } from '@/domain/debt';
import { AlertsPanel } from '@/components/alerts/AlertsPanel';
import { PageHeader } from '@/components/ui/PageHeader';
import { requireCompleteUser } from '@/server/auth/session';
import { listDebtAlerts } from '@/server/services/debt-service';
import { listPersonalAlerts } from '@/server/services/personal-record-service';
import { PersonalRecordsList } from '@/components/debts/PersonalRecordsList';

export const metadata: Metadata = { title: 'Alertas' };

export default async function AlertsPage() {
  const user = await requireCompleteUser();
  const [alerts, personal] = await Promise.all([listDebtAlerts(user.id), listPersonalAlerts(user.id)]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alertas y recordatorios"
        description={`Pagos, cobros y recordatorios de los próximos ${ALERT_WINDOW_DAYS} días, además de los pendientes de días anteriores.`}
      />
      <AlertsPanel alerts={alerts} />
      <section className="space-y-3">
        <h2 className="font-semibold text-slate-900">Compromisos personales y notas</h2>
        {personal.debts.length + personal.notes.length === 0 && <p className="text-sm text-slate-500">No hay recordatorios personales próximos ni vencidos.</p>}
        <PersonalRecordsList debts={personal.debts} notes={personal.notes} />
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
