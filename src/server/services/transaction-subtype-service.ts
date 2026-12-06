import { prisma } from '@/lib/prisma';
import { buildSubtypeCode, type TransactionSubtypeOption, type TransactionType } from '@/domain/transaction';
import type { TransactionSubtypeInput } from '@/lib/validation/transaction-subtype-input';

export class SubtypeRuleError extends Error {}

export interface ManagedSubtype extends TransactionSubtypeOption {
  id: string;
  active: boolean;
  isSystem: boolean;
}

function toManaged(row: { id: string; type: string; code: string; label: string; requiresDescription: boolean; active: boolean; isSystem: boolean }): ManagedSubtype {
  return { ...row, type: row.type as TransactionType };
}

// `includeInactive` sirve para mostrar el nombre de movimientos antiguos y para el panel de administración.
export async function listTransactionSubtypes(includeInactive = false): Promise<ManagedSubtype[]> {
  const rows = await prisma.transactionSubtype.findMany({
    where: includeInactive ? undefined : { active: true },
    orderBy: [{ type: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  return rows.map(toManaged);
}

export async function createTransactionSubtype(type: TransactionType, input: TransactionSubtypeInput): Promise<void> {
  const code = buildSubtypeCode(input.label);
  const existing = await prisma.transactionSubtype.findUnique({ where: { type_code: { type, code } }, select: { id: true } });
  if (existing) throw new SubtypeRuleError('Ya existe una opción con ese nombre.');

  const last = await prisma.transactionSubtype.aggregate({ where: { type }, _max: { sortOrder: true } });
  await prisma.transactionSubtype.create({ data: { type, code, ...input, sortOrder: (last._max.sortOrder ?? 0) + 1 } });
}

export async function updateTransactionSubtype(id: string, input: TransactionSubtypeInput): Promise<void> {
  const result = await prisma.transactionSubtype.updateMany({ where: { id }, data: input });
  if (result.count === 0) throw new SubtypeRuleError('No encontramos esa opción.');
}

// Cada tipo debe conservar al menos una opción activa, o no se podría registrar ningún movimiento de ese tipo.
async function assertNotLastActive(subtype: { id: string; type: string; active: boolean }) {
  if (!subtype.active) return;
  const activeCount = await prisma.transactionSubtype.count({ where: { type: subtype.type, active: true } });
  if (activeCount <= 1) throw new SubtypeRuleError('Debe quedar al menos una opción activa en este tipo.');
}

async function findSubtypeOrThrow(id: string) {
  const subtype = await prisma.transactionSubtype.findUnique({ where: { id } });
  if (!subtype) throw new SubtypeRuleError('No encontramos esa opción.');
  return subtype;
}

export async function setTransactionSubtypeActive(id: string, active: boolean): Promise<void> {
  const subtype = await findSubtypeOrThrow(id);
  if (!active) {
    if (subtype.isSystem) throw new SubtypeRuleError('Esta opción es parte del sistema y no se puede desactivar.');
    await assertNotLastActive(subtype);
  }
  await prisma.transactionSubtype.update({ where: { id }, data: { active } });
}

export async function deleteTransactionSubtype(id: string): Promise<void> {
  const subtype = await findSubtypeOrThrow(id);
  if (subtype.isSystem) throw new SubtypeRuleError('Esta opción es parte del sistema y no se puede eliminar.');
  const inUse = await prisma.transaction.count({ where: { type: subtype.type, subtype: subtype.code } });
  if (inUse > 0) throw new SubtypeRuleError('Hay movimientos que usan esta opción: desactívala en vez de eliminarla.');
  await assertNotLastActive(subtype);
  await prisma.transactionSubtype.delete({ where: { id } });
}
