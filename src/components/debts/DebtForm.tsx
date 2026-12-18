'use client';

import { Loader2, Plus, Save } from 'lucide-react';
import { useActionState, useEffect, useState } from 'react';
import { monthsBetween, parseDateOnly, toDateKey, today } from '@/domain/dates';
import { DEBT_TYPE_LABELS, DEBT_TYPES, isDebtType, isRecurringDebt, toInstallmentsAfterCurrent, toPendingInstallments, usesInstallments, type DebtRecord, type DebtType } from '@/domain/debt';
import { FIXED_DEBT_CONCEPTS, isNewCustomConcept, normalizeConceptName } from '@/domain/debt-concept';
import { cn } from '@/lib/cn';
import { formatMonthYear } from '@/lib/format';
import { INITIAL_FORM_STATE } from '@/lib/form-state';
import { createDebtAction, updateDebtAction } from '@/server/actions/debt-actions';
import { FormField } from '@/components/ui/FormField';
import { FormStatusMessage } from '@/components/ui/FormStatusMessage';
import { useResettableFormSubmit } from '@/components/ui/useResettableFormSubmit';

export type EditableDebt = Pick<DebtRecord, 'id' | 'name' | 'type' | 'totalAmount' | 'remainingInstallments' | 'dueDate'>;

// El mes del vencimiento define en qué mes cuenta el pago (ver sumMonthlyInstallments).
function describeDueMonth(dueDate: Date): string {
  const monthsAhead = monthsBetween(today(), dueDate);
  const monthName = formatMonthYear(dueDate);
  if (monthsAhead <= 0) return `Cuenta en los gastos de este mes (${monthName}).`;
  if (monthsAhead === 1) return `Cuenta en los gastos del próximo mes (${monthName}).`;
  return `Cuenta en los gastos de ${monthName}.`;
}

function describeInstallments(installmentsAfterCurrent: string): string {
  const count = Number(installmentsAfterCurrent);
  if (installmentsAfterCurrent.trim() === '' || !Number.isInteger(count) || count < 0) return 'Sin contar la cuota de la fecha límite.';
  const total = toPendingInstallments(count);
  return `Cuota actual + ${count}: ${total} ${total === 1 ? 'pago' : 'pagos'} en total.`;
}

interface DebtFormProps {
  customConcepts: readonly string[];
  debt?: EditableDebt;
  onSaved?: () => void;
}

export function DebtForm({ customConcepts, debt, onSaved }: DebtFormProps) {
  const isEditing = debt !== undefined;
  const [state, formAction, isPending] = useActionState(debt ? updateDebtAction.bind(null, debt.id) : createDebtAction, INITIAL_FORM_STATE);
  const { formRef, handleSubmit } = useResettableFormSubmit(state, formAction);
  const [name, setName] = useState(debt?.name ?? '');
  const errors = state.errors ?? {};
  const [type, setType] = useState<DebtType>(debt && isDebtType(debt.type) ? debt.type : 'DEBT');
  const hasInstallments = usesInstallments(type);
  const isRecurring = isRecurringDebt(type);
  const [dueDate, setDueDate] = useState(debt ? toDateKey(debt.dueDate) : '');
  const parsedDueDate = parseDateOnly(dueDate);
  const dueMonthHint = parsedDueDate ? describeDueMonth(parsedDueDate) : undefined;
  const [installmentsAfterCurrent, setInstallmentsAfterCurrent] = useState(debt ? String(toInstallmentsAfterCurrent(debt.remainingInstallments)) : '');
  const installmentsHint = describeInstallments(installmentsAfterCurrent);
  useEffect(() => {
    if (state.status === 'success') onSaved?.();
  }, [state, onSaved]);

  const suggestions = [
    ...FIXED_DEBT_CONCEPTS.map((concept) => ({ concept, isCustom: false })),
    ...customConcepts.filter((concept) => isNewCustomConcept(concept, [])).map((concept) => ({ concept, isCustom: true })),
  ];

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="card space-y-4" noValidate>
      <h2 className="font-semibold text-slate-900">{isEditing ? 'Editar deuda' : 'Nueva deuda o tarjeta'}</h2>

      <FormField label="Concepto" htmlFor="name" error={errors.name} hint="Elige uno o escribe uno nuevo; los nuevos solo los ves tú.">
        <div className="mb-2 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto" role="group" aria-label="Conceptos sugeridos">
          {suggestions.map(({ concept, isCustom }) => {
            const selected = normalizeConceptName(name).toLocaleLowerCase('es') === concept.toLocaleLowerCase('es');
            return (
              <button
                key={`${isCustom ? 'custom' : 'fixed'}-${concept}`}
                type="button"
                aria-pressed={selected}
                onClick={() => setName(concept)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  selected
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : isCustom
                      ? 'border-sky-500 bg-surface text-slate-700 hover:bg-sky-50'
                      : 'border-slate-300 bg-surface text-slate-700 hover:bg-slate-100',
                )}
              >
                {concept}
              </button>
            );
          })}
        </div>
        <input
          id="name"
          name="name"
          type="text"
          className="form-input"
          placeholder="Ej: Tarjeta Visa"
          maxLength={80}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={Boolean(errors.name)}
        />
      </FormField>

      <FormField label="Tipo" htmlFor="type" error={errors.type} hint={isRecurring ? 'Se repite cada mes sin fin; al pagarlo, el vencimiento pasa solo al mes siguiente.' : undefined}>
        <select id="type" name="type" className="form-input" value={type} onChange={(event) => setType(event.target.value as DebtType)}>
          {DEBT_TYPES.map((debtType) => (
            <option key={debtType} value={debtType}>
              {DEBT_TYPE_LABELS[debtType]}
            </option>
          ))}
        </select>
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label={isRecurring ? 'Monto mensual' : 'Monto total'} htmlFor="totalAmount" error={errors.totalAmount}>
          <input id="totalAmount" name="totalAmount" type="number" inputMode="decimal" min="0" step="any" className="form-input" required defaultValue={debt?.totalAmount} aria-invalid={Boolean(errors.totalAmount)} />
        </FormField>
        {hasInstallments && (
          <FormField label="Cuotas restantes" htmlFor="remainingInstallments" error={errors.remainingInstallments} hint={installmentsHint}>
            <input
              id="remainingInstallments"
              name="remainingInstallments"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              className="form-input"
              required
              value={installmentsAfterCurrent}
              onChange={(event) => setInstallmentsAfterCurrent(event.target.value)}
              aria-invalid={Boolean(errors.remainingInstallments)}
            />
          </FormField>
        )}
      </div>

      <FormField label={isRecurring ? 'Próximo vencimiento' : 'Fecha límite de pago'} htmlFor="dueDate" error={errors.dueDate} hint={dueMonthHint}>
        <input id="dueDate" name="dueDate" type="date" className="form-input" required value={dueDate} onChange={(event) => setDueDate(event.target.value)} aria-invalid={Boolean(errors.dueDate)} />
      </FormField>

      <FormStatusMessage state={state} />

      <button type="submit" className="btn-primary w-full" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : isEditing ? <Save className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
        {isEditing ? 'Guardar cambios' : 'Agregar'}
      </button>
    </form>
  );
}
