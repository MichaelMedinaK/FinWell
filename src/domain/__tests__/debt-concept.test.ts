import { describe, expect, it } from 'vitest';
import { allowsInstallments, FIXED_DEBT_CONCEPTS, isCardDebt, isNewCustomConcept, normalizeConceptName, searchDebtConcepts } from '../debt-concept';

describe('normalizeConceptName', () => {
  it('recorta y colapsa espacios', () => {
    expect(normalizeConceptName('  Cuota   del   gimnasio ')).toBe('Cuota del gimnasio');
  });
});

describe('searchDebtConcepts', () => {
  const search = (query: string, custom: string[] = []) => searchDebtConcepts(query, custom).map((option) => option.concept);

  it('ignora mayúsculas y tildes', () => {
    expect(search('TELEFONO')).toEqual(['Teléfono móvil']);
  });

  it('encuentra la categoría por el nombre de la tarjeta y muestra primero los conceptos propios', () => {
    expect(search('master', ['Master Santander'])).toEqual(['Master Santander', 'Tarjeta de crédito']);
    expect(search('tarjeta visa')).toEqual(['Tarjeta de crédito']);
  });

  it('sin texto devuelve todo el catálogo más los propios, sin repetir', () => {
    expect(search('', ['Gimnasio', 'gas'])).toEqual(['Gimnasio', ...FIXED_DEBT_CONCEPTS]);
  });
});

describe('préstamos y tarjetas', () => {
  it.each(['Préstamo personal', 'prestamo de Juan', 'Crédito automotriz'])('permite cuotas en "%s"', (concept) => {
    expect(allowsInstallments(concept)).toBe(true);
  });

  it.each(['Tarjeta de crédito', 'Crédito Visa', 'Alquiler / Arriendo'])('no permite cuotas nuevas en "%s"', (concept) => {
    expect(allowsInstallments(concept)).toBe(false);
  });

  it('conserva las cuotas de lo que ya estaba cargado así', () => {
    expect(allowsInstallments('Tarjeta Visa', 'CREDIT_CARD')).toBe(true);
    expect(allowsInstallments('Tarjeta Visa', 'MONTHLY_RECURRING')).toBe(false);
  });

  it('reconoce una tarjeta por el concepto aunque se pague cada mes', () => {
    expect(isCardDebt({ name: 'Master Santander', type: 'MONTHLY_RECURRING' })).toBe(true);
    expect(isCardDebt({ name: 'Préstamo Visa', type: 'INSTALLMENT_PURCHASE' })).toBe(false);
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
