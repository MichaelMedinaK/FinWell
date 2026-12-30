import { Prisma } from '@prisma/client';
import { today } from '@/domain/dates';
import { applyDebtPayment } from '@/domain/debt-schedule';
import { DEBT_PAYMENT_SUBTYPE, INFORMATIONAL_SUBTYPES } from '@/domain/transaction';
import { APP_CURRENCY } from '@/lib/config';
import { prisma } from '@/lib/prisma';
import type { TransactionFilters } from '@/lib/validation/transaction-filter-input';
import type { TransactionInput } from '@/lib/validation/transaction-input';
import { saveDebtState } from './debt-state';

const DEFAULT_LIST_LIMIT = 50;

export class InvalidReferenceError extends Error {}

// Los movimientos en otra moneda (ej: una cuenta en USD) no se mezclan con los totales de la moneda principal.
function mainCurrencyScope(userId: string): Prisma.TransactionWhereInput {
  return { userId, OR: [{ accountId: null }, { account: { currency: APP_CURRENCY } }] };
}

// Los gastos hormiga son informativos: no entran a ningún saldo (ni de cuentas ni general).
export const AFFECTS_BALANCE: Prisma.TransactionWhereInput = { OR: [{ subtype: null }, { subtype: { notIn: [...INFORMATIONAL_SUBTYPES] } }] };

function filtersToWhere(userId: string, filters: TransactionFilters): Prisma.TransactionWhereInput {
  const where: Prisma.TransactionWhereInput = { userId };
  if (filters.type) where.type = filters.type;
  if (filters.accountId !== undefined) where.accountId = filters.accountId;
  if (filters.from || filters.to) where.date = { gte: filters.from, lte: filters.to };
  if (filters.query) {
    where.OR = [
      { description: { contains: filters.query, mode: 'insensitive' } },
      { category: { contains: filters.query, mode: 'insensitive' } },
    ];
  }
  return where;
}

function findTransactions(userId: string, filters: TransactionFilters, limit?: number) {
  return prisma.transaction.findMany({
    where: filtersToWhere(userId, filters),
    include: { account: { select: { name: true, currency: true } } },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    take: limit,
  });
}

export function listRecentTransactions(userId: string, filters: TransactionFilters = {}, limit: number = DEFAULT_LIST_LIMIT) {
  return findTransactions(userId, filters, limit);
}

/** Todos los que coinciden con los filtros, sin el límite de la pantalla. */
export function listAllTransactions(userId: string, filters: TransactionFilters = {}) {
  return findTransactions(userId, filters);
}

export function listTransactionsSince(userId: string, since: Date) {
  return prisma.transaction.findMany({ where: { ...mainCurrencyScope(userId), date: { gte: since } }, orderBy: { date: 'asc' } });
}

export async function getCurrentBalance(userId: string): Promise<number> {
  const [totalsByType, accountsOpening] = await Promise.all([
    prisma.transaction.groupBy({ by: ['type'], where: { AND: [mainCurrencyScope(userId), AFFECTS_BALANCE] }, _sum: { amount: true } }),
    prisma.moneyAccount.aggregate({ where: { userId, currency: APP_CURRENCY }, _sum: { initialBalance: true } }),
  ]);
  const totalFor = (type: string) => totalsByType.find((group) => group.type === type)?._sum.amount ?? 0;
  return (accountsOpening._sum.initialBalance ?? 0) + totalFor('INCOME') - totalFor('EXPENSE');
}

export async function createTransaction(userId: string, input: TransactionInput) {
  const { accountId, debtId, ...fields } = input;

  return prisma.$transaction(async (tx) => {
    if (accountId && !(await tx.moneyAccount.findFirst({ where: { id: accountId, userId }, select: { id: true } }))) {
      throw new InvalidReferenceError('La cuenta seleccionada no existe.');
    }

    const debt = debtId ? await tx.debt.findFirst({ where: { id: debtId, userId }, include: { months: true } }) : null;
    if (debtId && !debt) throw new InvalidReferenceError('La deuda seleccionada no existe.');

    const created = await tx.transaction.create({
      data: {
        ...fields,
        description: fields.description || `Pago de ${debt?.name ?? 'deuda'}`,
        userId,
        accountId,
        debtId: debt?.id ?? null,
      },
    });

    if (debt && fields.subtype === DEBT_PAYMENT_SUBTYPE) {
      await saveDebtState(tx, debt.id, applyDebtPayment(debt, fields.amount, today(), fields.date));
    }
    return created;
  });
}

export function deleteTransaction(userId: string, id: string) {
  return prisma.transaction.deleteMany({ where: { id, userId } });
}
