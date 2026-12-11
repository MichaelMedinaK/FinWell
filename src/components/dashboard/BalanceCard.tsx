import { Wallet } from 'lucide-react';
import { computeFundsCoverage } from '@/domain/debt';
import { APP_CURRENCY } from '@/lib/config';
import { formatCurrency } from '@/lib/format';

interface AccountBalance {
  id: string;
  name: string;
  currency: string;
  balance: number;
}

interface BalanceCardProps {
  accounts: AccountBalance[];
  // Dinero total en la moneda principal (cuentas + movimientos sin cuenta).
  balance: number;
  monthDebts: number;
}

export function BalanceCard({ accounts, balance, monthDebts }: BalanceCardProps) {
  const { shortfall, surplus } = computeFundsCoverage(balance, monthDebts);
  const isShort = shortfall > 0;
  const accountsTotal = accounts.filter((account) => account.currency === APP_CURRENCY).reduce((total, account) => total + account.balance, 0);
  const withoutAccount = balance - accountsTotal;

  return (
    <section data-tour="balance" className="rounded-2xl bg-gradient-to-br from-emerald-600 to-sky-600 p-5 text-white shadow-lg shadow-emerald-900/10 md:p-6">
      <div className="flex items-center gap-2 text-white/80">
        <Wallet className="h-5 w-5" aria-hidden />
        <h2 className="text-sm font-medium">Dinero que tengo</h2>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">{formatCurrency(balance)}</p>

      {(accounts.length > 0 || Math.abs(withoutAccount) >= 0.005) && (
        <ul className="mt-3 space-y-1 text-sm">
          {accounts.map((account) => (
            <li key={account.id} className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-white/80">{account.name}</span>
              <span className="font-semibold">{formatCurrency(account.balance, account.currency)}</span>
            </li>
          ))}
          {Math.abs(withoutAccount) >= 0.005 && (
            <li className="flex items-baseline justify-between gap-3">
              <span className="text-white/80">Movimientos sin cuenta</span>
              <span className="font-semibold">{formatCurrency(withoutAccount)}</span>
            </li>
          )}
        </ul>
      )}

      <dl className="mt-4 space-y-1.5 border-t border-white/20 pt-3 text-sm">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-white/80">Deudas del mes</dt>
          <dd className="font-semibold">{formatCurrency(monthDebts)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-white/80">{isShort ? 'Falta por conseguir' : 'Te sobra tras pagar el mes'}</dt>
          <dd className="font-bold">{formatCurrency(isShort ? shortfall : surplus)}</dd>
        </div>
      </dl>
    </section>
  );
}
