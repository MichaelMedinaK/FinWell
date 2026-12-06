import { Wallet } from 'lucide-react';
import { ACCOUNT_KIND_LABELS, BALANCE_REMINDER_DAYS, daysSinceBalanceUpdate, type AccountKind } from '@/domain/account';
import { cn } from '@/lib/cn';
import { formatCurrency, formatDaysAgo } from '@/lib/format';
import { deleteMoneyAccountAction } from '@/server/actions/transaction-actions';
import { DeleteButton } from '@/components/ui/DeleteButton';
import { AddAccountForm } from './AddAccountForm';
import { UpdateBalanceForm } from './UpdateBalanceForm';

export interface AccountSummary {
  id: string;
  name: string;
  kind: string;
  currency: string;
  balance: number;
  balanceUpdatedAt: Date;
}

export function AccountsPanel({ accounts, showAddForm = true }: { accounts: readonly AccountSummary[]; showAddForm?: boolean }) {
  return (
    <section id="mis-cuentas" data-tour="accounts" className="card space-y-4 scroll-mt-20" aria-labelledby="accounts-title">
      <div className="flex items-center gap-2">
        <Wallet className="h-5 w-5 text-emerald-600" aria-hidden />
        <h2 id="accounts-title" className="font-semibold text-slate-900">
          Mis cuentas
        </h2>
      </div>

      {accounts.length === 0 ? (
        <p className="text-sm text-slate-500">Agrega tu banco, Mercado Pago u otra billetera por su nombre para identificarla en tus movimientos.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {accounts.map((account) => {
            const daysSinceUpdate = daysSinceBalanceUpdate(account.balanceUpdatedAt);
            const needsUpdate = daysSinceUpdate > BALANCE_REMINDER_DAYS;

            return (
              <li key={account.id} className="py-2">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{account.name}</p>
                    <p className="text-xs text-slate-500">{ACCOUNT_KIND_LABELS[account.kind as AccountKind] ?? account.kind}</p>
                  </div>
                  <p className="whitespace-nowrap text-sm font-semibold text-slate-900">{formatCurrency(account.balance, account.currency)}</p>
                  <DeleteButton
                    action={deleteMoneyAccountAction.bind(null, account.id)}
                    confirmMessage={`¿Eliminar la cuenta "${account.name}"? También se borrarán los movimientos asociados.`}
                    label={`Eliminar cuenta ${account.name}`}
                  />
                </div>
                <div className="mt-1 space-y-2">
                  <p className={cn('text-xs', needsUpdate ? 'text-amber-700' : 'text-slate-500')}>{`Saldo confirmado ${formatDaysAgo(daysSinceUpdate)}`}</p>
                  <UpdateBalanceForm accountId={account.id} accountName={account.name} currentBalance={account.balance} needsUpdate={needsUpdate} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {showAddForm && <AddAccountForm />}
    </section>
  );
}
