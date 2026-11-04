'use client';

import { Plus, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { DebtForm } from './DebtForm';

export function DebtFormToggle() {
  const [isOpen, setIsOpen] = useState(false);
  const closeForm = useCallback(() => setIsOpen(false), []);

  return (
    <div className="space-y-3">
      <button
        type="button"
        className="btn-primary w-full lg:hidden"
        aria-expanded={isOpen}
        aria-controls="debt-form-panel"
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? <X className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
        {isOpen ? 'Cerrar formulario' : 'Cargar deuda'}
      </button>

      <div id="debt-form-panel" className={isOpen ? 'block' : 'hidden lg:block'}>
        <DebtForm onSaved={closeForm} />
      </div>
    </div>
  );
}
