import { Gauge } from 'lucide-react';
import { calculateDebtLoadPercent, classifyDebtLoad, HEALTHY_MAX_PERCENT, MODERATE_MAX_PERCENT, type DebtLoadLevel } from '@/domain/financial-health';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/cn';

const LEVEL_PRESENTATION: Record<DebtLoadLevel, { label: string; message: string; barClass: string; textClass: string }> = {
  healthy: {
    label: 'Saludable',
    message: 'Tus cuotas están en un nivel sano. ¡Sigue así!',
    barClass: 'bg-emerald-500',
    textClass: 'text-emerald-700',
  },
  moderate: {
    label: 'Moderada',
    message: 'Vas bien, pero evita sumar nuevas deudas por ahora.',
    barClass: 'bg-amber-500',
    textClass: 'text-amber-700',
  },
  high: {
    label: 'Alta',
    message: 'Tus cuotas pesan bastante: intenta no tomar nuevas deudas y prioriza pagar las más grandes.',
    barClass: 'bg-rose-500',
    textClass: 'text-rose-700',
  },
};

interface DebtLoadIndicatorProps {
  monthlyIncome: number;
  monthlyInstallments: number;
  nextMonthInstallments: number;
  className?: string;
}

export function DebtLoadIndicator({ monthlyIncome, monthlyInstallments, nextMonthInstallments, className }: DebtLoadIndicatorProps) {
  const debtLoadPercent = calculateDebtLoadPercent(monthlyInstallments, monthlyIncome) ?? 0;
  const presentation = LEVEL_PRESENTATION[classifyDebtLoad(debtLoadPercent)];
  const roundedPercent = Math.round(debtLoadPercent);

  return (
    <section className={cn('card space-y-3', className)} aria-label="Carga de deudas">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-slate-700">
            <Gauge className="h-5 w-5" aria-hidden />
            <h2 className="font-semibold">Carga de deudas</h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">Qué parte de tu ingreso mensual se va en pagar cuotas</p>
        </div>
        <div className="text-right">
          <p className={cn('text-2xl font-bold leading-none', presentation.textClass)}>{roundedPercent}%</p>
          <p className={cn('mt-1 text-xs font-semibold', presentation.textClass)}>{presentation.label}</p>
        </div>
      </div>

      <div>
        <div className="relative h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className={cn('h-full rounded-full transition-all', presentation.barClass)}
            style={{ width: `${Math.min(debtLoadPercent, 100)}%` }}
          />
          {[HEALTHY_MAX_PERCENT, MODERATE_MAX_PERCENT].map((threshold) => (
            <span key={threshold} className="absolute inset-y-0 w-0.5 bg-slate-400" style={{ left: `${threshold}%` }} aria-hidden />
          ))}
        </div>
        <p className="mt-1.5 text-xs text-slate-500">
          Saludable hasta {HEALTHY_MAX_PERCENT}% · Moderada hasta {MODERATE_MAX_PERCENT}% · Alta desde {MODERATE_MAX_PERCENT}%
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-slate-500">Pagas en cuotas este mes (aprox.)</dt>
          <dd className="font-semibold text-slate-800">{formatCurrency(monthlyInstallments)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Tu ingreso mensual</dt>
          <dd className="font-semibold text-slate-800">{formatCurrency(monthlyIncome)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs text-slate-500">Ya comprometido para el próximo mes (tarjetas y cuotas con vencimiento ese mes)</dt>
          <dd className="font-semibold text-slate-800">
            {formatCurrency(nextMonthInstallments)}
            <span className="ml-2 text-xs font-normal text-slate-500">{Math.round(calculateDebtLoadPercent(nextMonthInstallments, monthlyIncome) ?? 0)}% de tu ingreso</span>
          </dd>
        </div>
      </dl>

      <p className={cn('text-sm font-medium', presentation.textClass)}>
        De cada {formatCurrency(100)} que ganas, {formatCurrency(roundedPercent)} van a cuotas. {presentation.message}
      </p>
    </section>
  );
}
