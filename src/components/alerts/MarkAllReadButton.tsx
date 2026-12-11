'use client';

import { CheckCheck } from 'lucide-react';
import { useTransition } from 'react';
import { markAllNotificationsReadAction } from '@/server/actions/notification-actions';

export function MarkAllReadButton({ unreadCount }: { unreadCount: number }) {
  const [isPending, startTransition] = useTransition();
  if (unreadCount === 0) return null;

  return (
    <button
      type="button"
      onClick={() => startTransition(markAllNotificationsReadAction)}
      disabled={isPending}
      className="btn-secondary px-3.5 py-2 disabled:opacity-60"
    >
      <CheckCheck className="h-4 w-4" aria-hidden />
      {isPending ? 'Marcando…' : 'Marcar todas como leídas'}
    </button>
  );
}
