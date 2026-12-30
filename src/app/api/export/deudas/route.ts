import { today } from '@/domain/dates';
import { requireCompleteUser } from '@/server/auth/session';
import { buildDebtSheets } from '@/server/export/debt-sheets';
import { excelResponse } from '@/server/export/excel';
import { listDebtsWithDueInfo } from '@/server/services/debt-service';

export async function GET() {
  const user = await requireCompleteUser();
  const referenceDay = today();
  const debts = await listDebtsWithDueInfo(user.id, referenceDay);
  return excelResponse('deudas', buildDebtSheets(debts, referenceDay));
}
