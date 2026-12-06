'use client';

import { Loader2, Power, Save, Trash2 } from 'lucide-react';
import { useState, useTransition, type FormEvent } from 'react';
import type { TransactionType } from '@/domain/transaction';
import { cn } from '@/lib/cn';
import { INITIAL_FORM_STATE, type FormState } from '@/lib/form-state';
import { SUBTYPE_LABEL_MAX_LENGTH } from '@/lib/validation/transaction-subtype-input';
import {
  deleteTransactionSubtypeAction,
  setTransactionSubtypeActiveAction,
  updateTransactionSubtypeAction,
} from '@/server/actions/admin-actions';
import { FormStatusMessage } from '@/components/ui/FormStatusMessage';

interface SubtypeRowProps {
  id: string;
  type: TransactionType;
  label: string;
  requiresDescription: boolean;
  active: boolean;
  isSystem: boolean;
}

export function SubtypeRow({ id, type, label, requiresDescription, active, isSystem }: SubtypeRowProps) {
  const [feedback, setFeedback] = useState<FormState>(INITIAL_FORM_STATE);
  const [isPending, startTransition] = useTransition();

  const run = (change: () => Promise<FormState>) => startTransition(async () => setFeedback(await change()));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    run(() => updateTransactionSubtypeAction(id, INITIAL_FORM_STATE, formData));
  };

  const handleDelete = () => {
    if (window.confirm(`¿Eliminar "${label}"?`)) run(() => deleteTransactionSubtypeAction(id));
  };

  return (
    <li className={cn('space-y-2 py-3', !active && 'opacity-60')}>
      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2" noValidate>
        <input
          name="label"
          type="text"
          defaultValue={label}
          maxLength={SUBTYPE_LABEL_MAX_LENGTH}
          aria-label="Nombre de la opción"
          aria-invalid={Boolean(feedback.errors?.label)}
          className="form-input min-w-0 flex-1 basis-48"
        />
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input name="requiresDescription" type="checkbox" defaultChecked={requiresDescription} className="h-4 w-4 accent-emerald-600" />
          {type === 'INCOME' ? 'Mostrar detalle opcional' : 'Pide descripción'}
        </label>
        <button type="submit" disabled={isPending} className="btn-secondary px-3 py-2" aria-label={`Guardar ${label}`}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
          Guardar
        </button>
        {!isSystem && (
          <>
            <button
              type="button"
              disabled={isPending}
              onClick={() => run(() => setTransactionSubtypeActiveAction(id, !active))}
              className="btn-secondary px-3 py-2"
            >
              <Power className="h-4 w-4" aria-hidden />
              {active ? 'Desactivar' : 'Activar'}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={handleDelete}
              aria-label={`Eliminar ${label}`}
              title={`Eliminar ${label}`}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </>
        )}
      </form>
      {isSystem && <p className="text-xs text-slate-500">Opción del sistema: se puede renombrar, pero no desactivar ni eliminar.</p>}
      <FormStatusMessage state={feedback} />
    </li>
  );
}
