import { computeAccountBalance, initialBalanceFor } from '@/domain/account';
import { APP_CURRENCY } from '@/lib/config';
import { prisma } from '@/lib/prisma';
import type { MoneyAccountInput } from '@/lib/validation/money-account-input';
import { AFFECTS_BALANCE } from './transaction-service';

export async function listAccountsWithBalance(userId: string) {
  const [accounts, movements] = await Promise.all([
    prisma.moneyAccount.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
    prisma.transaction.groupBy({ by: ['accountId', 'type'], where: { userId, accountId: { not: null }, ...AFFECTS_BALANCE }, _sum: { amount: true } }),
  ]);

  return accounts.map((account) => ({
    ...account,
    balance: computeAccountBalance(
      account.initialBalance,
      movements
        .filter((movement) => movement.accountId === account.id)
        .map((movement) => ({ type: movement.type, amount: movement._sum.amount ?? 0 })),
    ),
  }));
}

export function createMoneyAccount(userId: string, input: MoneyAccountInput) {
  return prisma.moneyAccount.create({ data: { userId, name: input.name, kind: 'OTHER', currency: APP_CURRENCY } });
}

// Guarda el saldo que el usuario declara hoy: recalcula el saldo inicial para conservar sus movimientos.
export async function updateAccountBalance(userId: string, id: string, balance: number): Promise<boolean> {
  const [account, movements] = await Promise.all([
    prisma.moneyAccount.findFirst({ where: { id, userId }, select: { id: true } }),
    prisma.transaction.groupBy({ by: ['type'], where: { userId, accountId: id, ...AFFECTS_BALANCE }, _sum: { amount: true } }),
  ]);
  if (!account) return false;

  await prisma.moneyAccount.update({
    where: { id: account.id },
    data: {
      initialBalance: initialBalanceFor(balance, movements.map((movement) => ({ type: movement.type, amount: movement._sum.amount ?? 0 }))),
      balanceUpdatedAt: new Date(),
    },
  });
  return true;
}

export function deleteMoneyAccount(userId: string, id: string) {
  return prisma.moneyAccount.deleteMany({ where: { id, userId } });
}
