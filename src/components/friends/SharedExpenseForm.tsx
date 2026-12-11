'use client';

import { Loader2, Plus } from 'lucide-react';
import { useActionState } from 'react';
import { INITIAL_FORM_STATE } from '@/lib/form-state';
import { createSharedExpenseAction } from '@/server/actions/friend-actions';
import { FormField } from '@/components/ui/FormField';
import { FormStatusMessage } from '@/components/ui/FormStatusMessage';
import { useResettableFormSubmit } from '@/components/ui/useResettableFormSubmit';

interface SharedExpenseFormProps {
  friendshipId: string;
  friendName: string;
  defaultDate: string;
}

export function SharedExpenseForm({ friendshipId, friendName, defaultDate }: SharedExpenseFormProps) {
  const [state, formAction, isPending] = useActionState(createSharedExpenseAction.bind(null, friendshipId), INITIAL_FORM_STATE);
  const { formRef, handleSubmit } = useResettableFormSubmit(state, formAction);
  const errors = state.errors ?? {};

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="card space-y-4" noValidate>
      <h2 className="font-semibold text-slate-900">Nuevo gasto en común</h2>
      <FormField label="Descripción" htmlFor="shared-description" error={errors.description}>
        <input id="shared-description" name="description" className="form-input" placeholder="Ej: Arriendo de mayo" maxLength={120} required aria-invalid={Boolean(errors.description)} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Monto total" htmlFor="shared-amount" error={errors.amount}>
          <input id="shared-amount" name="amount" type="number" inputMode="decimal" min="0" step="any" className="form-input" required aria-invalid={Boolean(errors.amount)} />
        </FormField>
        <FormField label="Fecha" htmlFor="shared-date" error={errors.date}>
          <input id="shared-date" name="date" type="date" defaultValue={defaultDate} className="form-input" required aria-invalid={Boolean(errors.date)} />
        </FormField>
        <FormField label="¿Quién pagó?" htmlFor="shared-paid-by" error={errors.paidByMe}>
          <select id="shared-paid-by" name="paidBy" className="form-input" defaultValue="ME">
            <option value="ME">Yo</option>
            <option value="FRIEND">{friendName}</option>
          </select>
        </FormField>
        <FormField label="Mi parte" htmlFor="shared-my-share" error={errors.myShare} hint="Opcional: si lo dejas vacío se divide en partes iguales.">
          <input id="shared-my-share" name="myShare" type="number" inputMode="decimal" min="0" step="any" className="form-input" aria-invalid={Boolean(errors.myShare)} />
        </FormField>
      </div>
      <FormStatusMessage state={state} />
      <button type="submit" className="btn-primary w-full sm:w-auto" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
        Guardar gasto
      </button>
    </form>
  );
}
