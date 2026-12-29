'use client';

import { Loader2, Plus, Save } from 'lucide-react';
import { useActionState, useEffect, useState } from 'react';
import { monthsBetween, parseDateOnly, parseMonthKey, startOfMonthOffset, toDateKey, toMonthKey, today } from '@/domain/dates';
import { isRecurringDebt, usesInstallments, type DebtType } from '@/domain/debt';
import { FIXED_DEBT_CONCEPTS, isNewCustomConcept, normalizeConceptName } from '@/domain/debt-concept';
import { laterMonth, monthStart, roundMoney, toPlanRows, type DebtView } from '@/domain/debt-schedule';
import { cn } from '@/lib/cn';
import { formatMonthYear } from '@/lib/format';
import { INITIAL_FORM_STATE } from '@/lib/form-state';
import { createDebtAction, updateDebtAction } from '@/server/actions/debt-actions';
import { FormField } from '@/components/ui/FormField';
import { FormStatusMessage } from '@/components/ui/FormStatusMessage';
import { useResettableFormSubmit } from '@/components/ui/useResettableFormSubmit';
import { PaymentPlanEditor, toPlanAmount, type PlanRow } from './PaymentPlanEditor';

const END_MONTH_OPTIONS = 60;
const DEFAULT_REPEAT_MONTHS = 12;

type PaymentMode = 'once' | 'monthly' | 'plan';
type Duration = 'forever' | 'until';

const PAYMENT_MODES: readonly [PaymentMode, string][] = [['once', 'Una vez'], ['monthly', 'Cada mes'], ['plan', 'En cuotas']];
const DURATIONS: readonly [Duration, string][] = [['forever', 'Sin fecha de fin'], ['until', 'Hasta un mes']];

function toPaymentMode(type: string): PaymentMode {
  if (isRecurringDebt(type)) return 'monthly';
  return usesInstallments(type) ? 'plan' : 'once';
}

function toDebtType(mode: PaymentMode, isCard: boolean): DebtType {
  if (mode === 'once') return 'DEBT';
  if (mode === 'monthly') return 'MONTHLY_RECURRING';
  return isCard ? 'CREDIT_CARD' : 'INSTALLMENT_PURCHASE';
}

// El mes del vencimiento define en qué mes cuenta el pago (ver sumMonthlyInstallments).
function describeDueMonth(dueDate: Date): string {
  const monthsAhead = monthsBetween(today(), dueDate);
  const monthName = formatMonthYear(dueDate);
  if (monthsAhead <= 0) return `Cuenta en los gastos de este mes (${monthName}).`;
  if (monthsAhead === 1) return `Cuenta en los gastos del próximo mes (${monthName}).`;
  return `Cuenta en los gastos de ${monthName}.`;
}

function initialPlanRows(debt: DebtView | undefined): PlanRow[] {
  if (!debt || !usesInstallments(debt.type)) return [];
  return toPlanRows(debt, today())
    .filter((row) => !row.paidAt && row.amount > row.paidAmount)
    .sort((first, second) => first.month.getTime() - second.month.getTime())
    .map((row) => ({ month: toMonthKey(row.month), amount: String(roundMoney(row.amount - row.paidAmount)) }));
}

// Si cambia el mes del primer pago, el plan completo se mueve con él.
function alignPlan(rows: readonly PlanRow[], firstMonth: Date): PlanRow[] {
  const start = rows.length > 0 ? parseMonthKey(rows[0].month) : null;
  if (!start) return [...rows];
  const offset = monthsBetween(start, firstMonth);
  return rows.map((row) => ({ ...row, month: toMonthKey(startOfMonthOffset(parseMonthKey(row.month)!, offset)) }));
}

