import type { Metadata } from 'next';
import { startOfMonthOffset, toDateKey, today } from '@/domain/dates';
import { summarizePeriod } from '@/domain/transaction';
import { formatCurrency } from '@/lib/format';
import { AccountsPanel } from '@/components/accounts/AccountsPanel';
import { TransactionActions } from '@/components/transactions/TransactionActions';
import { TransactionFiltersForm } from '@/components/transactions/TransactionFiltersForm';
import { TransactionList } from '@/components/transactions/TransactionList';
import { ExcelDownloadLink } from '@/components/ui/ExcelDownloadLink';
import { hasTransactionFilters, parseTransactionFilters } from '@/lib/validation/transaction-filter-input';
import { requireCompleteUser } from '@/server/auth/session';
import { listDebtPaymentOptions } from '@/server/services/debt-service';
import { listAccountsWithBalance } from '@/server/services/money-account-service';
import { getCurrentBalance, listRecentTransactions, listTransactionsSince } from '@/server/services/transaction-service';
import { listTransactionSubtypes } from '@/server/services/transaction-subtype-service';

export const metadata: Metadata = { title: 'Movimientos' };

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireCompleteUser();
  const params = await searchParams;
  const filters = parseTransactionFilters(params);
  // La descarga aplica los mismos filtros que la lista.
  const exportQuery = new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) => (typeof value === 'string' ? [[key, value]] : [])),
  ).toString();
  const [transactions, accounts, debts, subtypes, balance, monthTransactions] = await Promise.all([
    listRecentTransactions(user.id, filters),
    listAccountsWithBalance(user.id),
    listDebtPaymentOptions(user.id),
    // Se incluyen las inactivas para poder mostrar el nombre de movimientos antiguos.
    listTransactionSubtypes(true),
    getCurrentBalance(user.id),
    listTransactionsSince(user.id, startOfMonthOffset(today(), 0)),
  ]);
  const { month } = summarizePeriod(monthTransactions, today());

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

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <div className="card col-span-2 md:col-span-1">
          <p className="text-xs text-slate-500">Balance actual</p>
          <p className="mt-1 truncate text-xl font-bold text-slate-900">{formatCurrency(balance)}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">Entradas del mes</p>
          <p className="mt-1 truncate text-base font-bold text-emerald-700 md:text-xl">{formatCurrency(month.income)}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">Salidas del mes</p>
          <p className="mt-1 truncate text-base font-bold text-rose-700 md:text-xl">{formatCurrency(month.expense)}</p>
        </div>
      </div>

      <TransactionFiltersForm filters={filters} accounts={accounts} />

      <section className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-slate-900">{hasTransactionFilters(filters) ? 'Movimientos filtrados' : 'Últimos movimientos'}</h2>
          {transactions.length > 0 && <ExcelDownloadLink href={`/api/export/movimientos${exportQuery ? `?${exportQuery}` : ''}`} />}
        </div>
        <TransactionList transactions={transactions} subtypes={subtypes} isFiltered={hasTransactionFilters(filters)} />
      </section>
    </div>
  );
}
