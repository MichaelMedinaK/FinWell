import { formatCurrency, formatDate } from '@/lib/format';
import { deleteSettlementAction, deleteSharedExpenseAction } from '@/server/actions/friend-actions';
import { DeleteButton } from '@/components/ui/DeleteButton';

interface SharedLedgerProps {
  userId: string;
  friendName: string;
  expenses: readonly { id: string; description: string; amount: number; owedAmount: number; date: Date; paidById: string; createdById: string }[];
  settlements: readonly { id: string; amount: number; date: Date; fromUserId: string }[];
}

export function SharedLedger({ userId, friendName, expenses, settlements }: SharedLedgerProps) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section className="min-w-0 space-y-3" aria-labelledby="shared-expenses-heading">
        <h2 id="shared-expenses-heading" className="font-semibold text-slate-900">Gastos en común</h2>
        {expenses.length === 0 && <p className="text-sm text-slate-500">Aún no hay gastos en común.</p>}
        <ul className="space-y-2">
          {expenses.map((expense) => {
            const paidByMe = expense.paidById === userId;
            return (
              <li key={expense.id} className="card flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{expense.description}</p>
                  <p className="text-xs text-slate-500">
                    {formatDate(expense.date)} · Total {formatCurrency(expense.amount)} · Pagó {paidByMe ? 'tú' : friendName}
                  </p>
                  <p className={paidByMe ? 'text-xs font-medium text-emerald-700' : 'text-xs font-medium text-rose-700'}>
                    {paidByMe ? `${friendName} te debe` : `Le debes a ${friendName}`} {formatCurrency(expense.owedAmount)}
                  </p>
                </div>
                {expense.createdById === userId && (
                  <DeleteButton action={deleteSharedExpenseAction.bind(null, expense.id)} confirmMessage="¿Eliminar este gasto en común?" label={`Eliminar ${expense.description}`} />
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="min-w-0 space-y-3" aria-labelledby="settlements-heading">
        <h2 id="settlements-heading" className="font-semibold text-slate-900">Pagos entre ustedes</h2>
        {settlements.length === 0 && <p className="text-sm text-slate-500">Aún no hay pagos registrados.</p>}
        <ul className="space-y-2">
          {settlements.map((settlement) => (
            <li key={settlement.id} className="card flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-slate-900">
                  {settlement.fromUserId === userId ? `Le pagaste a ${friendName}` : `${friendName} te pagó`} {formatCurrency(settlement.amount)}
                </p>
                <p className="text-xs text-slate-500">{formatDate(settlement.date)}</p>
              </div>
              <DeleteButton action={deleteSettlementAction.bind(null, settlement.id)} confirmMessage="¿Eliminar este pago?" label="Eliminar pago" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
