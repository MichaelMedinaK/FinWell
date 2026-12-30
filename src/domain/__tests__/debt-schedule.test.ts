import { describe, expect, it } from 'vitest';
import { parseDateOnly, toDateKey, toMonthKey } from '../dates';
import {
  applyDebtPayment,
  buildDebtState,
  calculateUnplanned,
  checkDebtMonth,
  listPendingInstallments,
  setRecurrenceEnd,
  setRecurringAmount,
  splitEvenly,
  uncheckDebtMonth,
  withSchedule,
  type DebtState,
  type ScheduledDebt,
} from '../debt-schedule';
import { listMonthlyDebtPayments, summarizeMonthlyDebtProgress, sumMonthlyInstallments } from '../financial-health';

const date = (value: string) => parseDateOnly(value)!;
const month = (key: string) => date(`${key}-01`);
const REFERENCE_DAY = date('2026-12-08');

const card = (overrides: Partial<ScheduledDebt> = {}): ScheduledDebt => ({
  type: 'CREDIT_CARD',
  totalAmount: 300,
  remainingInstallments: 3,
  dueDate: date('2026-12-20'),
  ...overrides,
});
const rent = (overrides: Partial<ScheduledDebt> = {}): ScheduledDebt => ({
  type: 'MONTHLY_RECURRING',
  totalAmount: 100,
  remainingInstallments: 1,
  dueDate: date('2026-12-10'),
  ...overrides,
});
const apply = (debt: ScheduledDebt, state: DebtState | null): ScheduledDebt => ({ ...debt, ...state! });
const amounts = (debt: ScheduledDebt) =>
  listPendingInstallments(debt, REFERENCE_DAY).map((item) => [toMonthKey(item.month), item.amount]);
const perMonth = (debt: ScheduledDebt, months = 4) =>
  Array.from({ length: months }, (_, offset) => sumMonthlyInstallments([debt], REFERENCE_DAY, offset));

describe('splitEvenly', () => {
  it('keeps the exact total, leaving the remainder in the last installment', () => {
    expect(splitEvenly(100, 3, 0)).toEqual([33, 33, 34]);
    expect(splitEvenly(100, 3, 2)).toEqual([33.33, 33.33, 33.34]);
  });
});

