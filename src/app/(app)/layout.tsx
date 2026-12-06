import type { ReactNode } from 'react';
import { BottomNav } from '@/components/layout/BottomNav';
import { MobileHeader } from '@/components/layout/MobileHeader';
import { Sidebar } from '@/components/layout/Sidebar';
import { requireCompleteUser } from '@/server/auth/session';
import { listDebtAlerts } from '@/server/services/debt-service';
import { listPersonalAlerts } from '@/server/services/personal-record-service';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireCompleteUser();
  const [debtAlerts, personal] = await Promise.all([listDebtAlerts(user.id), listPersonalAlerts(user.id)]);
  const alertCount = debtAlerts.length + personal.debts.length + personal.notes.length;
  const displayName = user.name ?? user.email;

  return (
    <>
      <Sidebar alertCount={alertCount} userName={displayName} userEmail={user.email} />
      <div className="md:pl-64">
        <MobileHeader alertCount={alertCount} userName={displayName} userEmail={user.email} />
        <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 md:px-8 md:pb-10 md:pt-8">{children}</main>
      </div>
      <BottomNav alertCount={alertCount} />
    </>
  );
}
