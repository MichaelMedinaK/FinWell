import { estimateInstallmentAmount, isRecurringDebt, usesInstallments, type DebtWithDueInfo } from '@/domain/debt';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/format';
import { describeDaysUntilDue, DUE_STATUS_STYLES } from './due-status-presentation';
import { DueStatusBadge } from './DueStatusBadge';
import { PaidBadge } from './PaidBadge';

export function describeInstallments(debt: DebtWithDueInfo): string {
  if (isRecurringDebt(debt.type)) return 'Cada mes';
  return usesInstallments(debt.type) ? String(debt.remainingInstallments) : '—';
}

export function describeInstallmentAmount(debt: DebtWithDueInfo): string {
  return usesInstallments(debt.type) || isRecurringDebt(debt.type) ? formatCurrency(estimateInstallmentAmount(debt)) : '—';
}

export function DebtStatus({ debt, compact = false }: { debt: DebtWithDueInfo; compact?: boolean }) {
  if (compact) {
    const label = debt.paidAt ? 'Pagada' : describeDaysUntilDue(debt.daysUntilDue, true);
    return (
      <span
        className={cn(
          'max-w-full truncate rounded-full px-1.5 text-[11px] font-medium leading-4 ring-1 ring-inset',
          debt.paidAt ? 'bg-slate-100 text-slate-600 ring-slate-200' : DUE_STATUS_STYLES[debt.status].badge,
        )}
        title={label}
      >
        {label}
      </span>
    );
  }

  return debt.paidAt ? <PaidBadge /> : <DueStatusBadge daysUntilDue={debt.daysUntilDue} status={debt.status} />;
}