describe('gasto mensual', () => {
  it('copia el monto a cada mes hasta la fecha de fin', () => {
    expect(perMonth(rent({ endMonth: month('2027-02') }))).toEqual([100, 100, 100, 0]);
    expect(perMonth(rent())).toEqual([100, 100, 100, 100]);
  });

  it('guarda al cargar o editar solo los meses con un monto distinto al mensual', () => {
    const input = { type: 'MONTHLY_RECURRING', totalAmount: 100, dueDate: date('2026-12-10'), endMonth: month('2027-02') };
    const plan = [
      { month: month('2026-12'), amount: 100 },
      { month: month('2027-01'), amount: 150 },
      { month: month('2027-02'), amount: 80 },
    ];
    const created = apply(rent(), buildDebtState(null, { ...input, plan }, REFERENCE_DAY));
    expect(created.months).toMatchObject([{ month: month('2027-01') }, { month: month('2027-02') }]);
    expect(perMonth(created)).toEqual([100, 150, 80, 0]);

    const paid = apply(created, checkDebtMonth(created, month('2026-12'), REFERENCE_DAY, REFERENCE_DAY));
    const edited = apply(paid, buildDebtState(paid, {
      ...input,
      plan: [{ month: month('2026-12'), amount: 999 }, { month: month('2027-01'), amount: 100 }],
    }, REFERENCE_DAY));
    expect(edited.months).toHaveLength(2);
    expect(perMonth(edited)).toEqual([0, 100, 80, 0]);
  });

  it('cambia solo un mes sin afectar los demás', () => {
    const debt = rent();
    const changed = apply(debt, setRecurringAmount(debt, month('2027-01'), 150, 'single', REFERENCE_DAY));
    expect(perMonth(changed)).toEqual([100, 150, 100, 100]);
  });

  it('cambia de un mes en adelante sin tocar los anteriores', () => {
    const debt = rent();
    const custom = apply(debt, setRecurringAmount(debt, month('2027-02'), 500, 'single', REFERENCE_DAY));
    const changed = apply(custom, setRecurringAmount(custom, month('2027-01'), 120, 'forward', REFERENCE_DAY));
    expect(perMonth(changed)).toEqual([100, 120, 120, 120]);
    expect(changed.totalAmount).toBe(120);
  });

  it('corta la repetición conservando los meses anteriores y lo pagado', () => {
    const debt = rent();
    const paid = apply(debt, checkDebtMonth(debt, month('2026-12'), REFERENCE_DAY, REFERENCE_DAY));
    const cut = apply(paid, setRecurrenceEnd(paid, month('2027-01')));
    expect(perMonth(cut)).toEqual([0, 100, 0, 0]);
    expect(cut.months).toMatchObject([{ month: month('2026-12'), paidAmount: 100 }]);
  });

  it('una deuda marcada como pagada vuelve a contar al elegir "sin fecha de fin"', () => {
    const settled = rent({ paidAt: REFERENCE_DAY });
    expect(perMonth(settled)).toEqual([0, 0, 0, 0]);

    const reopened = apply(settled, setRecurrenceEnd(settled, null));

    expect(reopened.paidAt).toBeNull();
    expect(toDateKey(reopened.dueDate)).toBe('2027-01-10');
    expect(perMonth(reopened)).toEqual([0, 100, 100, 100]);
    expect(listMonthlyDebtPayments([reopened], REFERENCE_DAY, 0)).toMatchObject([{ isPaid: true, amount: 100 }]);
    expect(setRecurrenceEnd(settled, month('2026-12'))?.paidAt).toEqual(REFERENCE_DAY);
  });

  it('el ✓ paga solo ese mes, avanza el vencimiento y se puede deshacer', () => {
    const debt = rent();
    const paid = apply(debt, checkDebtMonth(debt, month('2026-12'), REFERENCE_DAY, REFERENCE_DAY));
    expect(toDateKey(paid.dueDate)).toBe('2027-01-10');
    expect(perMonth(paid)).toEqual([0, 100, 100, 100]);
    expect(summarizeMonthlyDebtProgress([paid], 0, REFERENCE_DAY, 0)).toMatchObject({ total: 100, paid: 100, remaining: 0 });
    expect(listMonthlyDebtPayments([paid], REFERENCE_DAY, 0)).toMatchObject([{ isPaid: true, amount: 100 }]);

    const undone = apply(paid, uncheckDebtMonth(paid, month('2026-12'), REFERENCE_DAY));
    expect(toDateKey(undone.dueDate)).toBe('2026-12-10');
    expect(undone.months).toEqual([]);
  });

  it('una deuda marcada como pagada se reabre al agregarle meses y conserva solo ese mes pagado', () => {
    const settled = card({ type: 'DEBT', totalAmount: 90, remainingInstallments: 1, paidAt: REFERENCE_DAY });
    const input = { type: 'MONTHLY_RECURRING', totalAmount: 100, dueDate: date('2026-12-20'), endMonth: month('2027-02') };
    const plan = [{ month: month('2027-01'), amount: 150 }];

    const reopened = apply(settled, buildDebtState(settled, { ...input, plan }, REFERENCE_DAY));
    const monthly = { ...reopened, type: 'MONTHLY_RECURRING' };

    expect(monthly.paidAt).toBeNull();
    expect(toDateKey(monthly.dueDate)).toBe('2027-01-20');
    expect(amounts(monthly)).toEqual([['2027-01', 150], ['2027-02', 100]]);
    expect(listMonthlyDebtPayments([monthly], REFERENCE_DAY, 0)).toMatchObject([{ isPaid: true, amount: 90 }]);
    expect(listMonthlyDebtPayments([monthly], REFERENCE_DAY, 1)).toMatchObject([{ isPaid: false, amount: 150 }]);
  });

  it('editar una deuda pagada sin agregar pagos la deja pagada', () => {
    const settled = card({ paidAt: REFERENCE_DAY });
    const input = { type: 'CREDIT_CARD', totalAmount: 300, dueDate: date('2026-12-20'), endMonth: null, plan: [] };

    expect(buildDebtState(settled, input, REFERENCE_DAY)?.paidAt).toEqual(REFERENCE_DAY);
  });

  it('un mes atrasado no oculta el mes actual', () => {
    const debt = rent({ dueDate: date('2026-11-10') });

    expect(amounts(debt).slice(0, 3)).toEqual([['2026-11', 100], ['2026-12', 100], ['2027-01', 100]]);
  });

  it('un movimiento salda el próximo mes con el monto realmente pagado', () => {
    const debt = rent();
    const paid = apply(debt, applyDebtPayment(debt, 80, REFERENCE_DAY, REFERENCE_DAY));
    expect(paid.months).toMatchObject([{ paidAmount: 80, amount: 80, checkedAmount: 0 }]);
    expect(toDateKey(paid.dueDate)).toBe('2027-01-10');
    expect(summarizeMonthlyDebtProgress([paid], 80, REFERENCE_DAY, 0)).toMatchObject({ paid: 80, remaining: 0 });
  });
});

