import { MoneyInput } from '@/components/ui/MoneyInput';
import { formatMonthYear, formatShortDate } from '@/lib/format';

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
  return (
    <fieldset className="space-y-2">
      <legend className="form-label">Monto de cada mes</legend>
      <p className="text-xs text-slate-500">Cambia los meses con otro monto, como el resumen de la tarjeta. Los vacíos usan el monto mensual.</p>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-500">Elige la fecha y el último mes para ver los meses.</p>
      ) : (
        <ul className="scrollbar-subtle max-h-72 divide-y divide-slate-900/5 overflow-y-auto rounded-xl border border-slate-900/5 bg-slate-900/[0.03]">
          {rows.map((row) => (
            <li key={row.key} className="flex items-center gap-2 py-1.5 pl-3 pr-1.5">
              <label htmlFor={`month-${row.key}`} className="min-w-0 flex-1">
                <span className="block text-sm text-slate-900">{formatMonthYear(row.month)}</span>
                <span className="block text-[11px] leading-4 text-slate-500">Vence {formatShortDate(row.dueDate)}</span>
              </label>
              <MoneyInput
                id={`month-${row.key}`}
                wrapperClassName="w-32"
                className="border-transparent bg-slate-900/5 text-right shadow-none"
                placeholder={placeholder || '0'}
                value={row.value}
                onChange={(event) => onChange(row.key, event.target.value)}
              />
            </li>
          ))}
        </ul>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </fieldset>
  );
}
