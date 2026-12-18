'use client';

import { CreditCard, Landmark, Pencil, X } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { getDebtTypeLabel, isRecurringDebt, usesInstallments, type DebtWithDueInfo } from '@/domain/debt';
import { formatCurrency, formatDate, formatShortDate } from '@/lib/format';
import { deleteDebtAction } from '@/server/actions/debt-actions';
import { DeleteButton } from '@/components/ui/DeleteButton';
import { DebtPaidButton } from './DebtPaidButton';
import { DebtForm } from './DebtForm';
import { DebtStatus, describeInstallmentAmount, describeInstallments } from './debt-presentation';

export function DebtCardItem({ debt, customConcepts }: { debt: DebtWithDueInfo; customConcepts: readonly string[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState<'detail' | 'edit' | null>(null);
  const close = useCallback(() => dialogRef.current?.close(), []);
  const isPaid = Boolean(debt.paidAt);
  const isCard = debt.type === 'CREDIT_CARD';
  const hasInstallments = usesInstallments(debt.type);
  const Icon = isCard ? CreditCard : Landmark;
  const typeLabel = getDebtTypeLabel(debt.type);
  const shortType = isCard ? 'Tarjeta' : debt.type === 'INSTALLMENT_PURCHASE' ? 'Compra' : isRecurringDebt(debt.type) ? 'Mensual' : typeLabel;
  const amount = formatCurrency(debt.totalAmount);
  const shortDate = formatShortDate(debt.dueDate);
  const installments = `${debt.remainingInstallments} ${debt.remainingInstallments === 1 ? 'cuota' : 'cuotas'}`;
  const label = `Detalle de ${debt.name}`;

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
          <span className="block truncate text-[11px] leading-4 text-slate-500 md:text-xs" title={`${typeLabel} · Vence ${formatDate(debt.dueDate)}${hasInstallments ? ` · ${installments} restantes` : ''}`}>
            <span className="md:hidden">{shortType} · Vence {shortDate}</span>
            <span className="hidden md:inline">{typeLabel} · Vence {shortDate}</span>
            {hasInstallments && ` · ${installments}`}
          </span>
        </span>
        <span className="flex min-w-0 max-w-[43%] flex-col items-end">
          <span className="max-w-full truncate text-sm font-bold tabular-nums text-slate-900" title={amount}>{amount}</span>
          <DebtStatus debt={debt} compact />
        </span>
      </button>
      {!isPaid && <DebtPaidButton debtId={debt.id} isPaid={false} iconOnly />}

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
        className="debt-dialog fixed inset-x-0 bottom-0 top-auto m-0 h-fit max-h-[90dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border border-slate-200 bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-slate-900 shadow-xl backdrop:bg-black/50 sm:inset-0 sm:m-auto sm:w-11/12 sm:max-w-lg sm:rounded-2xl sm:p-4"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="min-w-0 break-words font-semibold">{view === 'edit' ? debt.name : label}</h3>
          <button ref={closeRef} type="button" onClick={close} aria-label="Cerrar" className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        {view === 'edit' && <DebtForm debt={debt} customConcepts={customConcepts} onSaved={close} />}
        {view === 'detail' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
              <span>{typeLabel}</span>
              <DebtStatus debt={debt} />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Monto total</dt>
                <dd className="break-words font-semibold tabular-nums">{amount}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Vencimiento</dt>
                <dd>{formatDate(debt.dueDate)}</dd>
              </div>
              {(hasInstallments || isRecurringDebt(debt.type)) && (
                <>
                  <div>
                    <dt className="text-xs text-slate-500">{hasInstallments ? 'Cuotas restantes' : 'Frecuencia'}</dt>
                    <dd>{describeInstallments(debt)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{hasInstallments ? 'Cuota aproximada' : 'Monto mensual'}</dt>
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
            <DebtPaidButton debtId={debt.id} isPaid={isPaid} />
          </div>
        )}
      </dialog>
    </div>
  );
}
