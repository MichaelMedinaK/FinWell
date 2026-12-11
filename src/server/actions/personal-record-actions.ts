'use server';

import { revalidatePath } from 'next/cache';
import type { FormState } from '@/lib/form-state';
import { parsePersonalDebtInput, parsePersonalDebtPaymentInput, parsePersonalNoteInput } from '@/lib/validation/personal-record-input';
import { requireUserId } from '@/server/auth/session';
import { isPersistenceError, PERSISTENCE_ERROR_MESSAGE } from '@/server/persistence-errors';
import {
  createPersonalDebt, createPersonalNote, deletePersonalDebt, deletePersonalNote,
  PersonalDebtPaymentError, registerPersonalDebtPayment, setPersonalDebtSettled, setPersonalNoteCompleted,
    updatePersonalDebt,
} from '@/server/services/personal-record-service';

export async function createPersonalDebtAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const result = parsePersonalDebtInput(Object.fromEntries(formData));
  if (!result.success) return { status: 'error', message: 'Revisa los campos marcados.', errors: result.errors };
  try {
    await createPersonalDebt(userId, result.data);
  } catch (error) {
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }
  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Compromiso guardado.' };
}

export async function updatePersonalDebtAction(id: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const result = parsePersonalDebtInput(Object.fromEntries(formData));
  if (!result.success) return { status: 'error', message: 'Revisa los campos marcados.', errors: result.errors };
  try {
    await updatePersonalDebt(userId, id, result.data);
  } catch (error) {
    if (error instanceof PersonalDebtPaymentError) return { status: 'error', message: error.message, errors: { amount: error.message } };
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }
  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Cambios guardados.' };
}

export async function createPersonalNoteAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const result = parsePersonalNoteInput(Object.fromEntries(formData));
  if (!result.success) return { status: 'error', message: 'Revisa los campos marcados.', errors: result.errors };
  try {
    await createPersonalNote(userId, result.data);
  } catch (error) {
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }
  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Nota guardada.' };
}

export async function registerPersonalDebtPaymentAction(id: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const result = parsePersonalDebtPaymentInput(Object.fromEntries(formData));
  if (!result.success) return { status: 'error', message: 'Revisa los campos marcados.', errors: result.errors };
  try {
    await registerPersonalDebtPayment(userId, id, result.data.amount);
  } catch (error) {
    if (error instanceof PersonalDebtPaymentError) return { status: 'error', message: error.message, errors: { amount: error.message } };
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }
  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Abono registrado.' };
}

export async function setPersonalDebtSettledAction(id: string, settled: boolean): Promise<void> {
  const userId = await requireUserId();
  await setPersonalDebtSettled(userId, id, settled);
  revalidatePath('/', 'layout');
}

export async function setPersonalNoteCompletedAction(id: string, completed: boolean): Promise<void> {
  const userId = await requireUserId();
  await setPersonalNoteCompleted(userId, id, completed);
  revalidatePath('/', 'layout');
}

export async function deletePersonalDebtAction(id: string): Promise<void> {
  const userId = await requireUserId();
  await deletePersonalDebt(userId, id);
  revalidatePath('/', 'layout');
}

export async function deletePersonalNoteAction(id: string): Promise<void> {
  const userId = await requireUserId();
  await deletePersonalNote(userId, id);
  revalidatePath('/', 'layout');
}