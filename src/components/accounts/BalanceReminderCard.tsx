import { PiggyBank, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { BALANCE_REMINDER_DAYS, type BalanceReminder } from '@/domain/account';
import { balanceReminderNotificationKey } from '@/domain/notification';
import { cn } from '@/lib/cn';
import { formatDaysAgo } from '@/lib/format';
import { NotificationReadToggle, UnreadDot } from '@/components/alerts/NotificationReadToggle';

interface BalanceReminderCardProps {
  reminder: BalanceReminder;
  isRead: boolean;
}

export function BalanceReminderCard({ reminder, isRead }: BalanceReminderCardProps) {
  const isFirstSetup = reminder.kind === 'NO_ACCOUNTS';
  const Icon = isFirstSetup ? PiggyBank : RefreshCw;

  return (
    <section
      className={cn('flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800', isRead && 'opacity-70')}
      aria-labelledby="balance-reminder-title"
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-2">
        <h2 id="balance-reminder-title" className="flex items-center gap-2 text-sm font-semibold">
          <UnreadDot isRead={isRead} />
          {isFirstSetup ? 'Agrega tu primera cuenta' : 'Actualiza el saldo de tus cuentas'}
        </h2>
        {isFirstSetup ? (
          <p className="text-sm">
            Agrega tu banco, billetera digital o efectivo por su nombre. Si quieres, después puedes actualizar su saldo en “Ver cuentas”.
          </p>
        ) : (
          <>
            <p className="text-sm">
              {`Pasaron más de ${BALANCE_REMINDER_DAYS} días sin confirmar estos saldos. Revísalos en “Mis cuentas” para que tu balance siga siendo real:`}
            </p>
            <ul className="text-sm">
              {reminder.accounts.map((account) => (
                <li key={account.id}>
                  <span className="font-medium">{account.name}</span>
                  {` · actualizado ${formatDaysAgo(account.daysSinceUpdate)}`}
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/movimientos#mis-cuentas" className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-amber-500">
            {isFirstSetup ? 'Agregar cuenta' : 'Ir a Mis cuentas'}
          </Link>
          <NotificationReadToggle notificationKey={balanceReminderNotificationKey(reminder)} isRead={isRead} />
        </div>
      </div>
    </section>
  );
}
