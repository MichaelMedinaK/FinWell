import { parseDateOnly } from '@/domain/dates';
import { isTransactionType, type TransactionType } from '@/domain/transaction';

export const NO_ACCOUNT_FILTER = 'none';
const MAX_QUERY_LENGTH = 60;

export interface TransactionFilters {
  type?: TransactionType;
  /** `null` filtra los movimientos sin cuenta. */
  accountId?: string | null;
  from?: Date;
  to?: Date;
  query?: string;
}

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(params: SearchParams, key: string): string {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
}

// Los filtros vienen de la URL: cualquier valor inválido se ignora en vez de fallar.
export function parseTransactionFilters(params: SearchParams): TransactionFilters {
  const filters: TransactionFilters = {};

  const type = firstValue(params, 'type');
  if (isTransactionType(type)) filters.type = type;

  const accountId = firstValue(params, 'account');
  if (accountId === NO_ACCOUNT_FILTER) filters.accountId = null;
  else if (accountId) filters.accountId = accountId;

  const from = parseDateOnly(firstValue(params, 'from'));
  const to = parseDateOnly(firstValue(params, 'to'));
  if (from) filters.from = from;
  if (to) filters.to = to;

  const query = firstValue(params, 'q').slice(0, MAX_QUERY_LENGTH);
  if (query) filters.query = query;

  return filters;
}

export function hasTransactionFilters(filters: TransactionFilters): boolean {
  return Object.keys(filters).length > 0;
}
