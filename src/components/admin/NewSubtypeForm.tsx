'use client';

import { Loader2, Plus } from 'lucide-react';
import { useActionState } from 'react';
import type { TransactionType } from '@/domain/transaction';
import { INITIAL_FORM_STATE } from '@/lib/form-state';
import { SUBTYPE_LABEL_MAX_LENGTH } from '@/lib/validation/transaction-subtype-input';
import { createTransactionSubtypeAction } from '@/server/actions/admin-actions';
import { FormField } from '@/components/ui/FormField';
import { FormStatusMessage } from '@/components/ui/FormStatusMessage';
import { useResettableFormSubmit } from '@/components/ui/useResettableFormSubmit';

export function NewSubtypeForm({ type }: { type: TransactionType }) {
  const [state, formAction, isPending] = useActionState(createTransactionSubtypeAction.bind(null, type), INITIAL_FORM_STATE);
  const { formRef, handleSubmit } = useResettableFormSubmit(state, formAction);
  const fieldId = `new-subtype-${type}`;

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-3 pt-3" noValidate>
      <FormField label="Nueva opción" htmlFor={fieldId} error={state.errors?.label}>
        <input id={fieldId} name="label" type="text" maxLength={SUBTYPE_LABEL_MAX_LENGTH} placeholder="Ej: Comisión de ventas" className="form-input" aria-invalid={Boolean(state.errors?.label)} />
      </FormField>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input name="requiresDescription" type="checkbox" defaultChecked className="h-4 w-4 accent-emerald-600" />
        {type === 'INCOME' ? 'Mostrar detalle opcional' : 'Pide descripción al registrar el movimiento'}
      </label>
      <FormStatusMessage state={state} />
      <button type="submit" disabled={isPending} className="btn-primary">
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
        Agregar opción
      </button>
    </form>
  );
}
