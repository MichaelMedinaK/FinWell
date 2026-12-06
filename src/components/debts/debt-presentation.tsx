import { CreditCard, Landmark } from 'lucide-react';
import { estimateInstallmentAmount, getDebtTypeLabel, isRecurringDebt, usesInstallments, type DebtWithDueInfo } from '@/domain/debt';
import { formatCurrency } from '@/lib/format';
import { DUE_STATUS_STYLES } from './due-status-presentation';
import { DueStatusBadge } from './DueStatusBadge';
import { PaidBadge } from './PaidBadge';

export function describeInstallments(debt: DebtWithDueInfo): string {
  if (isRecurringDebt(debt.type)) return 'Cada mes';
  return usesInstallments(debt.type) ? String(debt.remainingInstallments) : '—';
}

export function describeInstallmentAmount(debt: DebtWithDueInfo): string {
  return usesInstallments(debt.type) || isRecurringDebt(debt.type) ? formatCurrency(estimateInstallmentAmount(debt)) : '—';
}

// Solo guardamos las cuotas restantes, no el total, por eso no se puede mostrar "1/3".
export function describeInstallmentsHint(debt: DebtWithDueInfo): string | null {
  if (!usesInstallments(debt.type)) return null;
  return `${debt.remainingInstallments} ${debt.remainingInstallments === 1 ? 'cuota restante' : 'cuotas restantes'}`;
}

export function accentFor(debt: DebtWithDueInfo): string {
  return debt.paidAt ? 'border-l-slate-300' : DUE_STATUS_STYLES[debt.status].accent;
}

export function DebtIdentity({ debt, showInstallmentsHint = false }: { debt: DebtWithDueInfo; showInstallmentsHint?: boolean }) {
  const TypeIcon = debt.type === 'CREDIT_CARD' ? CreditCard : Landmark;
  const hint = showInstallmentsHint ? describeInstallmentsHint(debt) : null;

  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
        <TypeIcon className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate font-semibold text-slate-900">{debt.name}</p>
        <p className="truncate text-xs text-slate-500">
          {getDebtTypeLabel(debt.type)}
          {hint && ` · ${hint}`}
        </p>
      </div>
    </div>
  );
}

export function DebtStatus({ debt }: { debt: DebtWithDueInfo }) {
  return debt.paidAt ? <PaidBadge /> : <DueStatusBadge daysUntilDue={debt.daysUntilDue} status={debt.status} />;
}
