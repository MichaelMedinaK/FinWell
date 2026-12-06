import { Check, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/cn';
import { setDebtPaidAction } from '@/server/actions/debt-actions';

interface DebtPaidButtonProps {
  debtId: string;
  isPaid: boolean;
  className?: string;
}

export function DebtPaidButton({ debtId, isPaid, className }: DebtPaidButtonProps) {
  const Icon = isPaid ? RotateCcw : Check;

  return (
    <form action={setDebtPaidAction.bind(null, debtId, !isPaid)} className={className}>
      <button type="submit" className="btn-secondary w-full whitespace-nowrap px-3 py-2">
        <Icon className="h-4 w-4" aria-hidden />
        {isPaid ? 'Volver a pendiente' : 'Marcar pagada'}
      </button>
    </form>
  );
}
