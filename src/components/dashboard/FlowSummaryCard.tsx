'use client';

import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/format';

interface PeriodTotals {
  income: number;
  expense: number;
}

interface FlowSummaryCardProps {
  today: PeriodTotals;
  month: PeriodTotals;
}

const PERIODS = [
  { key: 'today', label: 'Hoy' },
  { key: 'month', label: 'Mes' },
] as const;

type Period = (typeof PERIODS)[number]['key'];

export function FlowSummaryCard({ today, month }: FlowSummaryCardProps) {
  const [period, setPeriod] = useState<Period>('today');
  const totals = period === 'today' ? today : month;

  return (
    <section data-tour="flow-summary" className="card" aria-labelledby="flow-summary-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="flow-summary-title" className="text-sm font-medium text-slate-500 md:text-base">
          Entradas y salidas
        </h2>
        <div role="group" aria-label="Período" className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          {PERIODS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={period === key}
              onClick={() => setPeriod(key)}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-medium transition',
                period === key ? 'bg-surface text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 md:gap-4">
        <div className="min-w-0">
          <dt className="flex items-center gap-2 text-xs font-medium text-slate-500 md:text-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <ArrowDownLeft className="h-4 w-4" aria-hidden />
            </span>
            Entradas
          </dt>
          <dd className="mt-2 truncate text-lg font-bold text-emerald-700 md:text-xl">{formatCurrency(totals.income)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="flex items-center gap-2 text-xs font-medium text-slate-500 md:text-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </span>
            Salidas
          </dt>
          <dd className="mt-2 truncate text-lg font-bold text-rose-700 md:text-xl">{formatCurrency(totals.expense)}</dd>
        </div>
      </dl>
    </section>
  );
}
