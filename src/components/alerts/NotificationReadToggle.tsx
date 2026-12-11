'use client';

import { Mail, MailOpen } from 'lucide-react';
import { useOptimistic, useTransition } from 'react';
import { setNotificationReadAction } from '@/server/actions/notification-actions';

export function UnreadDot({ isRead }: { isRead: boolean }) {
  if (isRead) return null;
  return <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-red-500" role="img" aria-label="No leída" />;
}

export function NotificationReadToggle({ notificationKey, isRead }: { notificationKey: string; isRead: boolean }) {
  const [optimisticRead, setOptimisticRead] = useOptimistic(isRead);
  const [isPending, startTransition] = useTransition();
  const Icon = optimisticRead ? Mail : MailOpen;

  function toggle() {
    const nextRead = !optimisticRead;
    startTransition(async () => {
      setOptimisticRead(nextRead);
      await setNotificationReadAction(notificationKey, nextRead);
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isPending}
      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-60"
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {optimisticRead ? 'Marcar como no leída' : 'Marcar como leída'}
    </button>
  );
}
