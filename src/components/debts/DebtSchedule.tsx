'use client';

import { Loader2, Pencil } from 'lucide-react';
import { useState, useTransition } from 'react';
import { monthsBetween, startOfMonthOffset, toMonthKey, today } from '@/domain/dates';
import { isRecurringDebt } from '@/domain/debt';
import { listPendingInstallments, monthStart, type AmountScope, type DebtView } from '@/domain/debt-schedule';
import { formatCurrency, formatMonthYear, formatShortDate } from '@/lib/format';
import { setDebtEndMonthAction, setDebtMonthAmountAction } from '@/server/actions/debt-actions';
import { DebtPaidButton } from './DebtPaidButton';

const RECURRING_PREVIEW_MONTHS = 6;
const PAID_PREVIEW_MONTHS = 6;
const END_MONTH_OPTIONS = 24;

function MonthAmountEditor({ debtId, monthKey, amount, onClose }: { debtId: string; monthKey: string; amount: number; onClose: () => void }) {
  const [draft, setDraft] = useState(String(amount));
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function save(scope: AmountScope) {
    startTransition(async () => {
      const result = await setDebtMonthAmountAction(debtId, monthKey, Number(draft), scope);
      if (result.status === 'success') onClose();
      else setError(result.message);
    });
  }

  return (
    <div className="space-y-2 pb-2">
      <label htmlFor={`amount-${monthKey}`} className="sr-only">Nuevo monto</label>
      <input id={`amount-${monthKey}`} type="number" inputMode="decimal" min="0" step="any" autoFocus className="form-input" value={draft} onChange={(event) => setDraft(event.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-primary px-2" disabled={isPending} onClick={() => save('single')}>Solo este mes</button>
        <button type="button" className="btn-secondary px-2" disabled={isPending} onClick={() => save('forward')}>De este mes en adelante</button>
      </div>
      <button type="button" className="w-full text-sm text-slate-500 underline" onClick={onClose}>Cancelar</button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}

function RepetitionForm({ debt, firstMonth }: { debt: DebtView; firstMonth: Date | undefined }) {
  const savedValue = debt.endMonth ? toMonthKey(debt.endMonth) : '';
  const [value, setValue] = useState(savedValue);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const start = monthStart(firstMonth ?? debt.dueDate);
  const stopNow = startOfMonthOffset(start, -1);
  const months = Array.from({ length: END_MONTH_OPTIONS }, (_, index) => startOfMonthOffset(start, index));
  const saved = debt.endMonth;
  if (saved && toMonthKey(saved) !== toMonthKey(stopNow) && (monthsBetween(start, saved) < 0 || monthsBetween(start, saved) >= END_MONTH_OPTIONS)) {
    months.unshift(saved);
  }

  function save() {
    startTransition(async () => {
      const result = await setDebtEndMonthAction(debt.id, value);
      setError(result.status === 'error' ? result.message : undefined);
    });
  }

  return (
    <div>
      <label htmlFor={`repeat-${debt.id}`} className="form-label">Se repite hasta</label>
      <div className="flex gap-2">
        <select id={`repeat-${debt.id}`} className="form-input min-w-0 flex-1" value={value} onChange={(event) => setValue(event.target.value)}>
          <option value="">Sin fecha de fin</option>
          <option value={toMonthKey(stopNow)}>No pagar más</option>
          {months.map((month) => (
            <option key={toMonthKey(month)} value={toMonthKey(month)}>{formatMonthYear(month)}</option>
          ))}
        </select>
        <button type="button" className="btn-secondary" disabled={isPending || (value === savedValue && !debt.paidAt)} onClick={save}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : 'Guardar'}
        </button>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {debt.paidAt
          ? 'Está marcada como pagada. Guarda con los meses que faltan para que vuelva a contar.'
          : 'Cortar la repetición conserva los meses anteriores.'}
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}

export function DebtSchedule({ debt, onEditPlan }: { debt: DebtView; onEditPlan: () => void }) {
  const [editingMonth, setEditingMonth] = useState<string | null>(null);
  const isRecurring = isRecurringDebt(debt.type);
  const installments = listPendingInstallments(debt, today());
  const pending = isRecurring && !debt.endMonth ? installments.slice(0, RECURRING_PREVIEW_MONTHS) : installments;
  const paid = (debt.months ?? [])
    .filter((row) => row.paidAt)
    .sort((first, second) => first.month.getTime() - second.month.getTime())
    .slice(-PAID_PREVIEW_MONTHS);

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold">Pagos mes a mes</h4>
      {paid.length + pending.length > 0 ? (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
          {paid.map((row) => (
            <li key={toMonthKey(row.month)} className="flex items-center gap-2 py-1 pl-3 pr-1 text-sm text-slate-500">
              <span className="min-w-0 flex-1">{formatMonthYear(row.month)}</span>
              <span className="tabular-nums">{formatCurrency(row.paidAmount)} · pagado</span>
              {row.checkedAmount > 0
                ? <DebtPaidButton debtId={debt.id} isPaid iconOnly monthKey={toMonthKey(row.month)} monthLabel={formatMonthYear(row.month)} />
                : <span className="h-10 w-9 shrink-0" aria-hidden />}
            </li>
          ))}
          {pending.map(({ month, dueDate, amount }) => {
            const key = toMonthKey(month);
            return (
              <li key={key} className="pl-3 pr-1">
                <div className="flex items-center gap-2 py-1">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-slate-900">{formatMonthYear(month)}</span>
                    <span className="block text-[11px] leading-4 text-slate-500">Vence {formatShortDate(dueDate)}</span>
                  </span>
                  {isRecurring ? (
                    <button
                      type="button"
                      aria-label={`Cambiar el monto de ${formatMonthYear(month)}`}
                      aria-expanded={editingMonth === key}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold tabular-nums hover:bg-slate-100"
                      onClick={() => setEditingMonth(editingMonth === key ? null : key)}
                    >
                      {formatCurrency(amount)}
                      <Pencil className="h-3.5 w-3.5 text-emerald-700" aria-hidden />
                    </button>
                  ) : (
                    <span className="px-2 text-sm font-semibold tabular-nums">{formatCurrency(amount)}</span>
                  )}
                  <DebtPaidButton debtId={debt.id} isPaid={false} iconOnly monthKey={key} monthLabel={formatMonthYear(month)} />
                </div>
                {editingMonth === key && <MonthAmountEditor debtId={debt.id} monthKey={key} amount={amount} onClose={() => setEditingMonth(null)} />}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">No quedan meses pendientes.</p>
      )}

      {isRecurring ? (
        <RepetitionForm key={debt.endMonth ? toMonthKey(debt.endMonth) : 'forever'} debt={debt} firstMonth={installments[0]?.month} />
      ) : (
        !debt.paidAt && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-500">
              {debt.unplanned > 0 ? <span className="font-medium text-amber-800">Sin planificar: {formatCurrency(debt.unplanned)}</span> : 'Todo el saldo está planificado.'}
            </p>
            <button type="button" className="btn-secondary px-3 py-1.5" onClick={onEditPlan}>
              {debt.unplanned > 0 ? 'Completar plan' : 'Editar plan'}
            </button>
          </div>
        )
      )}
    </div>
  );
}
