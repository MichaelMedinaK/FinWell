'use client';

import { Check, Loader2, X } from 'lucide-react';
import { useActionState, useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { INITIAL_FORM_STATE } from '@/lib/form-state';
import { updateMoneyAccountBalanceAction } from '@/server/actions/transaction-actions';
import { FormStatusMessage } from '@/components/ui/FormStatusMessage';
import { useResettableFormSubmit } from '@/components/ui/useResettableFormSubmit';

interface UpdateBalanceFormProps {
  accountId: string;
  accountName: string;
  currentBalance: number;
  needsUpdate: boolean;
}

export function UpdateBalanceForm({ accountId, accountName, currentBalance, needsUpdate }: UpdateBalanceFormProps) {
  const [state, formAction, isPending] = useActionState(updateMoneyAccountBalanceAction.bind(null, accountId), INITIAL_FORM_STATE);
  const { formRef, handleSubmit } = useResettableFormSubmit(state, formAction);
  const [isOpen, setIsOpen] = useState(false);
  const inputId = `balance-${accountId}`;

  useEffect(() => {
    if (state.status === 'success') setIsOpen(false);
  }, [state]);

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={cn('text-xs font-medium hover:underline', needsUpdate ? 'text-amber-700' : 'text-emerald-700')}
      >
        Actualizar saldo
      </button>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-2" noValidate>
      <label htmlFor={inputId} className="sr-only">{`Saldo actual de ${accountName}`}</label>
      <div className="flex items-center gap-2">
        <input
          id={inputId}
          name="balance"
          type="number"
          inputMode="decimal"
          step="any"
          defaultValue={currentBalance}
          className="form-input"
          autoFocus
          aria-invalid={Boolean(state.errors?.balance)}
        />
        <button type="submit" className="btn-primary px-3" disabled={isPending} aria-label="Guardar saldo">
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
        </button>
        <button type="button" className="btn-secondary px-3" onClick={() => setIsOpen(false)} aria-label="Cancelar">
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      {state.errors?.balance && <p className="form-error">{state.errors.balance}</p>}
      <FormStatusMessage state={state} />
    </form>
  );
}
