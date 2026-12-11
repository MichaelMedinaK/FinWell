import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { formatCurrency } from '@/lib/format';

interface FlowSummaryCardProps {
  income: number;
  expense: number;
  // Parte de las salidas pagada con tarjeta (gastos hormiga): se pagará con el estado de cuenta.
  cardExpense: number;
}

export function FlowSummaryCard({ income, expense, cardExpense }: FlowSummaryCardProps) {
  return (
    <section data-tour="flow-summary" className="card" aria-labelledby="flow-summary-title">
      <h2 id="flow-summary-title" className="text-sm font-medium text-slate-500 md:text-base">
        Entradas y salidas del mes
      </h2>

      <dl className="mt-4 grid grid-cols-2 gap-3 md:gap-4">
        <div className="min-w-0">
          <dt className="flex items-center gap-2 text-xs font-medium text-slate-500 md:text-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <ArrowDownLeft className="h-4 w-4" aria-hidden />
            </span>
            Entradas
          </dt>
          <dd className="mt-2 truncate text-lg font-bold text-emerald-700 md:text-xl">{formatCurrency(income)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="flex items-center gap-2 text-xs font-medium text-slate-500 md:text-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </span>
            Salidas
          </dt>
          <dd className="mt-2 truncate text-lg font-bold text-rose-700 md:text-xl">{formatCurrency(expense)}</dd>
        </div>
      </dl>
      {cardExpense > 0 && (
        <p className="mt-3 text-xs text-slate-500">
          De las salidas, <span className="font-semibold text-slate-700">{formatCurrency(cardExpense)}</span> fueron gastos hormiga con tarjeta (a pagar el próximo mes).
        </p>
      )}
    </section>
  );
}
