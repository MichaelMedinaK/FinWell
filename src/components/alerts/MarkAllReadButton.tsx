'use client';

import { CheckCheck } from 'lucide-react';
import { useTransition } from 'react';
import { markAllNotificationsReadAction } from '@/server/actions/notification-actions';

export function MarkAllReadButton({ unreadCount }: { unreadCount: number }) {
  const [isPending, startTransition] = useTransition();
  return (
    <button
      type="button"
      onClick={() => startTransition(markAllNotificationsReadAction)}
      disabled={isPending || unreadCount === 0}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 focus-visible:outline-emerald-500 disabled:text-slate-500 disabled:hover:bg-transparent sm:text-sm"
    >
      <CheckCheck className="h-4 w-4" aria-hidden />
      {isPending ? 'Marcando…' : 'Marcar todas como leídas'}
    </button>
  );
}
