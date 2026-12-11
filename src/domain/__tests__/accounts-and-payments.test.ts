import { describe, expect, it } from 'vitest';
import { BALANCE_REMINDER_DAYS, buildBalanceReminder, computeAccountBalance, daysSinceBalanceUpdate, initialBalanceFor, isAccountKind, isCurrencyCode, sumAccountBalances } from '../account';
import { addMonths, parseDateOnly } from '../dates';
import { applyInstallmentPayment } from '../debt';
import { buildSubtypeCode, DEFAULT_TRANSACTION_SUBTYPES, findSubtypeOption } from '../transaction';

const date = (value: string) => parseDateOnly(value)!;
// Marca de tiempo al mediodía local: evita que el huso horario desplace el día al normalizar.
const timestampOn = (value: string) => {
  const day = date(value);
  return new Date(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 12);
};

describe('computeAccountBalance', () => {
  it('suma entradas y resta salidas al saldo inicial', () => {
    const movements = [
      { type: 'INCOME', amount: 100 },
      { type: 'EXPENSE', amount: 30 },
    ];
    expect(computeAccountBalance(50, movements)).toBe(120);
  });

  it('devuelve el saldo inicial sin movimientos', () => {
    expect(computeAccountBalance(75, [])).toBe(75);
  });
});

describe('sumAccountBalances', () => {
  it('suma solo las cuentas de la moneda indicada', () => {
    const accounts = [
      { currency: 'CLP', balance: 1000 },
      { currency: 'USD', balance: 50 },
      { currency: 'CLP', balance: 250 },
    ];
    expect(sumAccountBalances(accounts, 'CLP')).toBe(1250);
    expect(sumAccountBalances([], 'CLP')).toBe(0);
  });
});

describe('validadores de cuenta', () => {
  it('reconoce tipos y monedas válidos', () => {
    expect(isAccountKind('WALLET')).toBe(true);
    expect(isAccountKind('X')).toBe(false);
    expect(isCurrencyCode('USD')).toBe(true);
    expect(isCurrencyCode('usd')).toBe(false);
  });
});

describe('initialBalanceFor', () => {
  it('recalcula el saldo inicial para que el saldo actual sea el declarado', () => {
    const movements = [
      { type: 'INCOME', amount: 100 },
      { type: 'EXPENSE', amount: 30 },
    ];
    const initialBalance = initialBalanceFor(200, movements);
    expect(initialBalance).toBe(130);
    expect(computeAccountBalance(initialBalance, movements)).toBe(200);
  });
});

describe('daysSinceBalanceUpdate', () => {
  it('cuenta los días desde la última confirmación del saldo', () => {
    expect(daysSinceBalanceUpdate(timestampOn('2026-03-06'), date('2026-03-10'))).toBe(4);
    expect(daysSinceBalanceUpdate(timestampOn('2026-03-10'), date('2026-03-10'))).toBe(0);
  });

  it('nunca devuelve días negativos', () => {
    expect(daysSinceBalanceUpdate(timestampOn('2026-03-12'), date('2026-03-10'))).toBe(0);
  });
});

describe('buildBalanceReminder', () => {
  it('pide registrar el dinero inicial cuando no hay cuentas', () => {
    expect(buildBalanceReminder([], date('2026-03-10'))).toEqual({ kind: 'NO_ACCOUNTS' });
  });

  it('no recuerda nada dentro de la ventana permitida', () => {
    const accounts = [{ id: '1', name: 'Banco', balanceUpdatedAt: timestampOn('2026-03-07') }];
    expect(daysSinceBalanceUpdate(accounts[0].balanceUpdatedAt, date('2026-03-10'))).toBe(BALANCE_REMINDER_DAYS);
    expect(buildBalanceReminder(accounts, date('2026-03-10'))).toBeNull();
  });

  it('lista las cuentas atrasadas de la más antigua a la más reciente', () => {
    const reminder = buildBalanceReminder(
      [
        { id: '1', name: 'Banco', balanceUpdatedAt: timestampOn('2026-03-06') },
        { id: '2', name: 'Efectivo', balanceUpdatedAt: timestampOn('2026-02-28') },
        { id: '3', name: 'Billetera', balanceUpdatedAt: timestampOn('2026-03-09') },
      ],
      date('2026-03-10'),
    );

    expect(reminder).toEqual({
      kind: 'STALE_BALANCES',
      accounts: [
        { id: '2', name: 'Efectivo', daysSinceUpdate: 10 },
        { id: '1', name: 'Banco', daysSinceUpdate: 4 },
      ],
    });
  });
});

describe('findSubtypeOption', () => {
  it('encuentra opciones de su tipo y rechaza las ajenas', () => {
    expect(findSubtypeOption(DEFAULT_TRANSACTION_SUBTYPES, 'EXPENSE', 'DEBT_PAYMENT')).toBeDefined();
    expect(findSubtypeOption(DEFAULT_TRANSACTION_SUBTYPES, 'INCOME', 'DEBT_PAYMENT')).toBeUndefined();
    expect(findSubtypeOption(DEFAULT_TRANSACTION_SUBTYPES, 'INCOME', 'VARIABLE')?.label).toBe('Ingreso informal');
  });

  it('el sueldo no pide descripción', () => {
    expect(findSubtypeOption(DEFAULT_TRANSACTION_SUBTYPES, 'INCOME', 'FIXED')).toMatchObject({ label: 'Sueldo', requiresDescription: false });
  });
});

describe('buildSubtypeCode', () => {
  it('normaliza tildes, espacios y símbolos', () => {
    expect(buildSubtypeCode('  Comisión de ventas! ')).toBe('COMISION_DE_VENTAS');
    expect(buildSubtypeCode('???')).toBe('');
  });
});

describe('addMonths', () => {
  it('ajusta al último día del mes cuando el destino es más corto', () => {
    expect(addMonths(date('2026-01-31'), 1).toISOString().slice(0, 10)).toBe('2026-02-28');
  });

  it('cruza el cambio de año', () => {
    expect(addMonths(date('2026-12-15'), 1).toISOString().slice(0, 10)).toBe('2027-01-15');
  });
});

describe('applyInstallmentPayment', () => {
  it('baja el saldo, descuenta una cuota y adelanta el vencimiento', () => {
    const result = applyInstallmentPayment({ type: 'CREDIT_CARD', totalAmount: 300, remainingInstallments: 3, dueDate: date('2026-03-10') }, 100);
    expect(result.totalAmount).toBe(200);
    expect(result.remainingInstallments).toBe(2);
    expect(result.dueDate.toISOString().slice(0, 10)).toBe('2026-04-10');
  });

  it('no deja valores negativos en la última cuota y mantiene la fecha', () => {
    const result = applyInstallmentPayment({ type: 'CREDIT_CARD', totalAmount: 90, remainingInstallments: 1, dueDate: date('2026-03-10') }, 120);
    expect(result.totalAmount).toBe(0);
    expect(result.remainingInstallments).toBe(0);
    expect(result.dueDate.toISOString().slice(0, 10)).toBe('2026-03-10');
  });

  it('en un pago mensual recurrente conserva monto y cuotas, y solo adelanta el vencimiento', () => {
    const result = applyInstallmentPayment({ type: 'MONTHLY_RECURRING', totalAmount: 500, remainingInstallments: 1, dueDate: date('2026-03-10') }, 500);
    expect(result.totalAmount).toBe(500);
    expect(result.remainingInstallments).toBe(1);
    expect(result.dueDate.toISOString().slice(0, 10)).toBe('2026-04-10');
  });
});
