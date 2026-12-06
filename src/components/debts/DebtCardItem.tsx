'use client';

import { X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { DebtWithDueInfo } from '@/domain/debt';
import { cn } from '@/lib/cn';
import { formatCurrency, formatDate } from '@/lib/format';
import { deleteDebtAction } from '@/server/actions/debt-actions';
import { DeleteButton } from '@/components/ui/DeleteButton';
import { DebtPaidButton } from './DebtPaidButton';
import { accentFor, DebtIdentity, DebtStatus, describeInstallmentAmount, describeInstallments } from './debt-presentation';
import { EditDebtButton } from './EditDebtButton';

interface DebtCardItemProps {
  debt: DebtWithDueInfo;
  customConcepts: readonly string[];
}

export function DebtCardItem({ debt, customConcepts }: DebtCardItemProps) {
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [isOpen, close]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Ver detalle de ${debt.name}`}
        className={cn('card block w-full space-y-2 border-l-4 !p-3 text-left transition hover:bg-slate-50', accentFor(debt), debt.paidAt && 'opacity-70')}
      >
        <div className="flex items-start justify-between gap-2">
          <DebtIdentity debt={debt} showInstallmentsHint />
          <DebtStatus debt={debt} />
        </div>
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-semibold tabular-nums text-slate-900">{formatCurrency(debt.totalAmount)}</span>
          <span className="text-xs text-slate-500">
            Vence <span className="font-medium text-slate-700">{formatDate(debt.dueDate)}</span>
          </span>
        </div>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label={`Detalle de ${debt.name}`}>
          <div className="card relative w-full max-w-md space-y-4">
            <button type="button" onClick={close} aria-label="Cerrar" className="absolute right-3 top-3 rounded-lg p-2 text-slate-500 hover:bg-slate-100">
              <X className="h-4 w-4" aria-hidden />
            </button>
            <div className="pr-10">
              <DebtIdentity debt={debt} />
            </div>
            <DebtStatus debt={debt} />
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Monto total</dt>
                <dd className="font-semibold tabular-nums text-slate-900">{formatCurrency(debt.totalAmount)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Vence</dt>
                <dd className="text-slate-700">{formatDate(debt.dueDate)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Cuotas restantes</dt>
                <dd className="tabular-nums text-slate-700">{describeInstallments(debt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Cuota aprox.</dt>
                <dd className="tabular-nums text-slate-700">{describeInstallmentAmount(debt)}</dd>
              </div>
            </dl>
            <div className="flex items-center gap-1 border-t border-slate-100 pt-3">
              <DebtPaidButton debtId={debt.id} isPaid={Boolean(debt.paidAt)} className="flex-1" />
              <EditDebtButton debt={debt} customConcepts={customConcepts} />
              <DeleteButton
                action={deleteDebtAction.bind(null, debt.id)}
                confirmMessage={`¿Eliminar "${debt.name}"? Esta acción no se puede deshacer.`}
                label={`Eliminar ${debt.name}`}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
