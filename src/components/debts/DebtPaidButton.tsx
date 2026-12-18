'use client';

import { Check, RotateCcw } from 'lucide-react';
import { useOptimistic, useTransition } from 'react';
import { cn } from '@/lib/cn';
import { setDebtPaidAction } from '@/server/actions/debt-actions';

interface DebtPaidButtonProps {
  debtId: string;
  isPaid: boolean;
  iconOnly?: boolean;
}

export function DebtPaidButton({ debtId, isPaid, iconOnly = false }: DebtPaidButtonProps) {
  const [optimisticPaid, setOptimisticPaid] = useOptimistic(isPaid);
  const [isPending, startTransition] = useTransition();
  const Icon = optimisticPaid ? RotateCcw : Check;
  const label = optimisticPaid ? 'Volver a pendiente' : 'Marcar como pagada';

  // El cambio se muestra al instante; la página se vuelve a renderizar en segundo plano.
  function toggle() {
    const nextPaid = !optimisticPaid;
    startTransition(async () => {
      setOptimisticPaid(nextPaid);
      await setDebtPaidAction(debtId, nextPaid);
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isPending}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      className={cn(
        iconOnly
          ? 'grid h-10 w-9 shrink-0 place-items-center rounded-lg text-emerald-700 hover:bg-emerald-50 focus-visible:outline-emerald-500'
          : cn('w-full', optimisticPaid ? 'btn-secondary' : 'btn-primary'),
        isPending && 'opacity-60',
      )}
    >
      <Icon className="h-4 w-4" aria-hidden />
      {!iconOnly && label}
    </button>
  );
}
