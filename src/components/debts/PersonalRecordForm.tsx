'use client';

import { useActionState, useEffect } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { INITIAL_FORM_STATE } from '@/lib/form-state';
import { createPersonalDebtAction, createPersonalNoteAction } from '@/server/actions/personal-record-actions';
import { FormField } from '@/components/ui/FormField';
import { FormStatusMessage } from '@/components/ui/FormStatusMessage';
import { useResettableFormSubmit } from '@/components/ui/useResettableFormSubmit';

interface PersonalRecordFormProps {
  kind: 'debt' | 'note';
  defaultDirection?: 'PAYABLE' | 'RECEIVABLE';
  /** Muestra el formulario como tarjeta abierta, sin el desplegable. */
  embedded?: boolean;
  onSaved?: () => void;
}

export function PersonalRecordForm({ kind, defaultDirection = 'PAYABLE', embedded = false, onSaved }: PersonalRecordFormProps) {
  const isDebt = kind === 'debt';
  const [state, formAction, isPending] = useActionState(isDebt ? createPersonalDebtAction : createPersonalNoteAction, INITIAL_FORM_STATE);
  const { formRef, handleSubmit } = useResettableFormSubmit(state, formAction);
  const errors = state.errors ?? {};
  const prefix = `personal-${kind}`;

  useEffect(() => {
    if (state.status === 'success') onSaved?.();
  }, [state, onSaved]);

  const Wrapper = embedded ? 'div' : 'details';

  return (
    <Wrapper className={embedded ? 'card' : 'border-y border-slate-200 py-3'}>
      {embedded ? (
        <h2 className="font-semibold text-slate-900">{isDebt ? 'Nuevo cobro o compromiso' : 'Nueva nota'}</h2>
      ) : (
        <summary className="cursor-pointer text-sm font-semibold text-emerald-700">{isDebt ? 'Añadir compromiso' : 'Añadir nota'}</summary>
      )}
      <form ref={formRef} onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
        {isDebt ? (
          <>
            <fieldset>
              <legend className="form-label">Tipo</legend>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'PAYABLE', label: 'Debo' },
                  { value: 'RECEIVABLE', label: 'Me deben' },
                ].map(({ value, label }) => (
                  <label key={value} className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 p-3 text-sm has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50">
                    <input type="radio" name="direction" value={value} defaultChecked={value === defaultDirection} className="accent-emerald-600" />
                    {label}
                  </label>
                ))}
              </div>
              {errors.direction && <p className="form-error">{errors.direction}</p>}
            </fieldset>
            <FormField label="Persona o referencia" htmlFor={`${prefix}-reference`} error={errors.reference}>
              <input id={`${prefix}-reference`} name="reference" className="form-input" placeholder="Ej: Derek - préstamo" maxLength={120} required aria-invalid={Boolean(errors.reference)} />
            </FormField>
            <FormField label="Monto" htmlFor={`${prefix}-amount`} error={errors.amount}>
              <input id={`${prefix}-amount`} name="amount" type="number" inputMode="decimal" min="0" step="any" className="form-input" required aria-invalid={Boolean(errors.amount)} />
            </FormField>
            <FormField label="Posible fecha de pago" htmlFor={`${prefix}-dueDate`} error={errors.dueDate} hint="Opcional">
              <input id={`${prefix}-dueDate`} name="dueDate" type="date" className="form-input" aria-invalid={Boolean(errors.dueDate)} />
            </FormField>
          </>
        ) : null}
        <FormField label={isDebt ? 'Notas' : 'Nota'} htmlFor={`${prefix}-text`} error={isDebt ? errors.notes : errors.content} hint={isDebt ? 'Opcional' : undefined}>
          <textarea id={`${prefix}-text`} name={isDebt ? 'notes' : 'content'} className="form-input min-h-24" placeholder="Ej: Derek me pagó por Mercado Pago" maxLength={2000} required={!isDebt} aria-invalid={Boolean(isDebt ? errors.notes : errors.content)} />
        </FormField>
        {!isDebt && (
          <FormField label="Recordar el" htmlFor={`${prefix}-reminderDate`} error={errors.reminderDate} hint="Opcional">
            <input id={`${prefix}-reminderDate`} name="reminderDate" type="date" className="form-input" aria-invalid={Boolean(errors.reminderDate)} />
          </FormField>
        )}
        <FormStatusMessage state={state} />
        <button type="submit" className="btn-primary w-full" disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
          {isDebt ? 'Guardar compromiso' : 'Guardar nota'}
        </button>
      </form>
    </Wrapper>
  );
}