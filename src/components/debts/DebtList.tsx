'use client';

import { useState } from 'react';
import { sortDebts, type DebtSortKey, type DebtWithDueInfo } from '@/domain/debt';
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

export function DebtList({ debts, customConcepts }: { debts: readonly DebtWithDueInfo[]; customConcepts: readonly string[] }) {
  const [sort, setSort] = useState(SORT_OPTIONS[0]);
  const sortedDebts = sortDebts(debts, sort, APP_LOCALE);

  return (
    <div className="space-y-2">
      {debts.length > 1 && (
        <label className="flex items-center justify-end gap-2 text-xs text-slate-500">
          Ordenar por
          <select
            className="min-w-0 max-w-[72%] rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-sm text-slate-700"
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
      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-surface">
        {sortedDebts.map((debt) => (
          <li key={debt.id}>
            <DebtCardItem debt={debt} customConcepts={customConcepts} />
          </li>
        ))}
      </ul>
    </div>
  );
}
