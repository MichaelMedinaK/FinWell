import writeXlsxFile from 'write-excel-file/node';
import { toDateKey, today } from '@/domain/dates';
import { APP_CURRENCY } from '@/lib/config';
import { currencyDecimals } from '@/lib/format';

type CellValue = string | number | Date | null | undefined;

export interface ExcelColumn<T> {
  header: string;
  width: number;
  value: (item: T) => CellValue;
  /** Moneda de un monto; define sus decimales. */
  currency?: (item: T) => string;
}

export interface ExcelSheet {
  name: string;
  widths: { width: number }[];
  rows: ReturnType<typeof toCell>[][];
}

// El tipo va explícito para que un texto que empiece con "=" nunca se interprete como fórmula.
function toCell(value: CellValue, currency: string = APP_CURRENCY) {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return { type: Date, value, format: 'dd/mm/yyyy' };
  if (typeof value === 'number') {
    const decimals = currencyDecimals(currency);
    return { type: Number, value, format: decimals > 0 ? `#,##0.${'0'.repeat(decimals)}` : '#,##0' };
  }
  return { type: String, value };
}

export function buildSheet<T>(name: string, columns: readonly ExcelColumn<T>[], items: readonly T[]): ExcelSheet {
  const header = columns.map((column) => ({ type: String, value: column.header, fontWeight: 'bold' as const }));
  return {
    name,
    widths: columns.map(({ width }) => ({ width })),
    rows: [header, ...items.map((item) => columns.map((column) => toCell(column.value(item), column.currency?.(item))))],
  };
}

export async function excelResponse(fileName: string, sheets: readonly ExcelSheet[]): Promise<Response> {
  const buffer = await writeXlsxFile(sheets.map((sheet) => sheet.rows), {
    sheets: sheets.map((sheet) => sheet.name),
    columns: sheets.map((sheet) => sheet.widths),
    stickyRowsCount: 1,
    buffer: true,
  });

  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="finwell-${fileName}-${toDateKey(today())}.xlsx"`,
      // Datos financieros privados: no deben quedar en caché.
      'Cache-Control': 'private, no-store',
    },
  });
}
