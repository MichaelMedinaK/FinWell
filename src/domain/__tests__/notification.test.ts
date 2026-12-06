import { describe, expect, it } from 'vitest';
import { balanceReminderNotificationKey, countUnread, debtNotificationKey } from '../notification';

describe('debtNotificationKey', () => {
  it('cambia cuando la deuda mueve su vencimiento, para volver a avisar', () => {
    const before = debtNotificationKey({ id: 'd1', dueDate: new Date('2026-03-10T00:00:00Z') });
    const after = debtNotificationKey({ id: 'd1', dueDate: new Date('2026-04-10T00:00:00Z') });
    expect(before).toBe('debt:d1:2026-03-10');
    expect(after).not.toBe(before);
  });
});

describe('balanceReminderNotificationKey', () => {
  it('no depende del orden de las cuentas atrasadas', () => {
    const accountA = { id: 'a', name: 'A', daysSinceUpdate: 5 };
    const accountB = { id: 'b', name: 'B', daysSinceUpdate: 9 };
    expect(balanceReminderNotificationKey({ kind: 'STALE_BALANCES', accounts: [accountB, accountA] })).toBe(
      balanceReminderNotificationKey({ kind: 'STALE_BALANCES', accounts: [accountA, accountB] }),
    );
  });

  it('distingue "sin cuentas" de "saldos atrasados"', () => {
    const stale = balanceReminderNotificationKey({ kind: 'STALE_BALANCES', accounts: [{ id: 'a', name: 'A', daysSinceUpdate: 5 }] });
    expect(balanceReminderNotificationKey({ kind: 'NO_ACCOUNTS' })).not.toBe(stale);
  });
});

describe('countUnread', () => {
  it('cuenta solo las claves que no están leídas', () => {
    expect(countUnread(['a', 'b', 'c'], new Set(['b']))).toBe(2);
    expect(countUnread([], new Set(['b']))).toBe(0);
  });
});
