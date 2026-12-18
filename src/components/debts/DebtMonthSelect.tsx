'use client';

import { CalendarDays, ChevronDown, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import type { ProjectionMonth } from '@/domain/financial-health';
import { formatMonthYear } from '@/lib/format';

interface DebtMonthSelectProps {
  months: readonly ProjectionMonth[];
  selectedKey: string;
}

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase('es') + text.slice(1);
}

export function DebtMonthSelect({ months, selectedKey }: DebtMonthSelectProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const selectMonth = (key: string) => {
    const month = months.find((option) => option.key === key);
    startTransition(() => router.push(!month || month.offset === 0 ? '/deudas' : `/deudas?mes=${key}`, { scroll: false }));
  };

  return (
    <div className="relative w-full sm:w-64">
      <label htmlFor="debt-month" className="sr-only">Mes de las deudas</label>
      <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" aria-hidden />
      <select
        id="debt-month"
        value={selectedKey}
        onChange={(event) => selectMonth(event.target.value)}
        disabled={isPending}
        className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-surface py-2 pl-9 pr-9 text-sm font-medium text-slate-900 shadow-sm transition hover:border-emerald-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 disabled:opacity-70"
      >
        {months.map((month) => (
          <option key={month.key} value={month.key}>
            {capitalize(formatMonthYear(month.start))}
            {month.offset === 0 ? ' (este mes)' : ''}
          </option>
        ))}
      </select>
      {isPending ? (
        <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-500" aria-hidden />
      ) : (
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
      )}
    </div>
  );
}
