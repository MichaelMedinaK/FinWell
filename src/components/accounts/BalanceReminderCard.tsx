import { PiggyBank, RefreshCw } from 'lucide-react';
import { BALANCE_REMINDER_DAYS, type BalanceReminder } from '@/domain/account';
import { formatDaysAgo } from '@/lib/format';

export function BalanceReminderCard({ reminder }: { reminder: BalanceReminder | null }) {
  if (!reminder) return null;

  const isFirstSetup = reminder.kind === 'NO_ACCOUNTS';
  const Icon = isFirstSetup ? PiggyBank : RefreshCw;

  return (
    <section className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800" aria-labelledby="balance-reminder-title">
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-1">
        <h2 id="balance-reminder-title" className="text-sm font-semibold">
          {isFirstSetup ? 'Registra con cuánto dinero partes' : 'Actualiza el saldo de tus cuentas'}
        </h2>
        {isFirstSetup ? (
          <p className="text-sm">
            Agrega tus cuentas (banco, billetera digital o efectivo) con el dinero que tienes hoy en cada una. Así tu balance parte desde la realidad.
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
      </div>
    </section>
  );
}
