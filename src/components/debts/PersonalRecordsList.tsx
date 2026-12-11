import type { PersonalDebt, PersonalNote } from '@prisma/client';
import { ArrowDownLeft, ArrowUpRight, Bell, Check, RotateCcw, StickyNote } from 'lucide-react';
import { personalDebtNotificationKey, personalNoteNotificationKey } from '@/domain/notification';
import { remainingPersonalDebt } from '@/domain/personal-debt';
import { formatCurrency, formatDate } from '@/lib/format';
import {
  deletePersonalDebtAction, deletePersonalNoteAction,
  setPersonalDebtSettledAction, setPersonalNoteCompletedAction,
} from '@/server/actions/personal-record-actions';
import { NotificationReadToggle, UnreadDot } from '@/components/alerts/NotificationReadToggle';
import { DeleteButton } from '@/components/ui/DeleteButton';
import { PersonalDebtPaymentForm } from './PersonalDebtPaymentForm';
import { EditPersonalDebtButton } from './EditPersonalDebtButton';

interface PersonalRecordsListProps {
  debts: PersonalDebt[];
  notes: PersonalNote[];
  // Si se entrega, cada registro muestra su estado leído / no leído y permite cambiarlo.
  readKeys?: ReadonlySet<string>;
}

export function PersonalRecordsList({ debts, notes, readKeys }: PersonalRecordsListProps) {
  return (
    <div className="space-y-3">
      {debts.map((debt) => {
        const key = personalDebtNotificationKey(debt.id);
        const isRead = readKeys?.has(key) ?? false;
        return (
        <article key={debt.id} className={`card min-w-0 space-y-3 ${isRead ? 'opacity-70' : ''}`}>
          <header className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className={`flex items-center gap-1 text-xs font-medium ${debt.direction === 'RECEIVABLE' ? 'text-emerald-700' : 'text-sky-700'}`}>
                {readKeys && <UnreadDot isRead={isRead} />}
                {debt.direction === 'RECEIVABLE' ? <ArrowDownLeft className="h-4 w-4 shrink-0" aria-hidden /> : <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden />}
                {debt.direction === 'RECEIVABLE' ? 'Me deben' : 'Debo'}{debt.settled ? ' · Saldado' : ''}
              </p>
              <h3 className="mt-1 break-words font-semibold text-slate-900">{debt.reference}</h3>
            </div>
            <div className="flex shrink-0 items-center">
              <EditPersonalDebtButton debt={debt} />
              <DeleteButton action={deletePersonalDebtAction.bind(null, debt.id)} confirmMessage={`¿Eliminar el compromiso "${debt.reference}"?`} label={`Eliminar ${debt.reference}`} />
            </div>
          </header>
          <div>
            <p className="break-all text-lg font-bold text-slate-900">{formatCurrency(debt.settled ? debt.amount : remainingPersonalDebt(debt))}</p>
            {debt.paidAmount > 0 && (
              <p className="text-xs text-slate-500">Abonado {formatCurrency(debt.paidAmount)} de {formatCurrency(debt.amount)}</p>
            )}
          </div>
          <p className="text-xs text-slate-500">{debt.dueDate ? `Fecha de pago: ${formatDate(debt.dueDate)}` : 'Sin fecha de pago'}</p>
          {debt.notes && <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{debt.notes}</p>}
          {!debt.settled && remainingPersonalDebt(debt) > 0 && (
            <PersonalDebtPaymentForm debtId={debt.id} reference={debt.reference} remaining={remainingPersonalDebt(debt)} />
          )}
          <form action={setPersonalDebtSettledAction.bind(null, debt.id, !debt.settled)}>
            <button type="submit" className="btn-secondary w-full">
              {debt.settled ? <RotateCcw className="h-4 w-4" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
              {debt.settled ? 'Volver a pendiente' : 'Marcar como saldado'}
            </button>
          </form>
          {readKeys && <NotificationReadToggle notificationKey={key} isRead={isRead} />}
        </article>
        );
      })}
      {notes.map((note) => {
        const key = personalNoteNotificationKey(note.id);
        const isRead = readKeys?.has(key) ?? false;
        return (
        <article key={note.id} className={`card min-w-0 space-y-3 ${isRead ? 'opacity-70' : ''}`}>
          <header className="flex items-start justify-between gap-3">
            <p className="flex items-center gap-2 text-xs text-slate-500">
              {readKeys && <UnreadDot isRead={isRead} />}
              <StickyNote className="h-4 w-4 shrink-0" aria-hidden />
              {formatDate(note.createdAt)}{note.completed ? ' · Realizada' : ''}
            </p>
            <DeleteButton action={deletePersonalNoteAction.bind(null, note.id)} confirmMessage="¿Eliminar esta nota?" label="Eliminar nota" />
          </header>
          <p className="whitespace-pre-wrap break-words text-sm text-slate-900">{note.content}</p>
          {note.reminderDate && <p className="flex items-center gap-2 text-xs text-sky-700"><Bell className="h-4 w-4 shrink-0" aria-hidden />{formatDate(note.reminderDate)}</p>}
          <form action={setPersonalNoteCompletedAction.bind(null, note.id, !note.completed)}>
            <button type="submit" className="btn-secondary w-full">
              {note.completed ? <RotateCcw className="h-4 w-4" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
              {note.completed ? 'Volver a pendiente' : 'Marcar como realizada'}
            </button>
          </form>
          {readKeys && <NotificationReadToggle notificationKey={key} isRead={isRead} />}
        </article>
        );
      })}
    </div>
  );
}