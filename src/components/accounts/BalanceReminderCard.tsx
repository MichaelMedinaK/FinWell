'use client';

import { PiggyBank, Plus, RefreshCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BALANCE_REMINDER_DAYS, type BalanceReminder } from '@/domain/account';
import { formatDaysAgo } from '@/lib/format';

const DISMISSED_STORAGE_KEY = 'finwell:balance-reminder-dismissed';

function goToAccounts(focusNewAccount: boolean) {
  document.getElementById('mis-cuentas')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (focusNewAccount) document.getElementById('account-name')?.focus({ preventScroll: true });
}

export function BalanceReminderCard({ reminder }: { reminder: BalanceReminder | null }) {
  const [isDismissed, setIsDismissed] = useState(false);

  // Se descarta solo por sesión del navegador: si los saldos siguen atrasados, el aviso vuelve la próxima vez.
  useEffect(() => {
    setIsDismissed(sessionStorage.getItem(DISMISSED_STORAGE_KEY) === '1');
  }, []);

  if (!reminder || isDismissed) return null;

  const isFirstSetup = reminder.kind === 'NO_ACCOUNTS';
  const Icon = isFirstSetup ? PiggyBank : RefreshCw;

  function dismiss() {
    sessionStorage.setItem(DISMISSED_STORAGE_KEY, '1');
    setIsDismissed(true);
  }

  return (
    <section className="relative flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 pr-12 text-amber-800" aria-labelledby="balance-reminder-title">
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-2">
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
        <button
          type="button"
          onClick={() => goToAccounts(isFirstSetup)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-amber-500"
        >
          {isFirstSetup ? <Plus className="h-4 w-4" aria-hidden /> : <RefreshCw className="h-4 w-4" aria-hidden />}
          {isFirstSetup ? 'Agregar cuenta' : 'Ir a Mis cuentas'}
        </button>
      </div>
      <button type="button" onClick={dismiss} aria-label="Cerrar aviso" className="absolute right-2 top-2 rounded-lg p-2 text-amber-700 hover:bg-amber-100">
        <X className="h-4 w-4" aria-hidden />
      </button>
    </section>
  );
}
