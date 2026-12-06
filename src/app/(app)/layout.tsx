import type { ReactNode } from 'react';
import { BottomNav } from '@/components/layout/BottomNav';
import { MobileHeader } from '@/components/layout/MobileHeader';
import { Sidebar } from '@/components/layout/Sidebar';
import { isAdminRole } from '@/domain/user-role';
import { requireCompleteUser } from '@/server/auth/session';
import { listDebtAlerts } from '@/server/services/debt-service';
import { listPersonalAlerts } from '@/server/services/personal-record-service';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireCompleteUser();
  const [debtAlerts, personal] = await Promise.all([listDebtAlerts(user.id), listPersonalAlerts(user.id)]);
  const alertCount = debtAlerts.length + personal.debts.length + personal.notes.length;
  const displayName = user.name ?? user.email;
  const isAdmin = isAdminRole(user.role);

  return (
    <>
      <Sidebar alertCount={alertCount} userName={displayName} userEmail={user.email} isAdmin={isAdmin} />
      <div className="md:pl-64">
        <MobileHeader userName={displayName} userEmail={user.email} isAdmin={isAdmin} />
        <main className="mx-auto max-w-7xl px-2.5 pb-28 pt-3 md:px-5 md:pb-8 md:pt-6">{children}</main>
      </div>
      <BottomNav alertCount={alertCount} />
    </>
  );
}
