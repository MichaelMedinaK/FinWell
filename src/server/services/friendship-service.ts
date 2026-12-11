import { sharesSummaryField } from '@/domain/friendship';
import { APP_CURRENCY } from '@/lib/config';
import { prisma } from '@/lib/prisma';
import { sumOutstandingDebt } from '@/domain/debt';
import { getCurrentBalance } from './transaction-service';

export class FriendshipError extends Error {}

const USER_PREVIEW = { select: { id: true, name: true, email: true } } as const;

function memberOf(userId: string) {
  return { OR: [{ requesterId: userId }, { addresseeId: userId }] };
}

export async function listFriendships(userId: string) {
  const friendships = await prisma.friendship.findMany({
    where: memberOf(userId),
    include: { requester: USER_PREVIEW, addressee: USER_PREVIEW },
    orderBy: { createdAt: 'asc' },
  });
  return {
    friends: friendships.filter((friendship) => friendship.status === 'ACCEPTED'),
    incoming: friendships.filter((friendship) => friendship.status === 'PENDING' && friendship.addresseeId === userId),
    outgoing: friendships.filter((friendship) => friendship.status === 'PENDING' && friendship.requesterId === userId),
  };
}

export async function listIncomingRequests(userId: string) {
  return prisma.friendship.findMany({
    where: { addresseeId: userId, status: 'PENDING' },
    include: { requester: USER_PREVIEW },
    orderBy: { createdAt: 'desc' },
  });
}

// Solo devuelve la amistad si ya fue aceptada y `userId` es parte de ella.
export function findAcceptedFriendship(userId: string, friendshipId: string) {
  return prisma.friendship.findFirst({
    where: { id: friendshipId, status: 'ACCEPTED', ...memberOf(userId) },
    include: { requester: USER_PREVIEW, addressee: USER_PREVIEW },
  });
}

/*
 * Responde igual exista o no el correo (como la recuperación de clave) para que la solicitud
 * no sirva para averiguar qué personas usan FinWell.
 */
export async function sendFriendRequest(userId: string, email: string): Promise<void> {
  const target = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (!target) return;
  if (target.id === userId) throw new FriendshipError('No puedes enviarte una solicitud a ti mismo.');

  const existing = await prisma.friendship.findFirst({
    where: { OR: [{ requesterId: userId, addresseeId: target.id }, { requesterId: target.id, addresseeId: userId }] },
  });
  if (existing) {
    throw new FriendshipError(existing.status === 'ACCEPTED' ? 'Ya están conectados.' : 'Ya hay una solicitud pendiente con esa persona.');
  }

  await prisma.friendship.create({ data: { requesterId: userId, addresseeId: target.id } });
}

export async function acceptFriendRequest(userId: string, friendshipId: string): Promise<void> {
  await prisma.friendship.updateMany({
    where: { id: friendshipId, addresseeId: userId, status: 'PENDING' },
    data: { status: 'ACCEPTED', respondedAt: new Date() },
  });
}

// Rechazar una solicitud o cancelar la que uno envió la elimina; una amistad aceptada la puede terminar cualquiera.
export function removeFriendship(userId: string, friendshipId: string) {
  return prisma.friendship.deleteMany({ where: { id: friendshipId, ...memberOf(userId) } });
}

export async function setSharesSummary(userId: string, friendshipId: string, shares: boolean): Promise<void> {
  const friendship = await prisma.friendship.findFirst({ where: { id: friendshipId, status: 'ACCEPTED', ...memberOf(userId) } });
  if (!friendship) return;
  await prisma.friendship.update({ where: { id: friendship.id }, data: { [sharesSummaryField(friendship, userId)]: shares } });
}

// Lo único que ve la otra persona: dinero disponible y deuda pendiente, sin movimientos ni detalle.
export async function getSharedSummary(ownerId: string) {
  const [balance, debts] = await Promise.all([
    getCurrentBalance(ownerId),
    prisma.debt.findMany({ where: { userId: ownerId, paidAt: null }, select: { type: true, totalAmount: true } }),
  ]);
  return { balance, outstandingDebt: sumOutstandingDebt(debts), currency: APP_CURRENCY };
}
