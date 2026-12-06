import { CreditCard, Landmark } from 'lucide-react';
import { estimateInstallmentAmount, getDebtTypeLabel, isRecurringDebt, usesInstallments, type DebtWithDueInfo } from '@/domain/debt';
import { cn } from '@/lib/cn';
import { formatCurrency, formatDate } from '@/lib/format';
import { deleteDebtAction } from '@/server/actions/debt-actions';
import { DeleteButton } from '@/components/ui/DeleteButton';
import { DebtPaidButton } from './DebtPaidButton';
import { DUE_STATUS_STYLES } from './due-status-presentation';
import { DueStatusBadge } from './DueStatusBadge';
import { EditDebtButton } from './EditDebtButton';
import { PaidBadge } from './PaidBadge';

const HEADER_CELL = 'px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500';

interface DebtTableProps {
  debts: readonly DebtWithDueInfo[];
  customConcepts: readonly string[];
}

function describeInstallments(debt: DebtWithDueInfo): string {
  if (isRecurringDebt(debt.type)) return 'Cada mes';
  return usesInstallments(debt.type) ? String(debt.remainingInstallments) : '—';
}

function describeInstallmentAmount(debt: DebtWithDueInfo): string {
  return usesInstallments(debt.type) || isRecurringDebt(debt.type) ? formatCurrency(estimateInstallmentAmount(debt)) : '—';
}

function accentFor(debt: DebtWithDueInfo): string {
  return debt.paidAt ? 'border-l-slate-300' : DUE_STATUS_STYLES[debt.status].accent;
}

function DebtIdentity({ debt }: { debt: DebtWithDueInfo }) {
  const TypeIcon = debt.type === 'CREDIT_CARD' ? CreditCard : Landmark;

  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
        <TypeIcon className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate font-semibold text-slate-900">{debt.name}</p>
        <p className="text-xs text-slate-500">{getDebtTypeLabel(debt.type)}</p>
      </div>
    </div>
  );
}

function DebtStatus({ debt }: { debt: DebtWithDueInfo }) {
  return debt.paidAt ? <PaidBadge /> : <DueStatusBadge daysUntilDue={debt.daysUntilDue} status={debt.status} />;
}

function DebtRowActions({ debt, customConcepts }: { debt: DebtWithDueInfo; customConcepts: readonly string[] }) {
  return (
    <>
      <EditDebtButton debt={debt} customConcepts={customConcepts} />
      <DeleteButton
        action={deleteDebtAction.bind(null, debt.id)}
        confirmMessage={`¿Eliminar "${debt.name}"? Esta acción no se puede deshacer.`}
        label={`Eliminar ${debt.name}`}
      />
    </>
  );
}

function DebtCardList({ debts, customConcepts }: DebtTableProps) {
  return (
    <ul className="space-y-3 md:hidden">
      {debts.map((debt) => (
        <li key={debt.id} className={cn('card space-y-3 border-l-4', accentFor(debt), debt.paidAt && 'opacity-70')}>
          <div className="flex items-start justify-between gap-3">
            <DebtIdentity debt={debt} />
            <DebtStatus debt={debt} />
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Monto total</dt>
              <dd className="font-semibold tabular-nums text-slate-900">{formatCurrency(debt.totalAmount)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Vence</dt>
              <dd className="text-slate-700">{formatDate(debt.dueDate)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Cuotas</dt>
              <dd className="tabular-nums text-slate-700">{describeInstallments(debt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Cuota aprox.</dt>
              <dd className="tabular-nums text-slate-700">{describeInstallmentAmount(debt)}</dd>
            </div>
          </dl>
          <div className="flex items-center gap-1 border-t border-slate-100 pt-3">
            <DebtPaidButton debtId={debt.id} isPaid={Boolean(debt.paidAt)} className="flex-1" />
            <DebtRowActions debt={debt} customConcepts={customConcepts} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function DebtDesktopTable({ debts, customConcepts }: DebtTableProps) {
  return (
    <div className="card hidden overflow-hidden !p-0 md:block">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Deudas ordenadas por fecha límite</caption>
          <thead className="border-b border-slate-200 bg-slate-50 text-left">
            <tr>
              <th scope="col" className={HEADER_CELL}>Deuda</th>
              <th scope="col" className={cn(HEADER_CELL, 'text-right')}>Monto total</th>
              <th scope="col" className={cn(HEADER_CELL, 'text-right')}>Cuotas</th>
              <th scope="col" className={cn(HEADER_CELL, 'text-right')}>Cuota aprox.</th>
              <th scope="col" className={HEADER_CELL}>Vence</th>
              <th scope="col" className={HEADER_CELL}>Estado</th>
              <th scope="col" className={HEADER_CELL}>
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {debts.map((debt) => (
              <tr key={debt.id} className={cn('transition-colors hover:bg-slate-50', debt.paidAt && 'opacity-70')}>
                <td className={cn('border-l-4 px-4 py-3', accentFor(debt))}>
                  <DebtIdentity debt={debt} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-slate-900">{formatCurrency(debt.totalAmount)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-700">{describeInstallments(debt)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-700">{describeInstallmentAmount(debt)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700">{formatDate(debt.dueDate)}</td>
                <td className="px-4 py-3">
                  <DebtStatus debt={debt} />
                </td>
                <td className="px-2 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <DebtPaidButton debtId={debt.id} isPaid={Boolean(debt.paidAt)} />
                    <DebtRowActions debt={debt} customConcepts={customConcepts} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DebtTable(props: DebtTableProps) {
  return (
    <>
      <DebtCardList {...props} />
      <DebtDesktopTable {...props} />
    </>
  );
}
