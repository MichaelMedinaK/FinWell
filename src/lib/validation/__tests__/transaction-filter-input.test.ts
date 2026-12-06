import { describe, expect, it } from 'vitest';
import { hasTransactionFilters, parseTransactionFilters } from '../transaction-filter-input';

describe('parseTransactionFilters', () => {
  it('sin parámetros no hay filtros', () => {
    expect(hasTransactionFilters(parseTransactionFilters({}))).toBe(false);
  });

  it('interpreta tipo, cuenta, fechas y texto', () => {
    const filters = parseTransactionFilters({ type: 'EXPENSE', account: 'abc', from: '2026-03-01', to: '2026-03-31', q: ' café ' });
    expect(filters).toEqual({
      type: 'EXPENSE',
      accountId: 'abc',
      from: new Date(Date.UTC(2026, 2, 1)),
      to: new Date(Date.UTC(2026, 2, 31)),
      query: 'café',
    });
  });

  it('"none" filtra los movimientos sin cuenta', () => {
    expect(parseTransactionFilters({ account: 'none' }).accountId).toBeNull();
  });

  it('ignora valores inválidos', () => {
    const filters = parseTransactionFilters({ type: 'OTRO', from: '2026-13-40', to: 'x', q: '  ' });
    expect(hasTransactionFilters(filters)).toBe(false);
  });
});
