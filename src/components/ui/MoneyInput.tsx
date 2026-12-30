import type { InputHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { CURRENCY_SYMBOL } from '@/lib/format';

interface MoneyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'style'> {
  wrapperClassName?: string;
}

export function MoneyInput({ className, wrapperClassName, ...props }: MoneyInputProps) {
  return (
    <div className={cn('relative', wrapperClassName)}>
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400" aria-hidden>
        {CURRENCY_SYMBOL}
      </span>
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step="any"
        className={cn('form-input no-spinner tabular-nums', className)}
        // El símbolo depende de la moneda configurada y puede ocupar más de un carácter.
        style={{ paddingLeft: `calc(${CURRENCY_SYMBOL.length}ch + 1.25rem)` }}
        {...props}
      />
    </div>
  );
}
