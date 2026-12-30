'use server';

import { revalidatePath } from 'next/cache';
import { parseMonthKey } from '@/domain/dates';
import type { AmountScope } from '@/domain/debt-schedule';
import type { FormState } from '@/lib/form-state';
import { parseDebtInput } from '@/lib/validation/debt-input';
import { parseMonthAmountInput } from '@/lib/validation/debt-month-input';
import { requireUserId } from '@/server/auth/session';
import { isPersistenceError, PERSISTENCE_ERROR_MESSAGE } from '@/server/persistence-errors';
import {
  createDebt,
  deleteDebt,
  findDebtType,
  setDebtEndMonth,
  setDebtMonthAmount,
  setDebtMonthPaid,
  setDebtPaid,
  updateDebt,
} from '@/server/services/debt-service';

export async function createDebtAction(_previousState: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const result = parseDebtInput(Object.fromEntries(formData));
  if (!result.success) {
    return { status: 'error', message: 'Revisa los campos marcados.', errors: result.errors };
  }

  try {
    await createDebt(userId, result.data);
  } catch (error) {
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }

  // Las alertas aparecen en el layout (badge) y en varias páginas, por eso se revalida todo el árbol.
  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Registro guardado correctamente.' };
}

export async function updateDebtAction(id: string, _previousState: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const result = parseDebtInput(Object.fromEntries(formData), await findDebtType(userId, id));
  if (!result.success) {
    return { status: 'error', message: 'Revisa los campos marcados.', errors: result.errors };
  }

  return persistChange(
    () => updateDebt(userId, id, result.data),
    'No se pudo guardar: el plan incluye un mes que ya está pagado.',
  );
}

async function persistChange(change: () => Promise<boolean>, rejectedMessage: string): Promise<FormState> {
  try {
    if (!(await change())) return { status: 'error', message: rejectedMessage };
  } catch (error) {
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }

  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Cambios guardados correctamente.' };
}

export async function setDebtMonthPaidAction(id: string, monthKey: string, paid: boolean): Promise<void> {
  const userId = await requireUserId();
  const month = parseMonthKey(String(monthKey));
  if (!month) return;
  await setDebtMonthPaid(userId, id, month, paid === true);
  revalidatePath('/', 'layout');
}

export async function setDebtMonthAmountAction(id: string, monthKey: string, amount: number, scope: AmountScope): Promise<FormState> {
  const userId = await requireUserId();
  const result = parseMonthAmountInput(monthKey, amount, scope);
  if (!result.success) return { status: 'error', message: Object.values(result.errors)[0] };
  return persistChange(() => setDebtMonthAmount(userId, id, result.data), 'Ese mes ya no se puede cambiar.');
}

export async function setDebtEndMonthAction(id: string, endMonthKey: string): Promise<FormState> {
  const userId = await requireUserId();
  const endMonth = endMonthKey === '' ? null : parseMonthKey(String(endMonthKey));
  if (endMonthKey !== '' && !endMonth) return { status: 'error', message: 'Selecciona un mes válido.' };
  return persistChange(() => setDebtEndMonth(userId, id, endMonth), 'No se pudo cambiar la repetición.');
}

export async function setDebtPaidAction(id: string, paid: boolean): Promise<void> {
  const userId = await requireUserId();
  await setDebtPaid(userId, id, paid);
  revalidatePath('/', 'layout');
}

export async function deleteDebtAction(id: string): Promise<void> {
  const userId = await requireUserId();
  await deleteDebt(userId, id);
  revalidatePath('/', 'layout');
}
