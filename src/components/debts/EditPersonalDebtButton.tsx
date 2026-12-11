'use client';

import { Pencil, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PersonalRecordForm, type EditablePersonalDebt } from './PersonalRecordForm';

export function EditPersonalDebtButton({ debt }: { debt: EditablePersonalDebt }) {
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
        aria-label={`Editar ${debt.reference}`}
        title={`Editar ${debt.reference}`}
        className="rounded-lg p-2 text-slate-400 transition hover:bg-sky-50 hover:text-sky-600"
      >
        <Pencil className="h-4 w-4" aria-hidden />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={`Editar ${debt.reference}`}>
          <div className="relative my-auto w-full max-w-xl text-left">
            <button type="button" onClick={close} aria-label="Cerrar" className="absolute right-3 top-3 z-10 rounded-lg p-2 text-slate-500 hover:bg-slate-100">
              <X className="h-4 w-4" aria-hidden />
            </button>
            <PersonalRecordForm kind="debt" debt={debt} embedded onSaved={close} />
          </div>
        </div>
      )}
    </>
  );
}
