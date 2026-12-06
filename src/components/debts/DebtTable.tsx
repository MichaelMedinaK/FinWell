import type { DebtWithDueInfo } from '@/domain/debt';
import { cn } from '@/lib/cn';
import { formatCurrency, formatDate } from '@/lib/format';
import { deleteDebtAction } from '@/server/actions/debt-actions';
import { DeleteButton } from '@/components/ui/DeleteButton';
import { DebtCardItem } from './DebtCardItem';
import { DebtPaidButton } from './DebtPaidButton';
import { accentFor, DebtIdentity, DebtStatus, describeInstallmentAmount, describeInstallments } from './debt-presentation';
import { EditDebtButton } from './EditDebtButton';

const HEADER_CELL = 'px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500';

interface DebtTableProps {
  debts: readonly DebtWithDueInfo[];
  customConcepts: readonly string[];
}

function DebtCardList({ debts, customConcepts }: DebtTableProps) {
  return (
    <ul className="space-y-2 md:hidden">
      {debts.map((debt) => (
        <li key={debt.id}>
          <DebtCardItem debt={debt} customConcepts={customConcepts} />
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
                <td className={cn('border-l-4 px-3 py-2.5', accentFor(debt))}>
                  <DebtIdentity debt={debt} />
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums text-slate-900">{formatCurrency(debt.totalAmount)}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-700">{describeInstallments(debt)}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-700">{describeInstallmentAmount(debt)}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-slate-700">{formatDate(debt.dueDate)}</td>
                <td className="px-3 py-2.5">
                  <DebtStatus debt={debt} />
                </td>
                <td className="px-2 py-2.5">
                  <div className="flex items-center justify-end gap-1">
                    <DebtPaidButton debtId={debt.id} isPaid={Boolean(debt.paidAt)} />
                    <EditDebtButton debt={debt} customConcepts={customConcepts} />
                    <DeleteButton
                      action={deleteDebtAction.bind(null, debt.id)}
                      confirmMessage={`¿Eliminar "${debt.name}"? Esta acción no se puede deshacer.`}
                      label={`Eliminar ${debt.name}`}
                    />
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
