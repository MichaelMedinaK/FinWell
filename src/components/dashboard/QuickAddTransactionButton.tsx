'use client';

import { Plus } from 'lucide-react';

// El formulario ya vive en el Resumen: el botón lleva hasta él para no duplicar campos con el mismo id.
export function QuickAddTransactionButton() {
  function goToForm() {
    const form = document.getElementById('registrar-movimiento');
    if (!form) return;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('amount')?.focus({ preventScroll: true });
  }

  return (
    <button
      type="button"
      onClick={goToForm}
      aria-label="Registrar movimiento"
      className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-900/30 transition hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 lg:hidden"
    >
      <Plus className="h-6 w-6" aria-hidden />
    </button>
  );
}
