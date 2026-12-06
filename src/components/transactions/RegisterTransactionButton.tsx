'use client';

import { Plus, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { TransactionForm, type AccountOption, type DebtOption } from './TransactionForm';
import type { TransactionSubtypeOption } from '@/domain/transaction';

interface RegisterTransactionButtonProps {
  defaultDate: string;
  accounts: readonly AccountOption[];
  debts: readonly DebtOption[];
  subtypes: readonly TransactionSubtypeOption[];
}

export function RegisterTransactionButton({ defaultDate, accounts, debts, subtypes }: RegisterTransactionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [isOpen, close]);

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} className="btn-primary px-3.5 py-2">
        <Plus className="h-4 w-4" aria-hidden />
        Registrar movimiento
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Registrar movimiento">
          <div className="relative my-auto w-full max-w-md text-left">
            <button type="button" onClick={close} aria-label="Cerrar" className="absolute right-3 top-3 z-10 rounded-lg p-2 text-slate-500 hover:bg-slate-100">
              <X className="h-4 w-4" aria-hidden />
            </button>
            <TransactionForm defaultDate={defaultDate} accounts={accounts} debts={debts} subtypes={subtypes} onSaved={close} onAccountsLinkClick={close} />
          </div>
        </div>
      )}
    </>
  );
}
