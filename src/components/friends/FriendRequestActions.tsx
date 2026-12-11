'use client';

import { Check, Loader2, X } from 'lucide-react';
import { useTransition } from 'react';
import { acceptFriendRequestAction, removeFriendshipAction } from '@/server/actions/friend-actions';

interface FriendRequestActionsProps {
  friendshipId: string;
  /** Recibida: se puede aceptar o rechazar. Enviada: solo cancelar. */
  direction: 'incoming' | 'outgoing';
}

export function FriendRequestActions({ friendshipId, direction }: FriendRequestActionsProps) {
  const [isPending, startTransition] = useTransition();
  const run = (action: (id: string) => Promise<void>) => startTransition(() => action(friendshipId));

  return (
    <div className="flex items-center gap-2">
      {isPending && <Loader2 className="h-4 w-4 animate-spin text-slate-400" aria-hidden />}
      {direction === 'incoming' && (
        <button type="button" className="btn-primary px-3 py-1.5" disabled={isPending} onClick={() => run(acceptFriendRequestAction)}>
          <Check className="h-4 w-4" aria-hidden />
          Aceptar
        </button>
      )}
      <button type="button" className="btn-secondary px-3 py-1.5" disabled={isPending} onClick={() => run(removeFriendshipAction)}>
        <X className="h-4 w-4" aria-hidden />
        {direction === 'incoming' ? 'Rechazar' : 'Cancelar'}
      </button>
    </div>
  );
}
