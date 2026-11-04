import type { Metadata } from 'next';
import { CreditCard } from 'lucide-react';
import { sumOutstandingDebt } from '@/domain/debt';
import { formatCurrency } from '@/lib/format';
import { DebtCard } from '@/components/debts/DebtCard';
import { DebtFormToggle } from '@/components/debts/DebtFormToggle';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { requireCompleteUser } from '@/server/auth/session';
import { listDebtsWithDueInfo } from '@/server/services/debt-service';
import { listPersonalRecords } from '@/server/services/personal-record-service';
import { PersonalRecordForm } from '@/components/debts/PersonalRecordForm';
import { PersonalRecordsList } from '@/components/debts/PersonalRecordsList';

export const metadata: Metadata = { title: 'Deudas y tarjetas' };

export default async function DebtsPage() {
  const user = await requireCompleteUser();
  const [debts, personal] = await Promise.all([listDebtsWithDueInfo(user.id), listPersonalRecords(user.id)]);
  const creditCardCount = debts.filter((debt) => debt.type === 'CREDIT_CARD').length;

  return (
    <div className="space-y-6">
      <PageHeader title="Deudas y tarjetas" description="Tus pagos, cobros pendientes y recordatorios." />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="min-w-0 space-y-4" aria-labelledby="personal-debts-heading">
          <h2 id="personal-debts-heading" className="font-semibold text-slate-900">Debo / Me deben</h2>
          <PersonalRecordForm kind="debt" />
          {personal.debts.length === 0 && <p className="text-sm text-slate-500">Sin compromisos personales.</p>}
          <PersonalRecordsList debts={personal.debts} notes={[]} />
        </section>
        <section className="min-w-0 space-y-4" aria-labelledby="personal-notes-heading">
          <h2 id="personal-notes-heading" className="font-semibold text-slate-900">Notas y recordatorios</h2>
          <PersonalRecordForm kind="note" />
          {personal.notes.length === 0 && <p className="text-sm text-slate-500">Sin notas guardadas.</p>}
          <PersonalRecordsList debts={[]} notes={personal.notes} />
        </section>
      </div>

      <h2 className="border-t border-slate-200 pt-6 font-semibold text-slate-900">Deudas en cuotas y tarjetas</h2>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <div className="card col-span-2 md:col-span-1">
          <p className="text-xs text-slate-500">Deuda total</p>
          <p className="mt-1 truncate text-xl font-bold text-slate-900 md:text-xl">{formatCurrency(sumOutstandingDebt(debts))}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">Deudas</p>
          <p className="mt-1 text-base font-bold text-slate-900 md:text-xl">{debts.length - creditCardCount}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">Tarjetas</p>
          <p className="mt-1 text-base font-bold text-slate-900 md:text-xl">{creditCardCount}</p>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
        <DebtFormToggle />
        <section className="space-y-3">
          <h2 className="font-semibold text-slate-900">Ordenadas por fecha límite</h2>
          {debts.length === 0 ? (
            <EmptyState icon={CreditCard} title="Sin deudas registradas" description="Agrega tus deudas y tarjetas para recibir avisos antes de su vencimiento." />
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {debts.map((debt) => (
                <DebtCard key={debt.id} debt={debt} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
