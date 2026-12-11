'use client';

import { useOptimistic, useTransition } from 'react';
import { setSharesSummaryAction } from '@/server/actions/friend-actions';

interface ShareSummaryToggleProps {
  friendshipId: string;
  friendName: string;
  shares: boolean;
}

export function ShareSummaryToggle({ friendshipId, friendName, shares }: ShareSummaryToggleProps) {
  const [optimisticShares, setOptimisticShares] = useOptimistic(shares);
  const [isPending, startTransition] = useTransition();

  function toggle(next: boolean) {
    startTransition(async () => {
      setOptimisticShares(next);
      await setSharesSummaryAction(friendshipId, next);
    });
  }

  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700">
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 accent-emerald-600"
        checked={optimisticShares}
        disabled={isPending}
        onChange={(event) => toggle(event.target.checked)}
      />
      <span>
        <span className="font-medium text-slate-900">Compartir mi resumen con {friendName}</span>
        <span className="block text-xs text-slate-500">
          Solo verá cuánto dinero tienes y cuánto debes en total, sin movimientos ni detalle. Puedes dejar de compartir cuando quieras.
        </span>
      </span>
    </label>
  );
}
