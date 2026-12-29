import type { Prisma } from '@prisma/client';
import type { DebtState } from '@/domain/debt-schedule';

type MonthRows = DebtState['months'];

// Las filas leídas traen id y debtId, que no se deben reescribir.
export function toMonthData(rows: MonthRows) {
  return rows.map(({ month, amount, paidAmount, checkedAmount, paidAt }) => ({ month, amount, paidAmount, checkedAmount, paidAt }));
}

export async function saveDebtState(
  tx: Prisma.TransactionClient,
  debtId: string,
  state: DebtState,
  fields: Prisma.DebtUpdateInput = {},
) {
  const { months, ...values } = state;
  await tx.debtMonth.deleteMany({ where: { debtId } });
  await tx.debt.update({ where: { id: debtId }, data: { ...values, ...fields, months: { create: toMonthData(months) } } });
}
