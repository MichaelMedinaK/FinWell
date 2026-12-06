import { CreditCard, Landmark } from 'lucide-react';
import { estimateInstallmentAmount, getDebtTypeLabel, usesInstallments, type DebtWithDueInfo } from '@/domain/debt';
import { cn } from '@/lib/cn';
import { formatCurrency, formatDate } from '@/lib/format';
import { deleteDebtAction } from '@/server/actions/debt-actions';
import { DeleteButton } from '@/components/ui/DeleteButton';
import { DUE_STATUS_STYLES } from './due-status-presentation';
import { DueStatusBadge } from './DueStatusBadge';

const HEADER_CELL = 'px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500';

export function DebtTable({ debts }: { debts: readonly DebtWithDueInfo[] }) {
  return (
    <div className="card overflow-hidden !p-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[48rem] border-collapse text-sm">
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
            {debts.map((debt) => {
              const TypeIcon = debt.type === 'CREDIT_CARD' ? CreditCard : Landmark;
              const hasInstallments = usesInstallments(debt.type);

              return (
                <tr key={debt.id} className="transition-colors hover:bg-slate-50">
                  <td className={cn('border-l-4 px-4 py-3', DUE_STATUS_STYLES[debt.status].accent)}>
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                        <TypeIcon className="h-4 w-4" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">{debt.name}</p>
                        <p className="text-xs text-slate-500">{getDebtTypeLabel(debt.type)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                    {formatCurrency(debt.totalAmount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-700">
                    {hasInstallments ? debt.remainingInstallments : '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-700">
                    {hasInstallments ? formatCurrency(estimateInstallmentAmount(debt)) : '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">{formatDate(debt.dueDate)}</td>
                  <td className="px-4 py-3">
                    <DueStatusBadge daysUntilDue={debt.daysUntilDue} status={debt.status} />
                  </td>
                  <td className="px-2 py-3 text-right">
                    <DeleteButton
                      action={deleteDebtAction.bind(null, debt.id)}
                      confirmMessage={`¿Eliminar "${debt.name}"? Esta acción no se puede deshacer.`}
                      label={`Eliminar ${debt.name}`}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
