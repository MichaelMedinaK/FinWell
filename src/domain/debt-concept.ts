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

// Palabras con las que se busca un concepto aunque no aparezcan en su nombre.
const CONCEPT_KEYWORDS: Readonly<Record<string, readonly string[]>> = {
  'Tarjeta de crédito': ['master', 'mastercard', 'visa', 'amex'],
};

export interface ConceptOption {
  concept: string;
  isCustom: boolean;
}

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

function searchKey(text: string): string {
  return conceptKey(text).normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

// Primero los conceptos propios; la búsqueda ignora mayúsculas y tildes.
export function searchDebtConcepts(query: string, customConcepts: readonly string[]): ConceptOption[] {
  const options = [
    ...customConcepts.filter((concept) => !isFixedConcept(concept)).map((concept) => ({ concept, isCustom: true })),
    ...FIXED_DEBT_CONCEPTS.map((concept) => ({ concept, isCustom: false })),
  ];
  const key = searchKey(query);
  if (key === '') return options;

  return options.filter(({ concept }) =>
    searchKey(concept).includes(key)
    || CONCEPT_KEYWORDS[concept]?.some((keyword) => keyword.startsWith(key) || key.includes(keyword)),
  );
}

// Un nombre solo pasa a ser concepto propio si no existe ya en el catálogo fijo ni entre los del usuario.
export function isNewCustomConcept(name: string, customConcepts: readonly string[]): boolean {
  const key = conceptKey(name);
  return key !== '' && !isFixedConcept(name) && !customConcepts.some((concept) => conceptKey(concept) === key);
}
