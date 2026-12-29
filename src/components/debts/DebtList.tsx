'use client';

import { useState } from 'react';
import { toMonthKey } from '@/domain/dates';
import { sortDebts, type DebtSortKey } from '@/domain/debt';
import type { DebtView } from '@/domain/debt-schedule';
import type { MonthlyDebtPayment } from '@/domain/financial-health';
import { cn } from '@/lib/cn';
import { APP_LOCALE } from '@/lib/config';
import { DebtCardItem } from './DebtCardItem';

const SORT_FIELDS: readonly [DebtSortKey, string, string, string][] = [
  ['dueDate', 'Vence', 'fecha más temprana', 'fecha más tardía'],
  ['name', 'Concepto', 'A–Z', 'Z–A'],
  ['totalAmount', 'Monto total', 'menor primero', 'mayor primero'],
  ['status', 'Estado', 'más urgente primero', 'menos urgente primero'],
  ['remainingInstallments', 'Cuotas restantes', 'menos primero', 'más primero'],
  ['installmentAmount', 'Importe de la cuota', 'menor primero', 'mayor primero'],
];

const SORT_OPTIONS = SORT_FIELDS.flatMap(([key, label, ascending, descending]) =>
  (['ascending', 'descending'] as const).map((direction) => ({
    key,
    direction,
    value: `${key}-${direction}`,
    label: `${label}: ${direction === 'ascending' ? ascending : descending}`,
  })),
);

interface DebtListProps {
  debts: readonly DebtView[];
  monthPayments: readonly MonthlyDebtPayment<DebtView>[];
  monthName: string;
  customConcepts: readonly string[];
}

export function DebtList({ debts, monthPayments, monthName, customConcepts }: DebtListProps) {
  const [scope, setScope] = useState<'month' | 'all'>('month');
  const [sort, setSort] = useState(SORT_OPTIONS[0]);
  const isMonthScope = scope === 'month';
  // La clave depende del mes y no del estado, para que el detalle siga abierto al marcar un mes como pagado.
  const rows = isMonthScope
    ? monthPayments.map((payment, index) => {
        const key = `${payment.debt.id}-${toMonthKey(payment.month)}`;
        const repeated = monthPayments.slice(0, index).filter((other) => `${other.debt.id}-${toMonthKey(other.month)}` === key).length;
        return { key: `${key}-${repeated}`, debt: payment.debt, payment };
      })
    : sortDebts(debts, sort, APP_LOCALE).map((debt) => ({ key: debt.id, debt, payment: undefined }));
  const scopes = [
    ['month', `Del mes (${monthPayments.length})`],
    ['all', `Todas (${debts.length})`],
  ] as const;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Deudas a mostrar" className="inline-flex rounded-lg border border-slate-200 bg-surface p-0.5">
          {scopes.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={scope === value}
              onClick={() => setScope(value)}
              className={cn('rounded-md px-3 py-1 text-xs font-medium', scope === value ? 'bg-emerald-500 text-white' : 'text-slate-600 hover:bg-slate-100')}
            >
              {label}
            </button>
          ))}
        </div>
        {!isMonthScope && debts.length > 1 && (
          <label className="flex min-w-0 flex-1 items-center justify-end gap-2 text-xs text-slate-500">
            <span className="sr-only sm:not-sr-only">Ordenar por</span>
            <select
              className="min-w-0 max-w-full rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-sm text-slate-700"
              value={sort.value}
              onChange={(event) => {
                const next = SORT_OPTIONS.find((option) => option.value === event.target.value);
                if (next) setSort(next);
              }}
            >
              {SORT_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="card text-sm text-slate-500">No tienes pagos en {monthName}.</p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-surface">
          {rows.map(({ key, debt, payment }) => (
            <li key={key}>
              <DebtCardItem debt={debt} payment={payment} customConcepts={customConcepts} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
