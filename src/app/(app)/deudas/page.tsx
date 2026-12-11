import type { Metadata } from 'next';
import { CreditCard } from 'lucide-react';
import { summarizeDebtProgress } from '@/domain/debt';
import { formatCurrency } from '@/lib/format';
import { DebtTable } from '@/components/debts/DebtTable';
import { DebtActions } from '@/components/debts/DebtActions';
import { EmptyState } from '@/components/ui/EmptyState';
import { requireCompleteUser } from '@/server/auth/session';
import { listCustomDebtConcepts, listDebtsWithDueInfo, sumDebtPayments } from '@/server/services/debt-service';
import { listPersonalRecords } from '@/server/services/personal-record-service';
import { PersonalRecordForm } from '@/components/debts/PersonalRecordForm';
import { PersonalRecordsList } from '@/components/debts/PersonalRecordsList';

export const metadata: Metadata = { title: 'Deudas' };

export default async function DebtsPage() {
  const user = await requireCompleteUser();
  const [debts, personal, customConcepts, paymentsTotal] = await Promise.all([
    listDebtsWithDueInfo(user.id),
    listPersonalRecords(user.id),
    listCustomDebtConcepts(user.id),
    sumDebtPayments(user.id),
  ]);
  const pendingDebts = debts.filter((debt) => !debt.paidAt);
  const progress = summarizeDebtProgress(debts, paymentsTotal);
  const creditCardCount = pendingDebts.filter((debt) => debt.type === 'CREDIT_CARD').length;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div>
          <h1 className="sr-only text-2xl font-bold tracking-tight text-slate-900 md:not-sr-only md:text-3xl">Deudas</h1>
          <p className="text-sm text-slate-500 md:mt-1">Tus pagos, cobros pendientes y recordatorios.</p>
        </div>
        <DebtActions customConcepts={customConcepts} />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <div className="card col-span-2 md:col-span-1">
          <p className="text-xs text-slate-500">Deuda total</p>
          <p className="mt-1 truncate text-xl font-bold text-slate-900">{formatCurrency(progress.total)}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Avance del pago de tus deudas" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.paidPercent}>
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress.paidPercent}%` }} />
          </div>
          <p className="mt-1 text-xs text-slate-500">{progress.paidPercent} % pagado</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">Ya pagada</p>
          <p className="mt-1 truncate text-base font-bold text-emerald-600 md:text-xl">{formatCurrency(progress.paid)}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">Falta por pagar</p>
          <p className="mt-1 truncate text-base font-bold text-slate-900 md:text-xl">{formatCurrency(progress.remaining)}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">Deudas</p>
          <p className="mt-1 text-base font-bold text-slate-900 md:text-xl">{pendingDebts.length - creditCardCount}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">Tarjetas</p>
          <p className="mt-1 text-base font-bold text-slate-900 md:text-xl">{creditCardCount}</p>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="font-semibold text-slate-900">Lista de deudas</h2>
        {debts.length === 0 ? (
          <EmptyState icon={CreditCard} title="Sin deudas registradas" description="Agrega tus deudas y tarjetas para recibir avisos antes de su vencimiento." />
        ) : (
          <DebtTable debts={debts} customConcepts={customConcepts} />
        )}
      </section>

      <div className="grid items-start gap-6 border-t border-slate-200 pt-6 lg:grid-cols-2">
        <section className="min-w-0 space-y-4" aria-labelledby="personal-debts-heading">
          <h2 id="personal-debts-heading" className="font-semibold text-slate-900">Cobros y compromisos</h2>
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
    </div>
  );
}
