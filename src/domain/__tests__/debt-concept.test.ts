import { describe, expect, it } from 'vitest';
import { isNewCustomConcept, normalizeConceptName } from '../debt-concept';

describe('normalizeConceptName', () => {
  it('recorta y colapsa espacios', () => {
    expect(normalizeConceptName('  Cuota   del   gimnasio ')).toBe('Cuota del gimnasio');
  });
});

describe('isNewCustomConcept', () => {
  it('rechaza conceptos del catálogo fijo sin distinguir mayúsculas', () => {
    expect(isNewCustomConcept('recibo DEL agua', [])).toBe(false);
  });

  it('rechaza conceptos que el usuario ya tiene', () => {
    expect(isNewCustomConcept('Gimnasio', ['gimnasio'])).toBe(false);
  });

  it('acepta un concepto nuevo y rechaza el vacío', () => {
    expect(isNewCustomConcept('Gimnasio', [])).toBe(true);
    expect(isNewCustomConcept('   ', [])).toBe(false);
  });
});
