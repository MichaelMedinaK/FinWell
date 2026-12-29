import { isRecurringDebt, usesInstallments } from '@/domain/debt';
import type { DebtView } from '@/domain/debt-schedule';
import { cn } from '@/lib/cn';
import { formatCurrency, formatMonthYear } from '@/lib/format';
import { describeDaysUntilDue, DUE_STATUS_STYLES } from './due-status-presentation';
import { DueStatusBadge } from './DueStatusBadge';
import { PaidBadge } from './PaidBadge';

export function describeInstallments(debt: DebtView): string {
  if (isRecurringDebt(debt.type)) return debt.endMonth ? `Cada mes hasta ${formatMonthYear(debt.endMonth)}` : 'Cada mes, sin fin';
  return usesInstallments(debt.type) ? String(debt.remainingInstallments) : '—';
}

export function describeInstallmentAmount(debt: DebtView): string {
  if (!usesInstallments(debt.type) && !isRecurringDebt(debt.type)) return '—';
  return debt.nextAmount === null ? '—' : formatCurrency(debt.nextAmount);
}

// Sin meses pendientes no hay vencimiento que mostrar.
function describeWithoutSchedule(debt: DebtView): string | null {
  if (debt.paidAt || debt.nextAmount !== null) return null;
  if (isRecurringDebt(debt.type)) return 'Terminado';
  return debt.unplanned > 0 ? 'Sin planificar' : null;
}

export function DebtStatus({ debt, compact = false }: { debt: DebtView; compact?: boolean }) {
  const withoutSchedule = describeWithoutSchedule(debt);
  if (compact || withoutSchedule) {
    const label = debt.paidAt ? 'Pagada' : withoutSchedule ?? describeDaysUntilDue(debt.daysUntilDue, true);
    return (
      <span
        className={cn(
          'max-w-full truncate rounded-full px-1.5 text-[11px] font-medium leading-4 ring-1 ring-inset',
          debt.paidAt || withoutSchedule ? 'bg-slate-100 text-slate-600 ring-slate-200' : DUE_STATUS_STYLES[debt.status].badge,
        )}
        title={label}
      >
        {label}
      </span>
    );
  }

  return debt.paidAt ? <PaidBadge /> : <DueStatusBadge daysUntilDue={debt.daysUntilDue} status={debt.status} />;
}
