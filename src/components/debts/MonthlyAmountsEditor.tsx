import { formatCurrency, formatMonthYear, formatShortDate } from '@/lib/format';

export interface MonthlyAmountRow {
  key: string;
  month: Date;
  dueDate: Date;
  value: string;
  /** Monto que se guardará: el escrito o, si está vacío, el mensual. */
  amount: number;
}

interface MonthlyAmountsEditorProps {
  rows: readonly MonthlyAmountRow[];
  placeholder: string;
  error?: string;
  onChange: (key: string, value: string) => void;
}

export function MonthlyAmountsEditor({ rows, placeholder, error, onChange }: MonthlyAmountsEditorProps) {
  const total = rows.reduce((sum, row) => sum + row.amount, 0);

  return (
    <fieldset className="space-y-2">
      <legend className="form-label">Monto de cada mes</legend>
      <p className="text-xs text-slate-500">Cambia los meses con otro monto, como el resumen de la tarjeta. Los vacíos usan el monto mensual.</p>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-500">Elige la fecha y el último mes para ver los meses.</p>
      ) : (
        <>
          <ul className="max-h-72 divide-y divide-slate-200 overflow-y-auto rounded-xl border border-slate-200 bg-surface">
            {rows.map((row) => (
              <li key={row.key} className="flex items-center gap-2 py-1 pl-3 pr-1">
                <label htmlFor={`month-${row.key}`} className="min-w-0 flex-1">
                  <span className="block text-sm text-slate-900">{formatMonthYear(row.month)}</span>
                  <span className="block text-[11px] leading-4 text-slate-500">Vence {formatShortDate(row.dueDate)}</span>
                </label>
                <input
                  id={`month-${row.key}`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  className="form-input w-32 text-right"
                  placeholder={placeholder || '0'}
                  value={row.value}
                  onChange={(event) => onChange(row.key, event.target.value)}
                />
              </li>
            ))}
          </ul>
          <p className="flex justify-between gap-2 text-sm font-semibold tabular-nums text-slate-900">
            <span>Total ({rows.length} {rows.length === 1 ? 'mes' : 'meses'})</span>
            <span>{formatCurrency(total)}</span>
          </p>
        </>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </fieldset>
  );
}
