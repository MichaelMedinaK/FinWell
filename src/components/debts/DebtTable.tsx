'use client';

import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { useState } from 'react';
import { sortDebts, type DebtSort, type DebtSortKey, type DebtWithDueInfo } from '@/domain/debt';
import { cn } from '@/lib/cn';
import { APP_LOCALE } from '@/lib/config';
import { formatCurrency, formatDate } from '@/lib/format';
import { deleteDebtAction } from '@/server/actions/debt-actions';
import { DeleteButton } from '@/components/ui/DeleteButton';
import { DebtCardItem } from './DebtCardItem';
import { DebtPaidButton } from './DebtPaidButton';
import { accentFor, DebtIdentity, DebtStatus, describeInstallmentAmount, describeInstallments } from './debt-presentation';
import { EditDebtButton } from './EditDebtButton';

const SORT_COLUMNS: readonly {
  key: DebtSortKey;
  label: string;
  orderLabels: readonly [string, string];
  alignRight?: boolean;
}[] = [
  { key: 'name', label: 'Deuda', orderLabels: ['A–Z', 'Z–A'] },
  { key: 'totalAmount', label: 'Monto total', orderLabels: ['menor primero', 'mayor primero'], alignRight: true },
  { key: 'remainingInstallments', label: 'Cuotas', orderLabels: ['menos primero', 'más primero'], alignRight: true },
  { key: 'installmentAmount', label: 'Cuota aprox.', orderLabels: ['menor primero', 'mayor primero'], alignRight: true },
  { key: 'dueDate', label: 'Vence', orderLabels: ['fecha más temprana', 'fecha más tardía'] },
  { key: 'status', label: 'Estado', orderLabels: ['más urgente primero', 'menos urgente primero'] },
];

const SORT_OPTIONS = SORT_COLUMNS.flatMap(({ key, label, orderLabels }) =>
  (['ascending', 'descending'] as const).map((direction, index) => ({
    key,
    direction,
    value: `${key}-${direction}`,
    label: `${label}: ${orderLabels[index]}`,
  })),
);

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

interface DebtDesktopTableProps extends DebtTableProps {
  sort: DebtSort;
  onSort: (key: DebtSortKey) => void;
}

function DebtDesktopTable({ debts, customConcepts, sort, onSort }: DebtDesktopTableProps) {
  return (
    <div className="card hidden overflow-hidden !p-0 md:block">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Deudas. Usa los encabezados para ordenar las pendientes; las pagadas quedan al final.</caption>
          <thead className="border-b border-slate-200 bg-slate-50 text-left">
            <tr>
              {SORT_COLUMNS.map(({ key, label, alignRight }) => {
                const direction = sort.key === key ? sort.direction : undefined;
                const SortIcon = direction === 'ascending' ? ArrowUp : direction === 'descending' ? ArrowDown : ChevronsUpDown;
                return (
                  <th key={key} scope="col" aria-sort={direction}>
                    <button
                      type="button"
                      onClick={() => onSort(key)}
                      className={cn(
                        'flex w-full items-center gap-1 whitespace-nowrap px-3 py-2.5 text-xs font-semibold uppercase tracking-wide transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-500',
                        alignRight && 'justify-end',
                        direction ? 'text-slate-900' : 'text-slate-600',
                      )}
                    >
                      {label}
                      <SortIcon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    </button>
                  </th>
                );
              })}
              <th scope="col">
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

export function DebtTable({ debts, customConcepts }: DebtTableProps) {
  const [sort, setSort] = useState<DebtSort>({ key: 'dueDate', direction: 'ascending' });
  const sortedDebts = sortDebts(debts, sort, APP_LOCALE);

  function changeSort(key: DebtSortKey) {
    setSort((current) => ({
      key,
      direction: current.key === key && current.direction === 'ascending' ? 'descending' : 'ascending',
    }));
  }

  return (
    <>
      <label className="block space-y-1 text-sm font-medium text-slate-700 md:hidden">
        <span>Ordenar por</span>
        <select
          className="form-input"
          value={`${sort.key}-${sort.direction}`}
          onChange={(event) => {
            const option = SORT_OPTIONS[event.currentTarget.selectedIndex];
            if (option) setSort(option);
          }}
        >
          {SORT_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <DebtCardList debts={sortedDebts} customConcepts={customConcepts} />
      <DebtDesktopTable debts={sortedDebts} customConcepts={customConcepts} sort={sort} onSort={changeSort} />
    </>
  );
}
