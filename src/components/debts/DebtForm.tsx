'use client';

import { Loader2, Plus, Save } from 'lucide-react';
import { useActionState, useEffect, useState } from 'react';
import { addMonths, monthsBetween, parseDateOnly, parseMonthKey, startOfMonthOffset, toDateKey, toMonthKey, today } from '@/domain/dates';
import { isRecurringDebt, usesInstallments, type DebtType } from '@/domain/debt';
import { allowsInstallments, isLoanConcept } from '@/domain/debt-concept';
import { laterMonth, listPendingInstallments, listRecordedMonths, monthStart, roundMoney, toPlanRows, type DebtView } from '@/domain/debt-schedule';
import { cn } from '@/lib/cn';
import { formatCurrency, formatMonthYear } from '@/lib/format';
import { INITIAL_FORM_STATE } from '@/lib/form-state';
import { createDebtAction, updateDebtAction } from '@/server/actions/debt-actions';
import { FormField } from '@/components/ui/FormField';
import { FormStatusMessage } from '@/components/ui/FormStatusMessage';
import { MoneyInput } from '@/components/ui/MoneyInput';
import { useResettableFormSubmit } from '@/components/ui/useResettableFormSubmit';
import { ConceptCombobox } from './ConceptCombobox';
import { MonthlyAmountsEditor } from './MonthlyAmountsEditor';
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

function toDebtType(mode: PaymentMode, keepsCardType: boolean): DebtType {
  if (mode === 'once') return 'DEBT';
  if (mode === 'monthly') return 'MONTHLY_RECURRING';
  return keepsCardType ? 'CREDIT_CARD' : 'INSTALLMENT_PURCHASE';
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
  // En una deuda pagada no queda nada pendiente: escribir un mes la vuelve a abrir.
  if (!debt || debt.paidAt || !usesInstallments(debt.type)) return [];
  return toPlanRows(debt, today())
    .filter((row) => !row.paidAt && row.amount > row.paidAmount)
    .sort((first, second) => first.month.getTime() - second.month.getTime())
    .map((row) => ({ month: toMonthKey(row.month), amount: String(roundMoney(row.amount - row.paidAmount)) }));
}

