'use server';

import { revalidatePath } from 'next/cache';
import { isTransactionType } from '@/domain/transaction';
import { isUserRole } from '@/domain/user-role';
import type { FormState } from '@/lib/form-state';
import { parseTransactionSubtypeInput } from '@/lib/validation/transaction-subtype-input';
import { requireAdminId } from '@/server/auth/session';
import { isPersistenceError, PERSISTENCE_ERROR_MESSAGE } from '@/server/persistence-errors';
import {
  createTransactionSubtype,
  deleteTransactionSubtype,
  setTransactionSubtypeActive,
  SubtypeRuleError,
  updateTransactionSubtype,
} from '@/server/services/transaction-subtype-service';
import { updateUserRole } from '@/server/services/user-service';

async function runSubtypeChange(change: () => Promise<void>, successMessage: string): Promise<FormState> {
  try {
    await change();
  } catch (error) {
    if (error instanceof SubtypeRuleError) return { status: 'error', message: error.message };
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }
  // Las opciones se usan en el formulario de movimientos, que vive en varias páginas.
  revalidatePath('/', 'layout');
  return { status: 'success', message: successMessage };
}

export async function createTransactionSubtypeAction(type: string, _previousState: FormState, formData: FormData): Promise<FormState> {
  await requireAdminId();
  if (!isTransactionType(type)) return { status: 'error', message: 'Tipo de movimiento inválido.' };
  const result = parseTransactionSubtypeInput(Object.fromEntries(formData));
  if (!result.success) return { status: 'error', message: 'Revisa los campos marcados.', errors: result.errors };
  return runSubtypeChange(() => createTransactionSubtype(type, result.data), 'Opción agregada.');
}

export async function updateTransactionSubtypeAction(id: string, _previousState: FormState, formData: FormData): Promise<FormState> {
  await requireAdminId();
  const result = parseTransactionSubtypeInput(Object.fromEntries(formData));
  if (!result.success) return { status: 'error', message: 'Revisa los campos marcados.', errors: result.errors };
  return runSubtypeChange(() => updateTransactionSubtype(id, result.data), 'Cambios guardados.');
}

export async function setTransactionSubtypeActiveAction(id: string, active: boolean): Promise<FormState> {
  await requireAdminId();
  return runSubtypeChange(() => setTransactionSubtypeActive(id, active), active ? 'Opción activada.' : 'Opción desactivada.');
}

export async function deleteTransactionSubtypeAction(id: string): Promise<FormState> {
  await requireAdminId();
  return runSubtypeChange(() => deleteTransactionSubtype(id), 'Opción eliminada.');
}

export async function setUserRoleAction(userId: string, role: string): Promise<FormState> {
  const adminId = await requireAdminId();
  if (!isUserRole(role)) return { status: 'error', message: 'Rol inválido.' };
  // Evita quedarse sin administradores.
  if (userId === adminId) return { status: 'error', message: 'No puedes cambiar tu propio rol.' };

  try {
    await updateUserRole(userId, role);
  } catch (error) {
    if (isPersistenceError(error)) return { status: 'error', message: PERSISTENCE_ERROR_MESSAGE };
    throw error;
  }
  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Rol actualizado.' };
}
