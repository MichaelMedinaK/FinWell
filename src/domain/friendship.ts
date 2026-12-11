export const FRIENDSHIP_STATUSES = ['PENDING', 'ACCEPTED'] as const;
export type FriendshipStatus = (typeof FRIENDSHIP_STATUSES)[number];

export interface FriendshipParties {
  requesterId: string;
  addresseeId: string;
  requesterSharesSummary: boolean;
  addresseeSharesSummary: boolean;
}

export function isFriendshipMember(friendship: Pick<FriendshipParties, 'requesterId' | 'addresseeId'>, userId: string): boolean {
  return friendship.requesterId === userId || friendship.addresseeId === userId;
}

export function friendIdOf(friendship: Pick<FriendshipParties, 'requesterId' | 'addresseeId'>, userId: string): string {
  return friendship.requesterId === userId ? friendship.addresseeId : friendship.requesterId;
}

// Cada persona decide por sí misma si comparte su resumen; esto indica si `userId` lo comparte.
export function sharesOwnSummary(friendship: FriendshipParties, userId: string): boolean {
  return friendship.requesterId === userId ? friendship.requesterSharesSummary : friendship.addresseeSharesSummary;
}

export function friendSharesSummary(friendship: FriendshipParties, userId: string): boolean {
  return sharesOwnSummary(friendship, friendIdOf(friendship, userId));
}

export function sharesSummaryField(friendship: Pick<FriendshipParties, 'requesterId'>, userId: string) {
  return friendship.requesterId === userId ? 'requesterSharesSummary' : 'addresseeSharesSummary';
}
