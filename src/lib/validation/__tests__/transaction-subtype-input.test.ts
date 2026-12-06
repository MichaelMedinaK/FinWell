import { describe, expect, it } from 'vitest';
import { parseTransactionSubtypeInput } from '../transaction-subtype-input';

describe('parseTransactionSubtypeInput', () => {
  it('normaliza el nombre e interpreta el checkbox', () => {
    expect(parseTransactionSubtypeInput({ label: '  Comisión ', requiresDescription: 'on' })).toEqual({ success: true, data: { label: 'Comisión', requiresDescription: true } });
    expect(parseTransactionSubtypeInput({ label: 'Bono' })).toEqual({ success: true, data: { label: 'Bono', requiresDescription: false } });
  });

  it('rechaza nombres vacíos, largos o sin letras ni números', () => {
    expect(parseTransactionSubtypeInput({ label: '' }).success).toBe(false);
    expect(parseTransactionSubtypeInput({ label: 'x'.repeat(61) }).success).toBe(false);
    expect(parseTransactionSubtypeInput({ label: '???' }).success).toBe(false);
  });
});
