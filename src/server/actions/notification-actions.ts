'use server';

import { revalidatePath } from 'next/cache';
import { requireUserId } from '@/server/auth/session';
import { getNotifications, markNotificationsRead, setNotificationRead } from '@/server/services/notification-service';

export async function setNotificationReadAction(key: string, isRead: boolean): Promise<void> {
  const userId = await requireUserId();
  await setNotificationRead(userId, key, isRead);
  revalidatePath('/', 'layout');
}

// Las claves se recalculan en el servidor: el cliente no decide qué notificaciones existen.
export async function markAllNotificationsReadAction(): Promise<void> {
  const userId = await requireUserId();
  const { keys } = await getNotifications(userId);
  await markNotificationsRead(userId, keys);
  revalidatePath('/', 'layout');
}
