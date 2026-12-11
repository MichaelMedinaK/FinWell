'use client';

import { Check, RotateCcw } from 'lucide-react';
import { useOptimistic, useTransition } from 'react';
import { cn } from '@/lib/cn';
import { setDebtPaidAction } from '@/server/actions/debt-actions';

interface DebtPaidButtonProps {
  debtId: string;
  isPaid: boolean;
  className?: string;
}

export function DebtPaidButton({ debtId, isPaid, className }: DebtPaidButtonProps) {
  const [optimisticPaid, setOptimisticPaid] = useOptimistic(isPaid);
  const [isPending, startTransition] = useTransition();
  const Icon = optimisticPaid ? RotateCcw : Check;

  // El cambio se muestra al instante; la página se vuelve a renderizar en segundo plano.
  function toggle() {
    const nextPaid = !optimisticPaid;
    startTransition(async () => {
      setOptimisticPaid(nextPaid);
      await setDebtPaidAction(debtId, nextPaid);
    });
  }

  return (
    <div className={className}>
      <button type="button" onClick={toggle} disabled={isPending} className={cn('btn-secondary w-full whitespace-nowrap px-3 py-2', isPending && 'opacity-60')}>
        <Icon className="h-4 w-4" aria-hidden />
        {optimisticPaid ? 'Volver a pendiente' : 'Marcar pagada'}
      </button>
    </div>
  );
}
