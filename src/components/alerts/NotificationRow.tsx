'use client';

import Link from 'next/link';
import { Check, RotateCcw } from 'lucide-react';
import { useOptimistic, useTransition } from 'react';
import { cn } from '@/lib/cn';
import { setNotificationReadAction } from '@/server/actions/notification-actions';

interface NotificationRowProps {
  notificationKey: string;
  isRead: boolean;
  message: string;
  href: string;
  urgent?: boolean;
}

export function NotificationRow({ notificationKey, isRead, message, href, urgent = false }: NotificationRowProps) {
  const [optimisticRead, setOptimisticRead] = useOptimistic(isRead);
  const [isPending, startTransition] = useTransition();
  const Icon = optimisticRead ? RotateCcw : Check;
  const label = optimisticRead ? 'Marcar como no leída' : 'Marcar como leída';

  function toggle() {
    const nextRead = !optimisticRead;
    startTransition(async () => {
      setOptimisticRead(nextRead);
      await setNotificationReadAction(notificationKey, nextRead);
    });
  }

  return (
    <li className={cn('flex items-center gap-2 px-2.5 py-0.5 sm:px-3', optimisticRead && 'opacity-50')}>
      <span className="grid w-2 shrink-0 place-items-center">
        {!optimisticRead && (
          <span className={cn('h-2 w-2 rounded-full', urgent ? 'bg-red-500' : 'bg-amber-500')} role="img" aria-label="No leída" />
        )}
      </span>
      <Link href={href} title={message} className="min-w-0 flex-1 rounded py-1.5 text-sm font-medium leading-5 text-slate-900 hover:text-emerald-700 hover:underline focus-visible:outline-emerald-500">
        <span className="line-clamp-2 break-words">{message}</span>
      </Link>
      <button
        type="button"
        onClick={toggle}
        disabled={isPending}
        aria-label={`${label}: ${message}`}
        title={label}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-emerald-700 hover:bg-emerald-50 focus-visible:outline-emerald-500 disabled:opacity-60"
      >
        <Icon className="h-4 w-4" aria-hidden />
      </button>
    </li>
  );
}
