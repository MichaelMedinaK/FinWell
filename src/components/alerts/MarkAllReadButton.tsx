import { CheckCheck } from 'lucide-react';
import { markAllNotificationsReadAction } from '@/server/actions/notification-actions';

export function MarkAllReadButton({ unreadCount }: { unreadCount: number }) {
  if (unreadCount === 0) return null;

  return (
    <form action={markAllNotificationsReadAction}>
      <button type="submit" className="btn-secondary px-3.5 py-2">
        <CheckCheck className="h-4 w-4" aria-hidden />
        Marcar todas como leídas
      </button>
    </form>
  );
}
