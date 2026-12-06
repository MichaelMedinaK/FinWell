'use client';

import { Landmark, Plus, Wallet } from 'lucide-react';
import { useCallback, useState, type ReactNode } from 'react';
import { AddAccountForm } from '@/components/accounts/AddAccountForm';
import { Modal } from '@/components/ui/Modal';
import type { TransactionSubtypeOption } from '@/domain/transaction';
import { TransactionForm, type AccountOption, type DebtOption } from './TransactionForm';

type Panel = 'transaction' | 'transaction-account' | 'create-account' | 'accounts';

interface TransactionActionsProps {
  defaultDate: string;
  accounts: readonly AccountOption[];
  debts: readonly DebtOption[];
  subtypes: readonly TransactionSubtypeOption[];
  /** Lista de cuentas renderizada en el servidor (saldos, actualizar y eliminar). */
  accountsList: ReactNode;
}

export function TransactionActions({ defaultDate, accounts, debts, subtypes, accountsList }: TransactionActionsProps) {
  const [openPanel, setOpenPanel] = useState<Panel | null>(null);
  const [accountId, setAccountId] = useState('');
  const close = useCallback(() => setOpenPanel(null), []);
  const returnToTransaction = useCallback(() => setOpenPanel('transaction'), []);
  const selectNewAccount = useCallback((id: string) => {
    setAccountId(id);
    returnToTransaction();
  }, [returnToTransaction]);
  const isCreatingTransactionAccount = openPanel === 'transaction-account';

  function openTransaction() {
    setAccountId('');
    setOpenPanel('transaction');
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={openTransaction} className="btn-primary px-3.5 py-2">
          <Plus className="h-4 w-4" aria-hidden />
          Registrar movimiento
        </button>
        <button type="button" onClick={() => setOpenPanel('create-account')} className="btn-secondary px-3.5 py-2">
          <Landmark className="h-4 w-4" aria-hidden />
          Agregar cuenta
        </button>
        <button type="button" onClick={() => setOpenPanel('accounts')} className="btn-secondary px-3.5 py-2">
          <Wallet className="h-4 w-4" aria-hidden />
          Ver cuentas
        </button>
      </div>

      {(openPanel === 'transaction' || isCreatingTransactionAccount) && (
        <Modal
          label={isCreatingTransactionAccount ? 'Agregar cuenta' : 'Registrar movimiento'}
          onClose={isCreatingTransactionAccount ? returnToTransaction : close}
        >
          <TransactionForm
            defaultDate={defaultDate}
            accounts={accounts}
            accountId={accountId}
            debts={debts}
            subtypes={subtypes}
            hidden={isCreatingTransactionAccount}
            onAccountChange={setAccountId}
            onSaved={close}
            onCreateAccount={() => setOpenPanel('transaction-account')}
          />
          {isCreatingTransactionAccount && (
            <div className="card space-y-3">
              <AddAccountForm onSaved={selectNewAccount} embedded />
              <button type="button" onClick={returnToTransaction} className="btn-secondary w-full">
                Volver al movimiento
              </button>
            </div>
          )}
        </Modal>
      )}
      {openPanel === 'create-account' && (
        <Modal label="Agregar cuenta" onClose={close}>
          <div className="card">
            <AddAccountForm onSaved={close} embedded />
          </div>
        </Modal>
      )}
      {openPanel === 'accounts' && (
        <Modal label="Mis cuentas" onClose={close}>
          {accountsList}
        </Modal>
      )}
    </>
  );
}
