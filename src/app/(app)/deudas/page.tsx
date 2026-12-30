import type { Metadata } from 'next';
import { today } from '@/domain/dates';
import { isCardDebt } from '@/domain/debt-concept';
import { countProjectionMonths, listMonthlyDebtPayments, listProjectionMonths, resolveProjectionMonth, summarizeMonthlyDebtProgress } from '@/domain/financial-health';
import { formatCurrency, formatMonthName } from '@/lib/format';
import { DebtList } from '@/components/debts/DebtList';
import { DebtActions } from '@/components/debts/DebtActions';
import { DebtMonthSelect } from '@/components/debts/DebtMonthSelect';
import { ExcelDownloadLink } from '@/components/ui/ExcelDownloadLink';
import { requireCompleteUser } from '@/server/auth/session';
import { listCustomDebtConcepts, listDebtsWithDueInfo, sumDebtPaymentsInMonth } from '@/server/services/debt-service';
import { listPersonalRecords } from '@/server/services/personal-record-service';
import { PersonalRecordForm } from '@/components/debts/PersonalRecordForm';
import { PersonalRecordsList } from '@/components/debts/PersonalRecordsList';

export const metadata: Metadata = { title: 'Deudas' };

export default async function DebtsPage({ searchParams }: { searchParams: Promise<{ mes?: string | string[] }> }) {
  const user = await requireCompleteUser();
  const referenceDay = today();
  const [debts, personal, customConcepts] = await Promise.all([
    listDebtsWithDueInfo(user.id, referenceDay),
    listPersonalRecords(user.id),
    listCustomDebtConcepts(user.id),
  ]);
  const pendingDebts = debts.filter((debt) => !debt.paidAt);
  const months = listProjectionMonths(referenceDay, countProjectionMonths(pendingDebts, referenceDay));
  const month = resolveProjectionMonth((await searchParams).mes, months);
  const monthPayments = await sumDebtPaymentsInMonth(user.id, month.start);
  const progress = summarizeMonthlyDebtProgress(debts, monthPayments, referenceDay, month.offset);
  const monthName = formatMonthName(month.start);
  const monthDebts = listMonthlyDebtPayments(debts, referenceDay, month.offset);
  // Una deuda con varias cuotas atrasadas cuenta una sola vez.
  const pendingMonthDebts = [...new Map(monthDebts.filter((payment) => !payment.isPaid).map(({ debt }) => [debt.id, debt])).values()];
  const creditCardCount = pendingMonthDebts.filter(isCardDebt).length;
  const debtCount = pendingMonthDebts.length - creditCardCount;
  const unassignedDebts = month.offset === 0 ? pendingDebts.filter((debt) => debt.nextAmount === null && debt.unplanned > 0) : [];
  const openPersonalDebts = personal.debts.filter((debt) => !debt.settled);
  const settledPersonalDebts = personal.debts.filter((debt) => debt.settled);

  return (
    <div className="space-y-3">
      <DebtActions customConcepts={customConcepts}>
        <DebtMonthSelect months={months} selectedKey={month.key} />
      </DebtActions>

      <section aria-labelledby="debt-month-heading">
        <div className="card space-y-2 p-3 md:p-3">
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <div>
              <h2 id="debt-month-heading" className="text-xs text-slate-500">Deuda total de {monthName}</h2>
              <p className="text-xl font-bold tabular-nums text-slate-900">{formatCurrency(progress.total)}</p>
            </div>
            <p className="text-xs text-slate-500">
              {debtCount} {debtCount === 1 ? 'deuda' : 'deudas'} · {creditCardCount} {creditCardCount === 1 ? 'tarjeta' : 'tarjetas'}
              <span className="sr-only"> por pagar en {monthName}</span>
            </p>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={`Avance del pago de tus deudas de ${monthName}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.paidPercent}>
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress.paidPercent}%` }} />
          </div>
          <div className="flex flex-wrap justify-between gap-x-3 text-xs tabular-nums text-slate-500">
            <p><span className="font-medium text-emerald-700">{formatCurrency(progress.paid)}</span> pagado</p>
            <p><span className="font-medium text-slate-700">{formatCurrency(progress.remaining)}</span> pendiente</p>
          </div>
        </div>
      </section>

      <section aria-label="Lista de deudas">
        {debts.length === 0 ? (
          <p className="card text-sm text-slate-500">Sin deudas registradas.</p>
        ) : (
          <DebtList monthPayments={monthDebts} unassignedDebts={unassignedDebts} monthName={monthName} customConcepts={customConcepts} />
        )}
        {debts.length > 0 && (
          <div className="mt-2 flex justify-end">
            <ExcelDownloadLink href="/api/export/deudas" />
          </div>
        )}
      </section>

      <div className="grid items-start gap-3 border-t border-slate-200 pt-3 lg:grid-cols-2">
        <section id="cobros" className="min-w-0 scroll-mt-16 space-y-2" aria-labelledby="personal-debts-heading">
          <h2 id="personal-debts-heading" className="font-semibold text-slate-900">Cobros y compromisos</h2>
          {openPersonalDebts.length === 0 && <p className="text-sm text-slate-500">Sin compromisos pendientes.</p>}
          <PersonalRecordsList debts={openPersonalDebts} notes={[]} />
          {settledPersonalDebts.length > 0 && (
            <details className="group space-y-3">
              <summary className="cursor-pointer rounded-lg py-1 text-sm font-medium text-slate-500 hover:text-slate-700">
                <span className="group-open:hidden">Mostrar saldados ({settledPersonalDebts.length})</span>
                <span className="hidden group-open:inline">Ocultar saldados</span>
              </summary>
              <PersonalRecordsList debts={settledPersonalDebts} notes={[]} />
            </details>
          )}
        </section>
        <section id="notas" className="min-w-0 scroll-mt-16 space-y-2" aria-labelledby="personal-notes-heading">
          <h2 id="personal-notes-heading" className="font-semibold text-slate-900">Notas y recordatorios</h2>
          <PersonalRecordForm kind="note" />
          {personal.notes.length === 0 && <p className="text-sm text-slate-500">Sin notas guardadas.</p>}
          <PersonalRecordsList debts={[]} notes={personal.notes} />
        </section>
      </div>
    </div>
  );
}
