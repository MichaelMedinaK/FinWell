'use client';

import { Pencil, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DebtForm, type EditableDebt } from './DebtForm';

interface EditDebtButtonProps {
  debt: EditableDebt;
  customConcepts: readonly string[];
}

export function EditDebtButton({ debt, customConcepts }: EditDebtButtonProps) {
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
        aria-label={`Editar ${debt.name}`}
        title={`Editar ${debt.name}`}
        className="rounded-lg p-2 text-slate-400 transition hover:bg-sky-50 hover:text-sky-600"
      >
        <Pencil className="h-4 w-4" aria-hidden />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={`Editar ${debt.name}`}>
          <div className="relative my-auto w-full max-w-xl text-left">
            <button type="button" onClick={close} aria-label="Cerrar" className="absolute right-3 top-3 z-10 rounded-lg p-2 text-slate-500 hover:bg-slate-100">
              <X className="h-4 w-4" aria-hidden />
            </button>
            <DebtForm debt={debt} customConcepts={customConcepts} onSaved={close} />
          </div>
        </div>
      )}
    </>
  );
}
