import { Wallet } from 'lucide-react';
import { computeFundsCoverage } from '@/domain/debt';
import { formatCurrency } from '@/lib/format';

interface BalanceCardProps {
  balance: number;
  outstandingDebt: number;
  monthNet: number;
}

export function BalanceCard({ balance, outstandingDebt, monthNet }: BalanceCardProps) {
  const isMonthPositive = monthNet >= 0;
  const { shortfall, surplus } = computeFundsCoverage(balance, outstandingDebt);
  const isShort = shortfall > 0;

  return (
    <section data-tour="balance" className="rounded-2xl bg-gradient-to-br from-emerald-600 to-sky-600 p-5 text-white shadow-lg shadow-emerald-900/10 md:p-6">
      <div className="flex items-center gap-2 text-white/80">
        <Wallet className="h-5 w-5" aria-hidden />
        <h2 className="text-sm font-medium">        Dinero a favor</h2>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">{formatCurrency(balance)}</p>

              <dl className="mt-4 space-y-1.5 border-t border-white/20 pt-3 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-white/80">Falta por pagar</dt>
                  <dd className="font-semibold">{formatCurrency(outstandingDebt)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-white/80">{isShort ? 'Te falta conseguir' : 'Te sobra tras pagar todo'}</dt>
                  <dd className="font-bold">{formatCurrency(isShort ? shortfall : surplus)}</dd>
                </div>
              </dl>
      <p className="mt-4 inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
        Neto del mes: {isMonthPositive ? '+' : ''}
        {formatCurrency(monthNet)}
      </p>
    </section>
  );
}
