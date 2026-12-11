import Link from 'next/link';
import type { ProjectionMonth } from '@/domain/financial-health';
import { cn } from '@/lib/cn';
import { formatMonthName } from '@/lib/format';

interface DebtMonthFilterProps {
  months: readonly ProjectionMonth[];
  selectedKey: string;
}

export function DebtMonthFilter({ months, selectedKey }: DebtMonthFilterProps) {
  return (
    <nav aria-label="Mes de las deudas" className="flex gap-2 overflow-x-auto pb-1">
      {months.map((month) => {
        const isSelected = month.key === selectedKey;
        return (
          <Link
            key={month.key}
            href={month.offset === 0 ? '/deudas' : `/deudas?mes=${month.key}`}
            scroll={false}
            aria-current={isSelected ? 'page' : undefined}
            className={cn(
              'shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium capitalize transition',
              isSelected ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 bg-surface text-slate-700 hover:bg-slate-50',
            )}
          >
            {formatMonthName(month.start)}
          </Link>
        );
      })}
    </nav>
  );
}
