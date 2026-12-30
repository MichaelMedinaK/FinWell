'use client';

import { Check, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { parseMonthKey, startOfMonthOffset, toMonthKey } from '@/domain/dates';
import { roundMoney, splitEvenly } from '@/domain/debt-schedule';
import { MoneyInput } from '@/components/ui/MoneyInput';
import { cn } from '@/lib/cn';
import { CURRENCY_DECIMALS, formatCurrency, formatMonthYear } from '@/lib/format';

export interface PlanRow {
  month: string;
  amount: string;
}

export interface PaidPlanMonth {
  month: string;
  amount: number;
}

const MAX_SPLIT_MONTHS = 120;

export function toPlanAmount(text: string): number {
  const amount = Number(text);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

function monthLabel(key: string): string {
  const month = parseMonthKey(key);
  return month ? formatMonthYear(month) : key;
}

interface PaymentPlanEditorProps {
  total: number;
  firstMonth: Date | null;
  rows: readonly PlanRow[];
  paidMonths: readonly PaidPlanMonth[];
  error?: string;
  onChange: (rows: PlanRow[]) => void;
}

export function PaymentPlanEditor({ total, firstMonth, rows, paidMonths, error, onChange }: PaymentPlanEditorProps) {
  const [installmentCount, setInstallmentCount] = useState('');
  const assigned = roundMoney(rows.reduce((sum, row) => sum + toPlanAmount(row.amount), 0));
  const remaining = roundMoney(total - assigned);
  const paidKeys = new Set(paidMonths.map((paid) => paid.month));

  function nextFreeMonth(from: Date): Date {
    let month = from;
    while (paidKeys.has(toMonthKey(month))) month = startOfMonthOffset(month, 1);
    return month;
  }

  const lastRow = rows.at(-1);
  const lastMonth = lastRow ? parseMonthKey(lastRow.month) : null;
  const proposedMonth = lastMonth ? nextFreeMonth(startOfMonthOffset(lastMonth, 1)) : firstMonth ? nextFreeMonth(firstMonth) : null;
  const count = Number(installmentCount);
  const canSplit = firstMonth !== null && total > 0 && Number.isInteger(count) && count >= 1 && count <= MAX_SPLIT_MONTHS;

  function setAmount(index: number, value: string) {
    onChange(rows.map((row, position) => (position === index ? { ...row, amount: value } : row)));
  }

  function addMonth() {
    if (!proposedMonth) return;
    // Se propone repetir el monto anterior, sin pasarse de lo que falta.
    const suggested = lastRow ? Math.min(toPlanAmount(lastRow.amount), Math.max(remaining, 0)) : 0;
    onChange([...rows, { month: toMonthKey(proposedMonth), amount: suggested > 0 ? String(suggested) : '' }]);
  }

  function assignRemaining() {
    if (lastRow) {
      const amount = String(roundMoney(toPlanAmount(lastRow.amount) + remaining));
      onChange([...rows.slice(0, -1), { ...lastRow, amount }]);
    } else if (proposedMonth) {
      onChange([{ month: toMonthKey(proposedMonth), amount: String(remaining) }]);
    }
  }

  function splitInInstallments() {
    if (!firstMonth || !canSplit) return;
    let month = nextFreeMonth(firstMonth);
    const split = splitEvenly(total, count, CURRENCY_DECIMALS).map((amount) => {
      const row = { month: toMonthKey(month), amount: String(amount) };
      month = nextFreeMonth(startOfMonthOffset(month, 1));
      return row;
    });
    onChange(split);
  }

  const status = total <= 0
    ? { text: 'Ingresa el total que debes para repartirlo.', tone: 'bg-slate-100 text-slate-600' }
    : remaining > 0
      ? { text: `Falta asignar ${formatCurrency(remaining)}`, tone: 'bg-amber-50 text-amber-800' }
      : remaining < 0
        ? { text: `Te pasaste por ${formatCurrency(-remaining)}`, tone: 'bg-red-100 text-red-700' }
        : { text: 'Todo el saldo está asignado', tone: 'bg-emerald-50 text-emerald-700' };

  return (
    <fieldset className="space-y-2">
      <legend className="form-label">Plan de pagos</legend>

      <p className={cn('sticky top-2 z-10 rounded-xl px-3 py-2 text-sm font-semibold tabular-nums', status.tone)} role="status">
        {status.text}
      </p>

      <div className="flex items-center gap-2">
        <label htmlFor="installmentCount" className="shrink-0 text-sm text-slate-600">Dividir en</label>
        <input
          id="installmentCount"
          type="number"
          inputMode="numeric"
          min="1"
          max={MAX_SPLIT_MONTHS}
          className="form-input no-spinner w-20 tabular-nums"
          placeholder="N"
          value={installmentCount}
          onChange={(event) => setInstallmentCount(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              splitInInstallments();
            }
          }}
        />
        <button type="button" className="btn-secondary min-w-0 flex-1 px-2" disabled={!canSplit} onClick={splitInInstallments}>
          cuotas iguales
        </button>
      </div>

      {(paidMonths.length > 0 || rows.length > 0) && (
        <ul className="divide-y divide-slate-900/5 rounded-xl border border-slate-900/5 bg-slate-900/[0.03]">
          {paidMonths.map((paid) => (
            <li key={paid.month} className="flex items-center justify-between gap-2 px-3 py-2 text-sm text-slate-500">
              <span>{monthLabel(paid.month)}</span>
              <span className="flex items-center gap-1 tabular-nums">
                <Check className="h-4 w-4 text-emerald-700" aria-hidden />
                {formatCurrency(paid.amount)} pagado
              </span>
            </li>
          ))}
          {rows.map((row, index) => (
            <li key={row.month} className="flex items-center gap-2 py-1 pl-3 pr-1">
              <label htmlFor={`plan-${row.month}`} className="min-w-0 flex-1 text-sm text-slate-700">{monthLabel(row.month)}</label>
              <MoneyInput
                id={`plan-${row.month}`}
                wrapperClassName="w-32"
                className="border-transparent bg-slate-900/5 text-right shadow-none"
                placeholder="0"
                value={row.amount}
                onChange={(event) => setAmount(index, event.target.value)}
              />
              <button
                type="button"
                aria-label={`Quitar ${monthLabel(row.month)}`}
                className="grid h-10 w-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                onClick={() => onChange(rows.filter((_, position) => position !== index))}
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary flex-1" disabled={!proposedMonth} onClick={addMonth}>
          <Plus className="h-4 w-4" aria-hidden />
          Agregar {proposedMonth ? formatMonthYear(proposedMonth) : 'mes'}
        </button>
        {remaining > 0 && (
          <button type="button" className="btn-secondary flex-1" disabled={!proposedMonth} onClick={assignRemaining}>
            Poner lo que falta
          </button>
        )}
      </div>

      {!firstMonth && <p className="text-xs text-slate-500">Elige la fecha del primer pago para agregar meses.</p>}
      {remaining > 0 && total > 0 && (
        <p className="text-xs text-slate-500">Puedes guardar así: quedarán {formatCurrency(remaining)} sin planificar.</p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </fieldset>
  );
}
