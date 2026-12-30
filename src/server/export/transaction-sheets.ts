import { findSubtypeOption, isTransactionType, TRANSACTION_TYPE_LABELS, type TransactionSubtypeOption } from '@/domain/transaction';
import { APP_CURRENCY } from '@/lib/config';
import { buildSheet, type ExcelColumn } from './excel';

interface ExportedTransaction {
  date: Date;
  type: string;
  subtype: string | null;
  category: string | null;
  description: string;
  amount: number;
  account: { name: string; currency: string } | null;
}

export function buildTransactionSheets(
  transactions: readonly ExportedTransaction[],
  subtypes: readonly TransactionSubtypeOption[],
) {
  const currency = (item: ExportedTransaction) => item.account?.currency ?? APP_CURRENCY;
  const columns: readonly ExcelColumn<ExportedTransaction>[] = [
    { header: 'Fecha', width: 14, value: (item) => item.date },
    { header: 'Tipo', width: 10, value: (item) => (isTransactionType(item.type) ? TRANSACTION_TYPE_LABELS[item.type] : item.type) },
    {
      header: 'Categoría',
      width: 32,
      value: (item) => (item.subtype ? findSubtypeOption(subtypes, item.type, item.subtype)?.label : item.category),
    },
    { header: 'Descripción', width: 40, value: (item) => item.description },
    { header: 'Cuenta', width: 20, value: (item) => item.account?.name },
    { header: 'Moneda', width: 10, value: currency },
    // En columnas separadas para poder sumar entradas y salidas por su cuenta.
    { header: 'Entrada', width: 16, value: (item) => (item.type === 'INCOME' ? item.amount : null), currency },
    { header: 'Salida', width: 16, value: (item) => (item.type === 'EXPENSE' ? item.amount : null), currency },
  ];
  return [buildSheet('Movimientos', columns, transactions)];
}
