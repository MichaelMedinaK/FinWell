import Link from 'next/link';
import { Search } from 'lucide-react';
import { toDateKey } from '@/domain/dates';
import { TRANSACTION_TYPE_LABELS, TRANSACTION_TYPES } from '@/domain/transaction';
import { NO_ACCOUNT_FILTER, hasTransactionFilters, type TransactionFilters } from '@/lib/validation/transaction-filter-input';
import { FormField } from '@/components/ui/FormField';
import type { AccountOption } from './TransactionForm';

interface TransactionFiltersFormProps {
  filters: TransactionFilters;
  accounts: readonly AccountOption[];
}

// Formulario GET: los filtros quedan en la URL y la página se vuelve a renderizar en el servidor.
export function TransactionFiltersForm({ filters, accounts }: TransactionFiltersFormProps) {
  const accountValue = filters.accountId === null ? NO_ACCOUNT_FILTER : (filters.accountId ?? '');

  return (
    <form method="get" className="card grid grid-cols-2 items-end gap-3 md:grid-cols-3 xl:grid-cols-6" aria-label="Filtrar movimientos">
      <div className="col-span-2 md:col-span-3 xl:col-span-2">
        <FormField label="Buscar" htmlFor="filter-q">
          <input id="filter-q" name="q" type="search" maxLength={60} defaultValue={filters.query ?? ''} placeholder="Descripción o categoría" className="form-input" />
        </FormField>
      </div>
      <FormField label="Tipo" htmlFor="filter-type">
        <select id="filter-type" name="type" defaultValue={filters.type ?? ''} className="form-input">
          <option value="">Todos</option>
          {TRANSACTION_TYPES.map((type) => (
            <option key={type} value={type}>
              {TRANSACTION_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Cuenta" htmlFor="filter-account">
        <select id="filter-account" name="account" defaultValue={accountValue} className="form-input">
          <option value="">Todas</option>
          <option value={NO_ACCOUNT_FILTER}>Sin cuenta</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name} ({account.currency})
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Desde" htmlFor="filter-from">
        <input id="filter-from" name="from" type="date" defaultValue={filters.from ? toDateKey(filters.from) : ''} className="form-input" />
      </FormField>
      <FormField label="Hasta" htmlFor="filter-to">
        <input id="filter-to" name="to" type="date" defaultValue={filters.to ? toDateKey(filters.to) : ''} className="form-input" />
      </FormField>
      <div className="col-span-2 flex gap-2 md:col-span-3 xl:col-span-6">
        <button type="submit" className="btn-primary px-3.5 py-2">
          <Search className="h-4 w-4" aria-hidden />
          Filtrar
        </button>
        {hasTransactionFilters(filters) && (
          <Link href="/movimientos" className="btn-secondary px-3.5 py-2">
            Limpiar filtros
          </Link>
        )}
      </div>
    </form>
  );
}
