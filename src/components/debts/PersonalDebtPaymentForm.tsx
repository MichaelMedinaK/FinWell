'use client';

import { Check, Loader2, X } from 'lucide-react';
import { useActionState, useEffect, useState } from 'react';
import { INITIAL_FORM_STATE } from '@/lib/form-state';
import { registerPersonalDebtPaymentAction } from '@/server/actions/personal-record-actions';
import { useResettableFormSubmit } from '@/components/ui/useResettableFormSubmit';

interface PersonalDebtPaymentFormProps {
  debtId: string;
  reference: string;
  remaining: number;
}

export function PersonalDebtPaymentForm({ debtId, reference, remaining }: PersonalDebtPaymentFormProps) {
  const [state, formAction, isPending] = useActionState(registerPersonalDebtPaymentAction.bind(null, debtId), INITIAL_FORM_STATE);
  const { formRef, handleSubmit } = useResettableFormSubmit(state, formAction);
  const [isOpen, setIsOpen] = useState(false);
  const inputId = `payment-${debtId}`;

  useEffect(() => {
    if (state.status === 'success') setIsOpen(false);
  }, [state]);

  if (!isOpen) {
    return (
      <button type="button" onClick={() => setIsOpen(true)} className="btn-secondary w-full">
        Registrar abono
      </button>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-2" noValidate>
      <label htmlFor={inputId} className="sr-only">{`Monto del abono de ${reference}`}</label>
      <div className="flex items-center gap-2">
        <input
          id={inputId}
          name="amount"
          type="number"
          inputMode="decimal"
          step="any"
          min="0"
          max={remaining}
          placeholder="Monto del abono"
          className="form-input"
          autoFocus
          aria-invalid={Boolean(state.errors?.amount)}
        />
        <button type="submit" className="btn-primary px-3" disabled={isPending} aria-label="Guardar abono">
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
        </button>
        <button type="button" className="btn-secondary px-3" onClick={() => setIsOpen(false)} aria-label="Cancelar">
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      {state.errors?.amount && <p className="form-error">{state.errors.amount}</p>}
    </form>
  );
}
