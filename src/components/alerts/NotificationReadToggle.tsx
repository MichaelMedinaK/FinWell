import { Mail, MailOpen } from 'lucide-react';
import { setNotificationReadAction } from '@/server/actions/notification-actions';

export function UnreadDot({ isRead }: { isRead: boolean }) {
  if (isRead) return null;
  return <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-red-500" role="img" aria-label="No leída" />;
}

export function NotificationReadToggle({ notificationKey, isRead }: { notificationKey: string; isRead: boolean }) {
  const Icon = isRead ? Mail : MailOpen;

  return (
    <form action={setNotificationReadAction.bind(null, notificationKey, !isRead)}>
      <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {isRead ? 'Marcar como no leída' : 'Marcar como leída'}
      </button>
    </form>
  );
}
