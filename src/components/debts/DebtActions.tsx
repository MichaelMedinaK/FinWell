'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Plus, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { DebtForm } from './DebtForm';
import { PersonalRecordForm } from './PersonalRecordForm';

type Panel = 'debt' | 'receivable';

const ACTIONS = [
  { panel: 'debt', label: 'Deuda' },
  { panel: 'receivable', label: 'Cobro' },
] as const;

export function DebtActions({ customConcepts, children }: { customConcepts: readonly string[]; children?: ReactNode }) {
  const [openPanel, setOpenPanel] = useState<Panel | null>(null);
  const closePanel = useCallback(() => setOpenPanel(null), []);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 md:justify-start md:gap-4">
        <h1 className="sr-only text-2xl font-bold tracking-tight text-slate-900 md:not-sr-only">Deudas</h1>
        <div className="flex gap-2">
          {ACTIONS.map(({ panel, label }) => {
            const isOpen = openPanel === panel;
            const Icon = isOpen ? X : Plus;
            return (
              <button
                key={panel}
                type="button"
                aria-expanded={isOpen}
                aria-controls={isOpen ? 'debt-actions-panel' : undefined}
                aria-label={`Ingresar ${label.toLowerCase()}`}
                onClick={() => setOpenPanel(isOpen ? null : panel)}
                className={cn(panel === 'debt' ? 'btn-primary' : 'btn-secondary', 'min-h-9 gap-1 px-2.5 py-1')}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
        {children && <div className="ml-auto">{children}</div>}
      </div>

      {openPanel && (
        <div id="debt-actions-panel" className="max-w-xl">
          {openPanel === 'debt' ? (
            <DebtForm customConcepts={customConcepts} onSaved={closePanel} />
          ) : (
            <PersonalRecordForm kind="debt" embedded onSaved={closePanel} />
          )}
        </div>
      )}
    </div>
  );
}
