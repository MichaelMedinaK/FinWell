import { parseTransactionFilters } from '@/lib/validation/transaction-filter-input';
import { requireCompleteUser } from '@/server/auth/session';
import { excelResponse } from '@/server/export/excel';
import { buildTransactionSheets } from '@/server/export/transaction-sheets';
import { listAllTransactions } from '@/server/services/transaction-service';
import { listTransactionSubtypes } from '@/server/services/transaction-subtype-service';

export async function GET(request: Request) {
  const user = await requireCompleteUser();
  const filters = parseTransactionFilters(Object.fromEntries(new URL(request.url).searchParams));
  const [transactions, subtypes] = await Promise.all([
    listAllTransactions(user.id, filters),
    listTransactionSubtypes(true),
  ]);
  return excelResponse('movimientos', buildTransactionSheets(transactions, subtypes));
}
