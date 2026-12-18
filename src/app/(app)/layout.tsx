import type { ReactNode } from 'react';
import { BottomNav } from '@/components/layout/BottomNav';
import { MobileHeader } from '@/components/layout/MobileHeader';
import { Sidebar } from '@/components/layout/Sidebar';
import { isAdminRole } from '@/domain/user-role';
import { getSessionUserId, requireCompleteUser } from '@/server/auth/session';
import { getNotifications } from '@/server/services/notification-service';

export default async function AppLayout({ children }: { children: ReactNode }) {
  // El id sale del JWT (sin consultar la base), así avisos y usuario se cargan en paralelo.
  const sessionUserId = await getSessionUserId();
  const [user, notifications] = await Promise.all([
    requireCompleteUser(),
    sessionUserId ? getNotifications(sessionUserId) : null,
  ]);
  const alertCount = notifications?.unreadCount ?? 0;
  const displayName = user.name ?? user.email;
  const isAdmin = isAdminRole(user.role);

  return (
    <>
      <Sidebar userName={displayName} userEmail={user.email} isAdmin={isAdmin} />
      <div className="md:pl-64">
        <MobileHeader userName={displayName} userEmail={user.email} isAdmin={isAdmin} />
        <main className="mx-auto max-w-7xl px-2.5 pb-[calc(4.5rem+env(safe-area-inset-bottom))] pt-3 md:px-5 md:pb-8 md:pt-6">{children}</main>
      </div>
      <BottomNav alertCount={alertCount} />
    </>
  );
}
