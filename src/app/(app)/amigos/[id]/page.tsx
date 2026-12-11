import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, EyeOff } from 'lucide-react';
import { toDateKey, today } from '@/domain/dates';
import { friendIdOf, friendSharesSummary, sharesOwnSummary } from '@/domain/friendship';
import { describeSharedBalance } from '@/domain/shared-expense';
import { formatCurrency } from '@/lib/format';
import { SettlementForm } from '@/components/friends/SettlementForm';
import { ShareSummaryToggle } from '@/components/friends/ShareSummaryToggle';
import { SharedExpenseForm } from '@/components/friends/SharedExpenseForm';
import { SharedLedger } from '@/components/friends/SharedLedger';
import { DeleteButton } from '@/components/ui/DeleteButton';
import { PageHeader } from '@/components/ui/PageHeader';
import { endFriendshipAction } from '@/server/actions/friend-actions';
import { requireCompleteUser } from '@/server/auth/session';
import { findAcceptedFriendship, getSharedSummary } from '@/server/services/friendship-service';
import { getSharedLedger } from '@/server/services/shared-expense-service';

export const metadata: Metadata = { title: 'Amigos' };

export default async function FriendDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireCompleteUser();
  const { id } = await params;
  const friendship = await findAcceptedFriendship(user.id, id);
  if (!friendship) notFound();

  const friendId = friendIdOf(friendship, user.id);
  const friend = friendId === friendship.requesterId ? friendship.requester : friendship.addressee;
  const friendName = friend.name ?? friend.email;
  const friendShares = friendSharesSummary(friendship, user.id);
  const [ledger, summary] = await Promise.all([
    getSharedLedger(user.id, friendship.id),
    friendShares ? getSharedSummary(friendId) : null,
  ]);
  const status = describeSharedBalance(ledger.balance);
  const defaultDate = toDateKey(today());

  return (
    <div className="space-y-6">
      <Link href="/amigos" className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Amigos
      </Link>
      <PageHeader
        title={friendName}
        description={friend.email}
        action={<DeleteButton action={endFriendshipAction.bind(null, friendship.id)} confirmMessage={`¿Terminar la conexión con ${friendName}? Se borrarán también los gastos en común y pagos entre ustedes.`} label={`Terminar conexión con ${friendName}`} />}
      />

      <section className="space-y-3" aria-labelledby="friend-summary-heading">
        <h2 id="friend-summary-heading" className="font-semibold text-slate-900">Resumen de {friendName}</h2>
        {summary ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="card">
              <p className="text-xs text-slate-500">Dinero que tiene</p>
              <p className="mt-1 truncate text-lg font-bold text-slate-900 md:text-xl">{formatCurrency(summary.balance, summary.currency)}</p>
            </div>
            <div className="card">
              <p className="text-xs text-slate-500">Deuda total</p>
              <p className="mt-1 truncate text-lg font-bold text-slate-900 md:text-xl">{formatCurrency(summary.outstandingDebt, summary.currency)}</p>
            </div>
          </div>
        ) : (
          <p className="card flex items-center gap-2 text-sm text-slate-500">
            <EyeOff className="h-4 w-4 shrink-0" aria-hidden />
            {friendName} no ha compartido su resumen contigo.
          </p>
        )}
        <div className="card">
          <ShareSummaryToggle friendshipId={friendship.id} friendName={friendName} shares={sharesOwnSummary(friendship, user.id)} />
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="shared-balance-heading">
        <h2 id="shared-balance-heading" className="font-semibold text-slate-900">Cuentas en común</h2>
        <div className="card">
          {status.kind === 'EVEN' && <p className="font-semibold text-emerald-700">Están a mano.</p>}
          {status.kind === 'FRIEND_OWES_ME' && (
            <p className="text-slate-900">{friendName} te debe <span className="text-lg font-bold text-emerald-700">{formatCurrency(status.amount)}</span></p>
          )}
          {status.kind === 'I_OWE_FRIEND' && (
            <p className="text-slate-900">Le debes a {friendName} <span className="text-lg font-bold text-rose-700">{formatCurrency(status.amount)}</span></p>
          )}
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <SharedExpenseForm friendshipId={friendship.id} friendName={friendName} defaultDate={defaultDate} />
        <SettlementForm friendshipId={friendship.id} friendName={friendName} defaultDate={defaultDate} />
      </div>

      <SharedLedger userId={user.id} friendName={friendName} expenses={ledger.expenses} settlements={ledger.settlements} />
    </div>
  );
}
