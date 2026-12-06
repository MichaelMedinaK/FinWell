import type { Metadata } from 'next';
import { toDateKey, today } from '@/domain/dates';
import { AccountsPanel } from '@/components/accounts/AccountsPanel';
import { TransactionActions } from '@/components/transactions/TransactionActions';
import { TransactionFiltersForm } from '@/components/transactions/TransactionFiltersForm';
import { TransactionList } from '@/components/transactions/TransactionList';
import { hasTransactionFilters, parseTransactionFilters } from '@/lib/validation/transaction-filter-input';
import { requireCompleteUser } from '@/server/auth/session';
import { listDebtPaymentOptions } from '@/server/services/debt-service';
import { listAccountsWithBalance } from '@/server/services/money-account-service';
import { listRecentTransactions } from '@/server/services/transaction-service';
import { listTransactionSubtypes } from '@/server/services/transaction-subtype-service';

export const metadata: Metadata = { title: 'Movimientos' };

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireCompleteUser();
  const filters = parseTransactionFilters(await searchParams);
  const [transactions, accounts, debts, subtypes] = await Promise.all([
    listRecentTransactions(user.id, filters),
    listAccountsWithBalance(user.id),
    listDebtPaymentOptions(user.id),
    // Se incluyen las inactivas para poder mostrar el nombre de movimientos antiguos.
    listTransactionSubtypes(true),
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div>
          <h1 className="sr-only text-2xl font-bold tracking-tight text-slate-900 md:not-sr-only md:text-3xl">Movimientos</h1>
          <p className="text-sm text-slate-500 md:mt-1">Registra tus entradas y salidas de dinero.</p>
        </div>
        <TransactionActions
          defaultDate={toDateKey(today())}
          accounts={accounts}
          debts={debts}
          subtypes={subtypes.filter((subtype) => subtype.active)}
          accountsList={<AccountsPanel accounts={accounts} showAddForm={false} />}
        />
      </div>

      <TransactionFiltersForm filters={filters} accounts={accounts} />

      <section className="min-w-0 space-y-3">
        <h2 className="font-semibold text-slate-900">{hasTransactionFilters(filters) ? 'Movimientos filtrados' : 'Últimos movimientos'}</h2>
        <TransactionList transactions={transactions} subtypes={subtypes} isFiltered={hasTransactionFilters(filters)} />
      </section>
    </div>
  );
}