function initialMonthAmounts(debt: DebtView | undefined): Record<string, string> {
  if (!debt || !isRecurringDebt(debt.type)) return {};
  return Object.fromEntries(
    (debt.months ?? [])
      .filter((row) => !row.paidAt && row.amount !== debt.totalAmount)
      .map((row) => [toMonthKey(row.month), String(roundMoney(row.amount - row.paidAmount))]),
  );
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
  const selectedIndex = options.findIndex(([option]) => option === value);

  return (
    <fieldset>
      <legend className="form-label">{legend}</legend>
      <div className="relative grid auto-cols-fr grid-flow-col rounded-xl bg-slate-900/5 p-1">
        <span
          className="absolute inset-y-1 left-1 rounded-lg bg-emerald-500 shadow-md shadow-emerald-500/25 transition-all duration-200 ease-out motion-reduce:transition-none"
          style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${selectedIndex * 100}%)` }}
          aria-hidden
        />
        {options.map(([option, label]) => (
          <label key={option} className="relative cursor-pointer">
            <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} className="peer sr-only" />
            <span
              className={cn(
                'flex h-full items-center justify-center rounded-lg px-2 py-2 text-center text-sm font-medium transition-all duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500',
                value === option ? 'text-white' : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900',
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
  const [selectedMode, setSelectedMode] = useState<PaymentMode>(debt ? toPaymentMode(debt.type) : 'once');
  const allowsPlan = allowsInstallments(name, debt?.type);
  const mode = selectedMode === 'plan' && !allowsPlan ? 'once' : selectedMode;
  const paymentModes = allowsPlan ? PAYMENT_MODES : PAYMENT_MODES.filter(([option]) => option !== 'plan');
  const [totalAmount, setTotalAmount] = useState(debt ? String(debt.totalAmount) : '');
  // Mientras no se escriba una fecha, un gasto de cada mes propone el mes siguiente.
  const [typedDueDate, setTypedDueDate] = useState(debt ? toDateKey(debt.dueDate) : null);
  const dueDate = typedDueDate ?? (mode === 'monthly' ? toDateKey(addMonths(today(), 1)) : '');
  const [planMonthKey, setPlanMonthKey] = useState(debt ? toMonthKey(debt.dueDate) : '');
  const [planRows, setPlanRows] = useState<PlanRow[]>(() => initialPlanRows(debt));
  const [duration, setDuration] = useState<Duration>(debt?.endMonth ? 'until' : 'forever');
  const [endMonth, setEndMonth] = useState(debt?.endMonth ? toMonthKey(debt.endMonth) : '');
  const [monthAmounts, setMonthAmounts] = useState(() => initialMonthAmounts(debt));
  const paidRows = (debt ? listRecordedMonths(debt) : []).filter((row) => row.paidAt);
  const paidMonths = [...paidRows]
    .sort((first, second) => first.month.getTime() - second.month.getTime())
    .map((row) => ({ month: toMonthKey(row.month), amount: row.paidAmount }));
  const type = toDebtType(mode, debt?.type === 'CREDIT_CARD' && !isLoanConcept(name));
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
    setTypedDueDate(value);
    const date = parseDateOnly(value);
    // Al teclear el año en el PC aparecen fechas intermedias (ej. año 0202) que no deben mover el plan.
    if (!date || date.getUTCFullYear() < 2000 || toMonthKey(date) === planMonthKey) return;
    setPlanMonthKey(toMonthKey(date));
    if (paidMonths.length === 0) setPlanRows((rows) => alignPlan(rows, date));
  }

  const hasMonthlyAmounts = isRecurring && duration === 'until';
  const monthlyRows = hasMonthlyAmounts && parsedDueDate
    ? listPendingInstallments({
        type,
        totalAmount: 0,
        remainingInstallments: 1,
        dueDate: parsedDueDate,
        endMonth: parseMonthKey(selectedEndMonth),
        months: paidRows,
      }, today()).map((installment) => {
        const key = toMonthKey(installment.month);
        const value = monthAmounts[key] ?? totalAmount;
        return { key, month: installment.month, dueDate: installment.dueDate, value, amount: toPlanAmount(value) || toPlanAmount(totalAmount) };
      })
    : [];
  const planEntries = hasMonthlyAmounts
    ? monthlyRows.map((row) => ({ month: row.key, amount: row.amount }))
    : planRows.map((row) => ({ month: row.month, amount: toPlanAmount(row.amount) }));
  const serializedPlan = JSON.stringify(planEntries.filter((entry) => entry.amount > 0));
  const assigned = roundMoney(planRows.reduce((sum, row) => sum + toPlanAmount(row.amount), 0));
  const exceedsBalance = isPlan && toPlanAmount(totalAmount) > 0 && assigned > toPlanAmount(totalAmount);
  const summary = hasMonthlyAmounts && monthlyRows.length > 0
    ? { label: 'Total', months: monthlyRows.length, amount: monthlyRows.reduce((sum, row) => sum + row.amount, 0) }
    : isPlan && planRows.length > 0
      ? { label: 'Total planificado', months: planRows.length, amount: assigned }
      : null;

  return (
    // Al editar, el diálogo ya es el contenedor: sin .card para no anidar dos bordes.
    <form ref={formRef} onSubmit={handleSubmit} className={cn('debt-form space-y-4', isEditing ? 'px-3 sm:px-4' : 'card')} noValidate>
      {!isEditing && <h2 className="font-semibold text-slate-900">Nueva deuda o gasto</h2>}
      <input type="hidden" name="type" value={type} />
      {(isPlan || hasMonthlyAmounts) && <input type="hidden" name="plan" value={serializedPlan} />}

      <FormField label="Concepto" htmlFor="name" error={errors.name} hint="Busca en la lista o escribe uno nuevo; los nuevos solo los ves tú.">
        <ConceptCombobox id="name" value={name} customConcepts={customConcepts} invalid={Boolean(errors.name)} onChange={setName} />
      </FormField>

      <ChoiceGroup legend="¿Cómo se paga?" name="mode" options={paymentModes} value={mode} onChange={setSelectedMode} />
      {!allowsPlan && <p className="!mt-1 text-xs text-slate-500">«En cuotas» aparece al elegir un préstamo o crédito.</p>}

      <div className="grid grid-cols-2 gap-3">
        <FormField
          label={isRecurring ? 'Monto mensual' : isPlan ? (isEditing ? 'Saldo que debo' : 'Total que debo') : 'Monto'}
          htmlFor="totalAmount"
          error={errors.totalAmount}
        >
          <MoneyInput id="totalAmount" name="totalAmount" required value={totalAmount} onChange={(event) => setTotalAmount(event.target.value)} aria-invalid={Boolean(errors.totalAmount)} />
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
          {hasMonthlyAmounts && (
            <MonthlyAmountsEditor
              rows={monthlyRows}
              placeholder={totalAmount}
              error={errors.plan}
              onChange={(key, value) => setMonthAmounts((amounts) => ({ ...amounts, [key]: value }))}
            />
          )}
          {isEditing && (
            <p className="text-xs text-slate-500">
              {hasMonthlyAmounts ? 'Los meses ya pagados no cambian.' : 'Los meses con un monto propio o ya pagados no cambian.'}
            </p>
          )}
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

      <div
        className={cn(
          'space-y-2',
          isEditing && 'sticky bottom-0 z-10 -mx-3 border-t border-slate-900/10 bg-surface/80 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md sm:-mx-4 sm:px-4 sm:pb-4',
        )}
      >
        <FormStatusMessage state={state} />
        {summary && (
          <p className="flex items-baseline justify-between gap-2 text-sm text-slate-500">
            <span>{summary.label} ({summary.months} {summary.months === 1 ? 'mes' : 'meses'})</span>
            <span className="text-lg font-bold tabular-nums text-slate-900">{formatCurrency(summary.amount)}</span>
          </p>
        )}
        <button
          type="submit"
          className="btn-primary w-full shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 active:scale-[0.98] disabled:shadow-none disabled:active:scale-100"
          disabled={isPending || exceedsBalance}
        >
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : isEditing ? <Save className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
          {isEditing ? 'Guardar cambios' : 'Agregar'}
        </button>
      </div>
    </form>
  );
}
