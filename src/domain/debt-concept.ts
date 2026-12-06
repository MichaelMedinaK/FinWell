// Catálogo fijo definido por el administrador (se edita aquí); los conceptos propios de cada usuario viven en DebtConcept.
export const FIXED_DEBT_CONCEPTS = [
  'Alquiler / Arriendo',
  'Recibo del agua',
  'Recibo de la luz',
  'Gas',
  'Internet',
  'Teléfono móvil',
  'Gastos comunes',
  'Préstamo personal',
  'Préstamo hipotecario',
  'Crédito automotriz',
  'Tarjeta de crédito',
  'Seguro',
  'Educación',
  'Impuestos',
  'Streaming y suscripciones',
] as const;

export function normalizeConceptName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

function conceptKey(name: string): string {
  return normalizeConceptName(name).toLocaleLowerCase('es');
}

function isFixedConcept(name: string): boolean {
  const key = conceptKey(name);
  return FIXED_DEBT_CONCEPTS.some((concept) => conceptKey(concept) === key);
}

// Un nombre solo pasa a ser concepto propio si no existe ya en el catálogo fijo ni entre los del usuario.
export function isNewCustomConcept(name: string, customConcepts: readonly string[]): boolean {
  const key = conceptKey(name);
  return key !== '' && !isFixedConcept(name) && !customConcepts.some((concept) => conceptKey(concept) === key);
}
