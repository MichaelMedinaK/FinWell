'use client';

import { Loader2, UserPlus } from 'lucide-react';
import { useActionState } from 'react';
import { INITIAL_FORM_STATE } from '@/lib/form-state';
import { sendFriendRequestAction } from '@/server/actions/friend-actions';
import { FormField } from '@/components/ui/FormField';
import { FormStatusMessage } from '@/components/ui/FormStatusMessage';
import { useResettableFormSubmit } from '@/components/ui/useResettableFormSubmit';

export function SendFriendRequestForm() {
  const [state, formAction, isPending] = useActionState(sendFriendRequestAction, INITIAL_FORM_STATE);
  const { formRef, handleSubmit } = useResettableFormSubmit(state, formAction);

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="card space-y-4" noValidate>
      <h2 className="font-semibold text-slate-900">Agregar a alguien</h2>
      <FormField label="Correo de la persona" htmlFor="friend-email" error={state.errors?.email} hint="Debe tener una cuenta en FinWell y aceptar tu solicitud.">
        <input id="friend-email" name="email" type="email" autoComplete="off" className="form-input" placeholder="pareja@correo.com" maxLength={254} required aria-invalid={Boolean(state.errors?.email)} />
      </FormField>
      {!state.errors?.email && <FormStatusMessage state={state} />}
      <button type="submit" className="btn-primary w-full sm:w-auto" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <UserPlus className="h-4 w-4" aria-hidden />}
        Enviar solicitud
      </button>
    </form>
  );
}
