import type { Metadata } from 'next';
import type { TransactionType } from '@/domain/transaction';
import { isUserRole, USER_ROLE_LABELS } from '@/domain/user-role';
import { NewSubtypeForm } from '@/components/admin/NewSubtypeForm';
import { SubtypeRow } from '@/components/admin/SubtypeRow';
import { UserRoleSelect } from '@/components/admin/UserRoleSelect';
import { PageHeader } from '@/components/ui/PageHeader';
import { requireAdmin } from '@/server/auth/session';
import { listTransactionSubtypes } from '@/server/services/transaction-subtype-service';
import { listUsersForAdmin } from '@/server/services/user-service';

export const metadata: Metadata = { title: 'Administración' };

const SECTION_ORDER: readonly TransactionType[] = ['INCOME', 'EXPENSE'];

const SECTION_TITLES: Record<TransactionType, { title: string; description: string }> = {
  INCOME: { title: 'Tipos de ingreso', description: 'Opciones de "¿Qué tipo de ingreso es?" al registrar una entrada.' },
  EXPENSE: { title: 'Tipos de gasto', description: 'Opciones de "¿Qué tipo de gasto es?" al registrar una salida.' },
};

export default async function AdminPage() {
  const admin = await requireAdmin();
  const [subtypes, users] = await Promise.all([listTransactionSubtypes(true), listUsersForAdmin()]);

  return (
    <div className="space-y-6">
      <PageHeader title="Administración" description="Configura las opciones de la aplicación y los permisos de los usuarios." />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {SECTION_ORDER.map((type) => (
          <section key={type} className="card">
            <h2 className="font-semibold text-slate-900">{SECTION_TITLES[type].title}</h2>
            <p className="mt-1 text-sm text-slate-500">{SECTION_TITLES[type].description}</p>
            <ul className="mt-2 divide-y divide-slate-100">
              {subtypes
                .filter((subtype) => subtype.type === type)
                .map((subtype) => (
                  <SubtypeRow key={subtype.id} id={subtype.id} type={type} label={subtype.label} requiresDescription={subtype.requiresDescription} active={subtype.active} isSystem={subtype.isSystem} />
                ))}
            </ul>
            <div className="border-t border-slate-100">
              <NewSubtypeForm type={type} />
            </div>
          </section>
        ))}
      </div>

      <section className="card">
        <h2 className="font-semibold text-slate-900">Usuarios</h2>
        <p className="mt-1 text-sm text-slate-500">Los administradores acceden a este panel.</p>
        <ul className="mt-2 divide-y divide-slate-100">
          {users.map((user) => (
            <li key={user.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{user.name ?? user.email}</p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
              </div>
              <div className="w-44">
                {isUserRole(user.role) ? (
                  <UserRoleSelect userId={user.id} role={user.role} disabled={user.id === admin.id} />
                ) : (
                  <p className="text-sm text-slate-500">{USER_ROLE_LABELS.USER}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
