'use server';

import { revalidatePath } from 'next/cache';
import type { FormState, MoneyAccountFormState } from '@/lib/form-state';
import { parseAccountBalanceInput, parseMoneyAccountInput } from '@/lib/validation/money-account-input';
import { parseTransactionInput } from '@/lib/validation/transaction-input';
import { requireUserId } from '@/server/auth/session';
import { isPersistenceError, PERSISTENCE_ERROR_MESSAGE } from '@/server/persistence-errors';
import { createMoneyAccount, deleteMoneyAccount, updateAccountBalance } from '@/server/services/money-account-service';
import { createTransaction, deleteTransaction, InvalidReferenceError } from '@/server/services/transaction-service';
import { listTransactionSubtypes } from '@/server/services/transaction-subtype-service';

export async function createTransactionAction(_previousState: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const subtypes = await listTransactionSubtypes();
  const result = parseTransactionInput(Object.fromEntries(formData), subtypes);
  if (!result.success) {
    return { status: 'error', message: 'Revisa los campos marcados.', errors: result.errors };
  }

  try {
    await createTransaction(userId, result.data);
  } catch (error) {
    if (error instanceof InvalidReferenceError) return { status: 'error', message: error.message };
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }

  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Movimiento registrado.' };
}

export async function createMoneyAccountAction(_previousState: MoneyAccountFormState, formData: FormData): Promise<MoneyAccountFormState> {
  const userId = await requireUserId();
  const result = parseMoneyAccountInput(Object.fromEntries(formData));
  if (!result.success) {
    return { status: 'error', message: 'Revisa los campos marcados.', errors: result.errors };
  }

  let accountId: string;
  try {
    const account = await createMoneyAccount(userId, result.data);
    accountId = account.id;
  } catch (error) {
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }

  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Cuenta agregada.', accountId };
}

export async function updateMoneyAccountBalanceAction(accountId: string, _previousState: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const result = parseAccountBalanceInput(Object.fromEntries(formData));
  if (!result.success) {
    return { status: 'error', message: 'Revisa los campos marcados.', errors: result.errors };
  }

  try {
    const updated = await updateAccountBalance(userId, accountId, result.data.balance);
    if (!updated) return { status: 'error', message: 'No encontramos esa cuenta.' };
  } catch (error) {
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }

  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Saldo actualizado.' };
}

export async function deleteMoneyAccountAction(id: string): Promise<void> {
  const userId = await requireUserId();
  await deleteMoneyAccount(userId, id);
  revalidatePath('/', 'layout');
}

export async function deleteTransactionAction(id: string): Promise<void> {
  const userId = await requireUserId();
  await deleteTransaction(userId, id);
  revalidatePath('/', 'layout');
}
