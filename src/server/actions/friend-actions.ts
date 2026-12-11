'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { FormState } from '@/lib/form-state';
import { parseFriendRequestInput, parseSettlementInput, parseSharedExpenseInput } from '@/lib/validation/shared-expense-input';
import { requireUserId } from '@/server/auth/session';
import { isPersistenceError, PERSISTENCE_ERROR_MESSAGE } from '@/server/persistence-errors';
import {
  acceptFriendRequest, FriendshipError, removeFriendship, sendFriendRequest, setSharesSummary,
} from '@/server/services/friendship-service';
import {
  createSettlement, createSharedExpense, deleteSettlement, deleteSharedExpense,
} from '@/server/services/shared-expense-service';

const INVALID_FIELDS_MESSAGE = 'Revisa los campos marcados.';

export async function sendFriendRequestAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const result = parseFriendRequestInput(Object.fromEntries(formData));
  if (!result.success) return { status: 'error', message: INVALID_FIELDS_MESSAGE, errors: result.errors };
  try {
    await sendFriendRequest(userId, result.data.email);
  } catch (error) {
    if (error instanceof FriendshipError) return { status: 'error', message: error.message, errors: { email: error.message } };
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }
  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Listo. Si ese correo tiene una cuenta de FinWell, la persona recibirá tu solicitud.' };
}

export async function acceptFriendRequestAction(friendshipId: string): Promise<void> {
  const userId = await requireUserId();
  await acceptFriendRequest(userId, friendshipId);
  revalidatePath('/', 'layout');
}

export async function removeFriendshipAction(friendshipId: string): Promise<void> {
  const userId = await requireUserId();
  await removeFriendship(userId, friendshipId);
  revalidatePath('/', 'layout');
}

// Desde la página de la conexión: al terminarla esa página deja de existir, así que se vuelve a la lista.
export async function endFriendshipAction(friendshipId: string): Promise<void> {
  await removeFriendshipAction(friendshipId);
  redirect('/amigos');
}

export async function setSharesSummaryAction(friendshipId: string, shares: boolean): Promise<void> {
  const userId = await requireUserId();
  await setSharesSummary(userId, friendshipId, shares);
  revalidatePath('/', 'layout');
}

export async function createSharedExpenseAction(friendshipId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const result = parseSharedExpenseInput(Object.fromEntries(formData));
  if (!result.success) return { status: 'error', message: INVALID_FIELDS_MESSAGE, errors: result.errors };
  try {
    await createSharedExpense(userId, friendshipId, result.data);
  } catch (error) {
    if (error instanceof FriendshipError) return { status: 'error', message: error.message };
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }
  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Gasto en común guardado.' };
}

export async function createSettlementAction(friendshipId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const result = parseSettlementInput(Object.fromEntries(formData));
  if (!result.success) return { status: 'error', message: INVALID_FIELDS_MESSAGE, errors: result.errors };
  try {
    await createSettlement(userId, friendshipId, result.data);
  } catch (error) {
    if (error instanceof FriendshipError) return { status: 'error', message: error.message };
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }
  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Pago registrado.' };
}

export async function deleteSharedExpenseAction(id: string): Promise<void> {
  const userId = await requireUserId();
  await deleteSharedExpense(userId, id);
  revalidatePath('/', 'layout');
}

export async function deleteSettlementAction(id: string): Promise<void> {
  const userId = await requireUserId();
  await deleteSettlement(userId, id);
  revalidatePath('/', 'layout');
}
