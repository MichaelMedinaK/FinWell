'use client';

import { ArrowDownLeft, ArrowUpRight, Check, Loader2, Plus } from 'lucide-react';
import { useActionState, useEffect, useRef, useState } from 'react';
import { DEBT_PAYMENT_SUBTYPE, findSubtypeOption, isInformationalExpense, TRANSACTION_TYPE_LABELS, TRANSACTION_TYPES, type TransactionSubtypeOption, type TransactionType } from '@/domain/transaction';
import { cn } from '@/lib/cn';
import { INITIAL_FORM_STATE } from '@/lib/form-state';
import { formatCurrency } from '@/lib/format';
import { createTransactionAction } from '@/server/actions/transaction-actions';
import { FormField } from '@/components/ui/FormField';
import { FormStatusMessage } from '@/components/ui/FormStatusMessage';
import { useResettableFormSubmit } from '@/components/ui/useResettableFormSubmit';

export interface AccountOption {
  id: string;
  name: string;
  currency: string;
}

export interface DebtOption {
  id: string;
  name: string;
  installmentAmount: number;
}

interface TransactionFormProps {
  defaultDate: string;
  accounts: readonly AccountOption[];
  accountId: string;
  debts: readonly DebtOption[];
  subtypes: readonly TransactionSubtypeOption[];
  hidden?: boolean;
  onAccountChange: (accountId: string) => void;
  onSaved?: () => void;
  onCreateAccount?: () => void;
}