describe('plan de pagos', () => {
  const planned = (rows: [string, number][], total = 300) =>
    apply(card(), buildDebtState(null, {
      type: 'CREDIT_CARD',
      totalAmount: total,
      dueDate: date('2026-12-20'),
      endMonth: null,
      plan: rows.map(([key, amount]) => ({ month: month(key), amount })),
    }, REFERENCE_DAY));

  it('usa el monto de cada mes y muestra lo que queda sin planificar', () => {
    const debt = planned([['2026-12', 50], ['2027-02', 200]]);
    expect(perMonth(debt)).toEqual([50, 0, 200, 0]);
    expect(calculateUnplanned(debt, REFERENCE_DAY)).toBe(50);
    expect(debt.remainingInstallments).toBe(2);
  });

  it('sin meses asignados no hay vencimientos, solo saldo sin planificar', () => {
    const [debt] = withSchedule([planned([])], REFERENCE_DAY);
    expect(debt).toMatchObject({ nextAmount: null, unplanned: 300 });
  });

  it('las deudas sin plan propio siguen en cuotas iguales', () => {
    expect(perMonth(card())).toEqual([100, 100, 100, 0]);
    expect(calculateUnplanned(card(), REFERENCE_DAY)).toBe(0);
  });

  it('al pagar un mes de una deuda sin plan, conserva los siguientes y la fecha atrasada se ve en el mes actual', () => {
    const overdue = card({ dueDate: date('2026-10-05') });
    const paid = apply(overdue, checkDebtMonth(overdue, month('2026-12'), REFERENCE_DAY, REFERENCE_DAY));
    expect(paid.totalAmount).toBe(200);
    expect(amounts(paid)).toEqual([['2027-01', 100], ['2027-02', 100]]);
    expect(toDateKey(paid.dueDate)).toBe('2027-01-05');
  });

  it('un movimiento cubre los meses en orden', () => {
    const debt = planned([['2026-12', 100], ['2027-01', 100], ['2027-02', 100]]);
    const paid = apply(debt, applyDebtPayment(debt, 150, REFERENCE_DAY, REFERENCE_DAY));
    expect(paid.totalAmount).toBe(150);
    expect(amounts(paid)).toEqual([['2027-01', 50], ['2027-02', 100]]);
    expect(calculateUnplanned(paid, REFERENCE_DAY)).toBe(0);
  });

  it('cambiar los meses pendientes no altera lo pagado', () => {
    const debt = planned([['2026-12', 100], ['2027-01', 200]]);
    const paid = apply(debt, applyDebtPayment(debt, 130, REFERENCE_DAY, REFERENCE_DAY));
    const input = { type: 'CREDIT_CARD', totalAmount: 170, dueDate: paid.dueDate, endMonth: null };

    const edited = apply(paid, buildDebtState(paid, { ...input, plan: [{ month: month('2027-03'), amount: 170 }] }, REFERENCE_DAY));
    expect(amounts(edited)).toEqual([['2027-03', 170]]);
    expect(edited.months).toMatchObject([
      { month: month('2026-12'), amount: 100, paidAmount: 100 },
      { month: month('2027-01'), amount: 30, paidAmount: 30 },
      { month: month('2027-03'), amount: 170, paidAmount: 0 },
    ]);
    expect(buildDebtState(paid, { ...input, plan: [{ month: month('2026-12'), amount: 10 }] }, REFERENCE_DAY)).toBeNull();
  });

  it('queda pagada al saldar el último mes y se reabre al deshacer', () => {
    const debt = planned([['2026-12', 300]]);
    const paid = apply(debt, checkDebtMonth(debt, month('2026-12'), REFERENCE_DAY, REFERENCE_DAY));
    expect(paid).toMatchObject({ totalAmount: 0, paidAt: REFERENCE_DAY });
    expect(summarizeMonthlyDebtProgress([paid], 0, REFERENCE_DAY, 0)).toMatchObject({ total: 300, paid: 300 });

    const undone = apply(paid, uncheckDebtMonth(paid, month('2026-12'), REFERENCE_DAY));
    expect(undone).toMatchObject({ totalAmount: 300, paidAt: null });
    expect(amounts(undone)).toEqual([['2026-12', 300]]);

    const input = { type: 'CREDIT_CARD', totalAmount: 80, dueDate: date('2027-01-20'), endMonth: null };
    const newStatement = apply(paid, buildDebtState(paid, { ...input, plan: [{ month: month('2027-01'), amount: 80 }] }, REFERENCE_DAY));
    expect(newStatement.paidAt).toBeNull();
    expect(amounts(newStatement)).toEqual([['2027-01', 80]]);
  });

  it('una deuda de un solo pago abonada a medias conserva el resto pendiente', () => {
    const debt = card({ type: 'DEBT', remainingInstallments: 1 });
    const paid = apply(debt, applyDebtPayment(debt, 100, REFERENCE_DAY, REFERENCE_DAY));
    expect(amounts(paid)).toEqual([['2026-12', 200]]);
  });
});
