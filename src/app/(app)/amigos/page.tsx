import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, Users } from 'lucide-react';
import { friendIdOf } from '@/domain/friendship';
import { FriendRequestActions } from '@/components/friends/FriendRequestActions';
import { SendFriendRequestForm } from '@/components/friends/SendFriendRequestForm';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { requireCompleteUser } from '@/server/auth/session';
import { listFriendships } from '@/server/services/friendship-service';

export const metadata: Metadata = { title: 'Amigos' };

interface PersonPreview {
  name: string | null;
  email: string;
}

const displayName = (person: PersonPreview) => person.name ?? person.email;

export default async function FriendsPage() {
  const user = await requireCompleteUser();
  const { friends, incoming, outgoing } = await listFriendships(user.id);
  const otherOf = (friendship: (typeof friends)[number]) => (friendIdOf(friendship, user.id) === friendship.requesterId ? friendship.requester : friendship.addressee);

  return (
    <div className="space-y-6">
      <PageHeader title="Amigos" description="Conéctate con tu pareja o familia para ver, si ellos lo permiten, su dinero y deudas, y llevar gastos en común." />

      {incoming.length > 0 && (
        <section className="space-y-3" aria-labelledby="incoming-heading">
          <h2 id="incoming-heading" className="font-semibold text-slate-900">Solicitudes recibidas</h2>
          <ul className="space-y-2">
            {incoming.map((request) => (
              <li key={request.id} className="card flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{displayName(request.requester)}</p>
                  <p className="truncate text-xs text-slate-500">{request.requester.email}</p>
                </div>
                <FriendRequestActions friendshipId={request.id} direction="incoming" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3" aria-labelledby="friends-heading">
        <h2 id="friends-heading" className="font-semibold text-slate-900">Mis conexiones</h2>
        {friends.length === 0 ? (
          <EmptyState icon={Users} title="Aún no tienes conexiones" description="Envía una solicitud al correo de tu pareja o familiar; cuando la acepte podrán compartir su resumen y gastos en común." />
        ) : (
          <ul className="space-y-2">
            {friends.map((friendship) => {
              const friend = otherOf(friendship);
              return (
                <li key={friendship.id}>
                  <Link href={`/amigos/${friendship.id}`} className="card flex items-center justify-between gap-3 transition hover:bg-slate-50">
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-slate-900">{displayName(friend)}</span>
                      <span className="block truncate text-xs text-slate-500">{friend.email}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <SendFriendRequestForm />
        {outgoing.length > 0 && (
          <section className="space-y-3" aria-labelledby="outgoing-heading">
            <h2 id="outgoing-heading" className="font-semibold text-slate-900">Solicitudes enviadas</h2>
            <ul className="space-y-2">
              {outgoing.map((request) => (
                <li key={request.id} className="card flex flex-wrap items-center justify-between gap-3">
                  <p className="min-w-0 truncate text-sm text-slate-700">{displayName(request.addressee)} · pendiente</p>
                  <FriendRequestActions friendshipId={request.id} direction="outgoing" />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
