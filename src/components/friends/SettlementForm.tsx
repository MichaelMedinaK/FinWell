'use client';

import { HandCoins, Loader2 } from 'lucide-react';
import { useActionState } from 'react';
import { INITIAL_FORM_STATE } from '@/lib/form-state';
import { createSettlementAction } from '@/server/actions/friend-actions';
import { FormField } from '@/components/ui/FormField';
import { FormStatusMessage } from '@/components/ui/FormStatusMessage';
import { useResettableFormSubmit } from '@/components/ui/useResettableFormSubmit';

interface SettlementFormProps {
  friendshipId: string;
  friendName: string;
  defaultDate: string;
}

export function SettlementForm({ friendshipId, friendName, defaultDate }: SettlementFormProps) {
  const [state, formAction, isPending] = useActionState(createSettlementAction.bind(null, friendshipId), INITIAL_FORM_STATE);
  const { formRef, handleSubmit } = useResettableFormSubmit(state, formAction);
  const errors = state.errors ?? {};

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="card space-y-4" noValidate>
      <h2 className="font-semibold text-slate-900">Registrar un pago entre ustedes</h2>
      <FormField label="¿Qué pasó?" htmlFor="settlement-direction" error={errors.paidByMe}>
        <select id="settlement-direction" name="direction" className="form-input" defaultValue="PAID">
          <option value="PAID">Le pagué a {friendName}</option>
          <option value="RECEIVED">{friendName} me pagó</option>
        </select>
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Monto" htmlFor="settlement-amount" error={errors.amount}>
          <input id="settlement-amount" name="amount" type="number" inputMode="decimal" min="0" step="any" className="form-input" required aria-invalid={Boolean(errors.amount)} />
        </FormField>
        <FormField label="Fecha" htmlFor="settlement-date" error={errors.date}>
          <input id="settlement-date" name="date" type="date" defaultValue={defaultDate} className="form-input" required aria-invalid={Boolean(errors.date)} />
        </FormField>
      </div>
      <FormStatusMessage state={state} />
      <button type="submit" className="btn-secondary w-full sm:w-auto" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <HandCoins className="h-4 w-4" aria-hidden />}
        Registrar pago
      </button>
    </form>
  );
}
