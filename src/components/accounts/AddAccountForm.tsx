'use client';

import { Loader2, Plus } from 'lucide-react';
import { useActionState, useEffect } from 'react';
import { createMoneyAccountAction } from '@/server/actions/transaction-actions';
import { FormField } from '@/components/ui/FormField';
import { FormStatusMessage } from '@/components/ui/FormStatusMessage';
import { useResettableFormSubmit } from '@/components/ui/useResettableFormSubmit';

export function AddAccountForm({ onSaved, embedded = false }: { onSaved?: (accountId: string) => void; embedded?: boolean }) {
  const [state, formAction, isPending] = useActionState(createMoneyAccountAction, { status: 'idle' });
  const { formRef, handleSubmit } = useResettableFormSubmit(state, formAction);
  const errors = state.errors ?? {};

  useEffect(() => {
    if (state.status === 'success') onSaved?.(state.accountId);
  }, [state, onSaved]);

  return (
    <form ref={formRef} onSubmit={handleSubmit} className={embedded ? 'space-y-3' : 'space-y-3 border-t border-slate-100 pt-4'} noValidate>
      <p className="text-sm font-medium text-slate-700">Agregar cuenta</p>
      <FormField label="Nombre de la cuenta" htmlFor="account-name" error={errors.name}>
        <input id="account-name" name="name" type="text" maxLength={40} placeholder="Ej: Mercado Pago" className="form-input" autoFocus={embedded} aria-invalid={Boolean(errors.name)} />
      </FormField>
      <FormStatusMessage state={state} />
      <button type="submit" className="btn-primary w-full" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
        Agregar cuenta
      </button>
    </form>
  );
}
