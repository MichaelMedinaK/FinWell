'use client';

import { useState } from 'react';
import { toMonthKey } from '@/domain/dates';
import type { DebtView } from '@/domain/debt-schedule';
import { sortMonthlyPayments, type MonthlyDebtPayment, type PaymentSortKey } from '@/domain/financial-health';
import { APP_LOCALE } from '@/lib/config';
import { DebtCardItem } from './DebtCardItem';

const SORT_OPTIONS: readonly [PaymentSortKey, string][] = [
  ['dueDate', 'Fecha de pago'],
  ['name', 'Orden alfabético'],
  ['amount', 'Monto (mayor primero)'],
];

interface DebtListProps {
  monthPayments: readonly MonthlyDebtPayment<DebtView>[];
  /** Deudas con saldo pero sin ningún mes asignado: no tienen un pago que listar. */
  unassignedDebts: readonly DebtView[];
  monthName: string;
  customConcepts: readonly string[];
}

export function DebtList({ monthPayments, unassignedDebts, monthName, customConcepts }: DebtListProps) {
  const [sortKey, setSortKey] = useState<PaymentSortKey>('dueDate');
  const sortedPayments = sortMonthlyPayments(monthPayments, sortKey, APP_LOCALE);
  // La clave depende del mes y no del estado, para que el detalle siga abierto al marcar un mes como pagado.
  const rows = [
    ...sortedPayments.map((payment, index) => {
      const key = `${payment.debt.id}-${toMonthKey(payment.month)}`;
      const repeated = sortedPayments.slice(0, index).filter((other) => `${other.debt.id}-${toMonthKey(other.month)}` === key).length;
      return { key: `${key}-${repeated}`, debt: payment.debt, payment };
    }),
    ...unassignedDebts.map((debt) => ({ key: debt.id, debt, payment: undefined })),
  ];

  return (
    <div className="space-y-2">
      {monthPayments.length > 1 && (
        <label className="flex items-center justify-end gap-2 text-xs text-slate-500">
          Ordenar por
          <select
            className="rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-sm text-slate-700"
            value={sortKey}
            onChange={(event) => setSortKey(event.target.value as PaymentSortKey)}
          >
            {SORT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      )}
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
