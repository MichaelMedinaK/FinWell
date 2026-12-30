'use client';

import { CreditCard, Landmark, Pencil, X } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { toMonthKey } from '@/domain/dates';
import { getDebtTypeLabel, isRecurringDebt, usesInstallments } from '@/domain/debt';
import { isCardDebt } from '@/domain/debt-concept';
import type { DebtView } from '@/domain/debt-schedule';
import type { MonthlyDebtPayment } from '@/domain/financial-health';
import { formatCurrency, formatDate, formatMonthYear, formatShortDate } from '@/lib/format';
import { deleteDebtAction } from '@/server/actions/debt-actions';
import { DeleteButton } from '@/components/ui/DeleteButton';
import { DebtPaidButton } from './DebtPaidButton';
import { DebtForm } from './DebtForm';
import { DebtSchedule } from './DebtSchedule';
import { DebtStatus, describeInstallmentAmount, describeInstallments } from './debt-presentation';

interface DebtCardItemProps {
  debt: DebtView;
  /** Pago del mes que muestra la fila (el detalle sigue mostrando la deuda completa); sin él, la deuda no tiene mes asignado. */
  payment?: MonthlyDebtPayment<DebtView>;
  customConcepts: readonly string[];
}

export function DebtCardItem({ debt, payment, customConcepts }: DebtCardItemProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState<'detail' | 'edit' | null>(null);
  const close = useCallback(() => dialogRef.current?.close(), []);
  const isPaid = Boolean(debt.paidAt);
  const isCard = isCardDebt(debt);
  const isRecurring = isRecurringDebt(debt.type);
  const hasInstallments = usesInstallments(debt.type);
  const hasSchedule = hasInstallments || isRecurring;
  const Icon = isCard ? CreditCard : Landmark;
  const typeLabel = getDebtTypeLabel(debt.type);
  const shortType = isCard ? 'Tarjeta' : debt.type === 'INSTALLMENT_PURCHASE' ? 'Cuotas' : isRecurring ? 'Mensual' : typeLabel;
  const amount = formatCurrency(debt.totalAmount);
  const label = `Detalle de ${debt.name}`;
  const rowDebt = payment
    ? {
        ...debt,
        dueDate: payment.dueDate,
        daysUntilDue: payment.daysUntilDue,
        status: payment.status,
        nextAmount: payment.amount,
        paidAt: payment.isPaid ? (debt.paidAt ?? payment.dueDate) : null,
      }
    : debt;
  const rowAmount = payment ? formatCurrency(payment.amount) : amount;
  const shortDate = formatShortDate(rowDebt.dueDate);
  let rowDetail: string | null = null;
  if (payment) {
    if (hasInstallments && !payment.isPaid) rowDetail = payment.installmentsAfter === 0 ? 'última cuota' : `quedan ${payment.installmentsAfter}`;
  } else {
    rowDetail = `${formatCurrency(debt.unplanned)} sin planificar`;
  }

  // El ✓ paga el mes de la fila; sin mes asignado, salda toda la deuda.
  let rowCheck = <span className="w-9 shrink-0" aria-hidden />;
  if (!payment?.isPaid) {
    rowCheck = payment && hasSchedule
      ? <DebtPaidButton debtId={debt.id} isPaid={false} iconOnly monthKey={toMonthKey(payment.month)} monthLabel={formatMonthYear(payment.month)} />
      : <DebtPaidButton debtId={debt.id} isPaid={false} iconOnly />;
  }

  return (
    <div className="flex items-center gap-1 px-2 md:gap-2 md:px-3">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Ver detalle de ${debt.name}`}
        onClick={() => {
          setView('detail');
          dialogRef.current?.showModal();
        }}
        className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg py-1.5 text-left hover:bg-slate-50 focus-visible:outline-emerald-500 md:gap-3"
      >
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700 md:h-8 md:w-8">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-900" title={debt.name}>{debt.name}</span>
          <span className="block truncate text-[11px] leading-4 text-slate-500 md:text-xs" title={`${typeLabel} · Vence ${formatDate(rowDebt.dueDate)}${rowDetail ? ` · ${rowDetail}` : ''}`}>
            <span className="md:hidden">{shortType} · Vence {shortDate}</span>
            <span className="hidden md:inline">{typeLabel} · Vence {shortDate}</span>
            {rowDetail && ` · ${rowDetail}`}
          </span>
        </span>
        <span className="flex min-w-0 max-w-[43%] flex-col items-end">
          <span className="max-w-full truncate text-sm font-bold tabular-nums text-slate-900" title={rowAmount}>{rowAmount}</span>
          <DebtStatus debt={rowDebt} compact />
        </span>
      </button>
      {rowCheck}

      <dialog
        ref={dialogRef}
        aria-label={view === 'edit' ? `Editar ${debt.name}` : label}
        onClose={() => setView(null)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !event.defaultPrevented) {
            event.preventDefault();
            close();
          }
        }}
        className="debt-dialog scrollbar-subtle fixed inset-x-0 bottom-0 top-auto m-0 h-fit max-h-[90dvh] w-full max-w-none scroll-pb-36 overflow-y-auto overscroll-contain rounded-t-2xl border border-slate-900/10 bg-surface/85 p-0 text-slate-900 shadow-2xl shadow-black/50 backdrop-blur-xl backdrop:bg-black/50 sm:inset-0 sm:m-auto sm:w-11/12 sm:max-w-lg sm:rounded-2xl"
      >
        <div className="flex items-center justify-between gap-2 px-3 pb-2 pt-3 sm:px-4 sm:pt-4">
          <div className="min-w-0">
            {view === 'edit' && <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Editar deuda</p>}
            <h3 className="break-words font-semibold">{view === 'edit' ? debt.name : label}</h3>
          </div>
          <button ref={closeRef} type="button" onClick={close} aria-label="Cerrar" className="shrink-0 rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-900/5">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        {view === 'edit' && <DebtForm debt={debt} customConcepts={customConcepts} onSaved={close} />}
        {view === 'detail' && (
          <div className="space-y-3 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
              <span>{typeLabel}</span>
              <DebtStatus debt={debt} />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">{isRecurring ? 'Monto mensual' : hasInstallments ? 'Saldo pendiente' : 'Monto total'}</dt>
                <dd className="break-words font-semibold tabular-nums">{amount}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{hasSchedule ? 'Próximo vencimiento' : 'Vencimiento'}</dt>
                <dd>{hasSchedule && debt.nextAmount === null ? '—' : formatDate(debt.dueDate)}</dd>
              </div>
              {hasSchedule && (
                <>
                  <div>
                    <dt className="text-xs text-slate-500">{hasInstallments ? 'Cuotas restantes' : 'Frecuencia'}</dt>
                    <dd>{describeInstallments(debt)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Próximo pago</dt>
                    <dd>{describeInstallmentAmount(debt)}</dd>
                  </div>
                </>
              )}
            </dl>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2">
              <button
                type="button"
                onClick={() => {
                  closeRef.current?.focus();
                  setView('edit');
                }}
                className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
              >
                <Pencil className="h-4 w-4" aria-hidden /> Editar
              </button>
              <DeleteButton action={deleteDebtAction.bind(null, debt.id)} confirmMessage={`¿Eliminar "${debt.name}"? Esta acción no se puede deshacer.`} label={`Eliminar ${debt.name}`} />
            </div>
            {hasSchedule && <DebtSchedule debt={debt} onEditPlan={() => setView('edit')} />}
            {/* Un gasto mensual se paga mes a mes y se termina desde "Se repite hasta". Una deuda sin saldo se reabre editando su total. */}
            {(isPaid ? debt.totalAmount > 0 : !isRecurring) && <DebtPaidButton debtId={debt.id} isPaid={isPaid} />}
          </div>
        )}
      </dialog>
    </div>
  );
}