export function TransactionForm({ defaultDate, accounts, accountId, debts, subtypes, hidden = false, onAccountChange, onSaved, onCreateAccount }: TransactionFormProps) {
  const [state, formAction, isPending] = useActionState(createTransactionAction, INITIAL_FORM_STATE);
  const { formRef, handleSubmit } = useResettableFormSubmit(state, formAction);
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const firstSubtypeOf = (target: TransactionType) => subtypes.find((option) => option.type === target)?.code ?? '';
  const [subtype, setSubtype] = useState<string>(() => firstSubtypeOf('EXPENSE'));
  const [debtId, setDebtId] = useState('');
  const [formVersion, setFormVersion] = useState(0);
  const accountSelectRef = useRef<HTMLSelectElement>(null);
  const restoreAccountFocus = useRef(false);
  const errors = state.errors ?? {};

  useEffect(() => {
    if (!hidden && restoreAccountFocus.current) accountSelectRef.current?.focus();
    restoreAccountFocus.current = hidden;
  }, [hidden]);

  // Remontar el formulario tras guardar evita que el reset del DOM desincronice los campos controlados.
  useEffect(() => {
    if (state.status !== 'success') return;
    setType('EXPENSE');
    setSubtype(firstSubtypeOf('EXPENSE'));
    setDebtId('');
    setFormVersion((version) => version + 1);
    onSaved?.();
  }, [state, onSaved]);

  const isDebtPayment = type === 'EXPENSE' && subtype === DEBT_PAYMENT_SUBTYPE;
  const isInformational = isInformationalExpense(type, subtype);
  const selectedDebt = debts.find((debt) => debt.id === debtId);
  const typeOptions = subtypes.filter((option) => option.type === type);
  // Opciones como "Sueldo" no necesitan descripción: se oculta el campo y se guarda el nombre de la opción.
  const showsDescription = findSubtypeOption(subtypes, type, subtype)?.requiresDescription ?? true;
  const descriptionLabel = isDebtPayment ? 'Nota' : type === 'INCOME' ? 'Detalle' : 'Descripción';
  const descriptionHint = isDebtPayment || type === 'INCOME' ? 'Opcional' : undefined;
  const descriptionExample = isDebtPayment ? 'Ej: Cuota de mayo' : type === 'INCOME' ? 'Ej: Ana me devolvió un préstamo' : 'Ej: Supermercado';

  function changeType(nextType: TransactionType) {
    setType(nextType);
    setSubtype(firstSubtypeOf(nextType));
    setDebtId('');
  }

  return (
    <form id="registrar-movimiento" data-tour="register" key={formVersion} ref={formRef} onSubmit={handleSubmit} className="card space-y-4" hidden={hidden} noValidate>
      <h2 className="font-semibold text-slate-900">Registrar movimiento</h2>

      <fieldset>
        <legend className="form-label">Tipo</legend>
        <div className="grid grid-cols-2 gap-2">
          {TRANSACTION_TYPES.map((option) => {
            const isIncome = option === 'INCOME';
            const Icon = isIncome ? ArrowDownLeft : ArrowUpRight;
            return (
              <label key={option} className="cursor-pointer">
                <input type="radio" name="type" value={option} checked={type === option} onChange={() => changeType(option)} className="peer sr-only" />
                <span className={cn(
                  'flex items-center justify-center gap-1.5 rounded-xl border border-slate-400 bg-surface py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 peer-checked:font-semibold peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface',
                  isIncome
                    ? 'peer-checked:border-emerald-700 peer-checked:bg-emerald-100 peer-checked:text-emerald-800'
                    : 'peer-checked:border-rose-700 peer-checked:bg-rose-100 peer-checked:text-rose-800',
                )}>
                  <Icon className="h-4 w-4" aria-hidden />
                  {TRANSACTION_TYPE_LABELS[option]}
                  <Check className={cn('h-3.5 w-3.5', type !== option && 'invisible')} aria-hidden />
                </span>
              </label>
            );
          })}
        </div>
        {errors.type && <p className="form-error">{errors.type}</p>}
      </fieldset>

      <FormField label={type === 'EXPENSE' ? 'Categoría del gasto' : 'Categoría del ingreso'} htmlFor="subtype" error={errors.subtype}>
        <select id="subtype" name="subtype" className="form-input" value={subtype} onChange={(event) => setSubtype(event.target.value)}>
          {typeOptions.map((option) => (
            <option key={option.code} value={option.code}>
              {option.label}
            </option>
          ))}
        </select>
      </FormField>

      {isDebtPayment && (
        <FormField
          label="Deuda o tarjeta que pagas"
          htmlFor="debtId"
          error={errors.debtId}
          hint={debts.length === 0 ? 'Aún no tienes deudas agendadas: agrégalas en la sección Deudas.' : selectedDebt ? `Cuota aproximada: ${formatCurrency(selectedDebt.installmentAmount)}` : undefined}
        >
          <select id="debtId" name="debtId" className="form-input" value={debtId} onChange={(event) => setDebtId(event.target.value)} aria-invalid={Boolean(errors.debtId)}>
            <option value="">Selecciona…</option>
            {debts.map((debt) => (
              <option key={debt.id} value={debt.id}>
                {debt.name}
              </option>
            ))}
          </select>
        </FormField>
      )}

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Monto" htmlFor="amount" error={errors.amount}>
          <input id="amount" name="amount" type="number" inputMode="decimal" min="0" step="any" className="form-input" required aria-invalid={Boolean(errors.amount)} />
        </FormField>
        <FormField label="Fecha" htmlFor="date" error={errors.date}>
          <input id="date" name="date" type="date" defaultValue={defaultDate} className="form-input" required aria-invalid={Boolean(errors.date)} />
        </FormField>
      </div>

      {!isInformational && (
      <FormField label={type === 'EXPENSE' ? '¿Desde qué cuenta?' : '¿A qué cuenta entra?'} htmlFor="accountId" error={errors.accountId} hint={
          <>
            {accounts.length === 0 ? 'Opcional. Aún no tienes cuentas. ' : 'Opcional. '}
            {onCreateAccount ? (
              <button type="button" onClick={onCreateAccount} disabled={isPending} className="font-medium text-emerald-700 underline disabled:opacity-60">
                Crear cuenta nueva
              </button>
            ) : (
              <a href="#mis-cuentas" className="font-medium text-emerald-700 underline">
                Crear cuenta nueva
              </a>
            )}
          </>
        }
      >
        <select id="accountId" name="accountId" ref={accountSelectRef} className="form-input" value={accountId} onChange={(event) => onAccountChange(event.target.value)}>
          <option value="">Sin cuenta</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name} ({account.currency})
            </option>
          ))}
        </select>
      </FormField>
      )}

      {isInformational && (
        <p className="rounded-xl bg-slate-100 p-3 text-xs text-slate-700">
          Los gastos hormiga son solo un registro: suman a tus salidas del mes, pero no descuentan saldo de ninguna cuenta.
        </p>
      )}

      {(showsDescription || isDebtPayment) && (
        <FormField label={descriptionLabel} htmlFor="description" error={errors.description} hint={descriptionHint}>
          <input id="description" name="description" type="text" maxLength={120} placeholder={descriptionExample} className="form-input" aria-invalid={Boolean(errors.description)} />
        </FormField>
      )}

      <FormStatusMessage state={state} />

      <button type="submit" className="btn-primary w-full" disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
        Registrar
      </button>
    </form>
  );
}
