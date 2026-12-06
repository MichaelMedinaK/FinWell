'use client';

import { useCallback, useState } from 'react';
import { HandCoins, Plus, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { DebtForm } from './DebtForm';
import { PersonalRecordForm } from './PersonalRecordForm';

type Panel = 'debt' | 'receivable';

const ACTIONS = [
  { panel: 'debt', label: 'Ingresar deuda', icon: Plus },
  { panel: 'receivable', label: 'Ingresar cobro', icon: HandCoins },
] as const;

export function DebtActions({ customConcepts }: { customConcepts: readonly string[] }) {
  const [openPanel, setOpenPanel] = useState<Panel | null>(null);
  const closePanel = useCallback(() => setOpenPanel(null), []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {ACTIONS.map(({ panel, label, icon: Icon }) => {
          const isOpen = openPanel === panel;
          return (
            <button
              key={panel}
              type="button"
              aria-expanded={isOpen}
              aria-controls="debt-actions-panel"
              onClick={() => setOpenPanel(isOpen ? null : panel)}
              className={cn(panel === 'debt' ? 'btn-primary' : 'btn-secondary', 'px-3.5 py-2')}
            >
              {isOpen ? <X className="h-4 w-4" aria-hidden /> : <Icon className="h-4 w-4" aria-hidden />}
              {label}
            </button>
          );
        })}
      </div>

      {openPanel && (
        <div id="debt-actions-panel" className="max-w-xl">
          {openPanel === 'debt' ? (
            <DebtForm customConcepts={customConcepts} onSaved={closePanel} />
          ) : (
            <PersonalRecordForm kind="debt" defaultDirection="RECEIVABLE" embedded onSaved={closePanel} />
          )}
        </div>
      )}
    </div>
  );
}
