import { computeSharedBalance, owedAmountFor } from '@/domain/shared-expense';
import { friendIdOf } from '@/domain/friendship';
import { prisma } from '@/lib/prisma';
import type { SettlementInput, SharedExpenseInput } from '@/lib/validation/shared-expense-input';
import { findAcceptedFriendship, FriendshipError } from './friendship-service';

const LEDGER_LIMIT = 100;

async function requireFriendship(userId: string, friendshipId: string) {
  const friendship = await findAcceptedFriendship(userId, friendshipId);
  if (!friendship) throw new FriendshipError('La conexión no existe.');
  return friendship;
}

// El saldo se calcula con todo el historial; la lista que se muestra se limita a los más recientes.
export async function getSharedLedger(userId: string, friendshipId: string) {
  const friendship = await requireFriendship(userId, friendshipId);
  const where = { friendshipId: friendship.id };
  const [expenses, settlements] = await Promise.all([
    prisma.sharedExpense.findMany({ where, orderBy: [{ date: 'desc' }, { createdAt: 'desc' }] }),
    prisma.sharedSettlement.findMany({ where, orderBy: [{ date: 'desc' }, { createdAt: 'desc' }] }),
  ]);
  return {
    balance: computeSharedBalance(userId, expenses, settlements),
    expenses: expenses.slice(0, LEDGER_LIMIT),
    settlements: settlements.slice(0, LEDGER_LIMIT),
  };
}

export async function createSharedExpense(userId: string, friendshipId: string, input: SharedExpenseInput) {
  const friendship = await requireFriendship(userId, friendshipId);
  return prisma.sharedExpense.create({
    data: {
      friendshipId: friendship.id,
      createdById: userId,
      paidById: input.paidByMe ? userId : friendIdOf(friendship, userId),
      description: input.description,
      amount: input.amount,
      owedAmount: owedAmountFor(input.amount, input.paidByMe, input.myShare),
      date: input.date,
    },
  });
}

export async function createSettlement(userId: string, friendshipId: string, input: SettlementInput) {
  const friendship = await requireFriendship(userId, friendshipId);
  const friendId = friendIdOf(friendship, userId);
  return prisma.sharedSettlement.create({
    data: {
      friendshipId: friendship.id,
      fromUserId: input.paidByMe ? userId : friendId,
      toUserId: input.paidByMe ? friendId : userId,
      amount: input.amount,
      date: input.date,
    },
  });
}

// Solo quien lo registró puede borrarlo, para que la otra persona no pueda alterar el historial.
export function deleteSharedExpense(userId: string, id: string) {
  return prisma.sharedExpense.deleteMany({ where: { id, createdById: userId } });
}

// Cualquiera de los dos puede borrar una liquidación (p. ej. quien la recibió y no la reconoce).
export function deleteSettlement(userId: string, id: string) {
  return prisma.sharedSettlement.deleteMany({
    where: { id, OR: [{ fromUserId: userId }, { toUserId: userId }] },
  });
}