function ChoiceGroup<T extends string>({ legend, name, options, value, onChange }: {
  legend: string;
  name: string;
  options: readonly [T, string][];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="form-label">{legend}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {options.map(([option, label]) => (
          <label key={option} className="cursor-pointer">
            <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} className="peer sr-only" />
            <span
              className={cn(
                'flex h-full items-center justify-center rounded-xl border px-2 py-2.5 text-center text-sm font-medium transition peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500',
                value === option ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 bg-surface text-slate-700 hover:bg-slate-50',
              )}
            >
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface DebtFormProps {
  customConcepts: readonly string[];
  debt?: DebtView;
  onSaved?: () => void;
}

export function DebtForm({ customConcepts, debt, onSaved }: DebtFormProps) {
  const isEditing = debt !== undefined;
  const [state, formAction, isPending] = useActionState(debt ? updateDebtAction.bind(null, debt.id) : createDebtAction, INITIAL_FORM_STATE);
  const { formRef, handleSubmit } = useResettableFormSubmit(state, formAction);
  const [name, setName] = useState(debt?.name ?? '');
  const errors = state.errors ?? {};
  const [mode, setMode] = useState<PaymentMode>(debt ? toPaymentMode(debt.type) : 'once');
  const [isCard, setIsCard] = useState(debt?.type === 'CREDIT_CARD');
  const [totalAmount, setTotalAmount] = useState(debt ? String(debt.totalAmount) : '');
  const [dueDate, setDueDate] = useState(debt ? toDateKey(debt.dueDate) : '');
  const [planMonthKey, setPlanMonthKey] = useState(debt ? toMonthKey(debt.dueDate) : '');
  const [planRows, setPlanRows] = useState<PlanRow[]>(() => initialPlanRows(debt));
  const [duration, setDuration] = useState<Duration>(debt?.endMonth ? 'until' : 'forever');
  const [endMonth, setEndMonth] = useState(debt?.endMonth ? toMonthKey(debt.endMonth) : '');
  const paidMonths = (debt?.months ?? [])
    .filter((row) => row.paidAt)
    .sort((first, second) => first.month.getTime() - second.month.getTime())
    .map((row) => ({ month: toMonthKey(row.month), amount: row.paidAmount }));
  const type = toDebtType(mode, isCard);
  const isRecurring = mode === 'monthly';
  const isPlan = mode === 'plan';
  const parsedDueDate = parseDateOnly(dueDate);
  const dueMonthHint = parsedDueDate && !isPlan ? describeDueMonth(parsedDueDate) : undefined;
  // En una deuda atrasada, los meses del plan parten desde el actual.
  const firstPlanMonth = parsedDueDate
    ? isEditing && parsedDueDate < today() ? laterMonth(parsedDueDate, today()) : monthStart(parsedDueDate)
    : null;

  const firstEndMonth = monthStart(parsedDueDate ?? today());
  const endOptions = Array.from({ length: END_MONTH_OPTIONS }, (_, index) => startOfMonthOffset(firstEndMonth, index));
  const savedEndMonth = parseMonthKey(endMonth);
  if (savedEndMonth && (savedEndMonth < firstEndMonth || savedEndMonth > endOptions[endOptions.length - 1])) endOptions.unshift(savedEndMonth);
  const selectedEndMonth = savedEndMonth ? endMonth : toMonthKey(startOfMonthOffset(firstEndMonth, DEFAULT_REPEAT_MONTHS - 1));

  useEffect(() => {
    if (state.status === 'success') onSaved?.();
  }, [state, onSaved]);

  function changeDueDate(value: string) {
    setDueDate(value);
    const date = parseDateOnly(value);
    // Al teclear el año en el PC aparecen fechas intermedias (ej. año 0202) que no deben mover el plan.
    if (!date || date.getUTCFullYear() < 2000 || toMonthKey(date) === planMonthKey) return;
    setPlanMonthKey(toMonthKey(date));
    if (paidMonths.length === 0) setPlanRows((rows) => alignPlan(rows, date));
  }

  const suggestions = [
    ...FIXED_DEBT_CONCEPTS.map((concept) => ({ concept, isCustom: false })),
    ...customConcepts.filter((concept) => isNewCustomConcept(concept, [])).map((concept) => ({ concept, isCustom: true })),
  ];
  const serializedPlan = JSON.stringify(
    planRows.filter((row) => toPlanAmount(row.amount) > 0).map((row) => ({ month: row.month, amount: toPlanAmount(row.amount) })),
  );
  const assigned = roundMoney(planRows.reduce((sum, row) => sum + toPlanAmount(row.amount), 0));
  const exceedsBalance = isPlan && toPlanAmount(totalAmount) > 0 && assigned > toPlanAmount(totalAmount);

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="card space-y-4" noValidate>
      <h2 className="font-semibold text-slate-900">{isEditing ? 'Editar deuda' : 'Nueva deuda o gasto'}</h2>
      <input type="hidden" name="type" value={type} />
      {isPlan && <input type="hidden" name="plan" value={serializedPlan} />}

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

      <ChoiceGroup legend="¿Cómo se paga?" name="mode" options={PAYMENT_MODES} value={mode} onChange={setMode} />

      {isPlan && (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={isCard} onChange={(event) => setIsCard(event.target.checked)} />
          Es una tarjeta de crédito
        </label>
      )}

      <div className="grid grid-cols-2 gap-3">
        <FormField
          label={isRecurring ? 'Monto mensual' : isPlan ? (isEditing ? 'Saldo que debo' : 'Total que debo') : 'Monto'}
          htmlFor="totalAmount"
          error={errors.totalAmount}
        >
          <input id="totalAmount" name="totalAmount" type="number" inputMode="decimal" min="0" step="any" className="form-input" required value={totalAmount} onChange={(event) => setTotalAmount(event.target.value)} aria-invalid={Boolean(errors.totalAmount)} />
        </FormField>
        <FormField label={isRecurring ? 'Próximo vencimiento' : isPlan ? (isEditing ? 'Próximo pago' : 'Primer pago') : 'Fecha límite'} htmlFor="dueDate" error={errors.dueDate}>
          <input id="dueDate" name="dueDate" type="date" className="form-input" required value={dueDate} onChange={(event) => changeDueDate(event.target.value)} aria-invalid={Boolean(errors.dueDate)} />
        </FormField>
      </div>
      {dueMonthHint && <p className="!mt-1 text-xs text-slate-500">{dueMonthHint}</p>}

      {isRecurring && (
        <div className="space-y-3">
          <ChoiceGroup legend="¿Hasta cuándo?" name="duration" options={DURATIONS} value={duration} onChange={setDuration} />
          {duration === 'until' && (
            <FormField label="Último mes que se paga" htmlFor="endMonth" error={errors.endMonth}>
              <select id="endMonth" name="endMonth" className="form-input" value={selectedEndMonth} onChange={(event) => setEndMonth(event.target.value)}>
                {endOptions.map((month) => (
                  <option key={toMonthKey(month)} value={toMonthKey(month)}>{formatMonthYear(month)}</option>
                ))}
              </select>
            </FormField>
          )}
          {isEditing && <p className="text-xs text-slate-500">Los meses con un monto propio o ya pagados no cambian.</p>}
        </div>
      )}

      {isPlan && (
        <PaymentPlanEditor
          total={toPlanAmount(totalAmount)}
          firstMonth={firstPlanMonth}
          rows={planRows}
          paidMonths={paidMonths}
          error={errors.plan}
          onChange={setPlanRows}
        />
      )}

      <FormStatusMessage state={state} />

      <button type="submit" className="btn-primary w-full" disabled={isPending || exceedsBalance}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : isEditing ? <Save className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
        {isEditing ? 'Guardar cambios' : 'Agregar'}
      </button>
    </form>
  );
}
