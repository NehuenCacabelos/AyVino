export const WINE_TYPE_LABELS: Record<string, string> = {
  Red: 'Tinto',
  White: 'Blanco',
  Rose: 'Rosado',
  Sparkling: 'Espumante',
  Orange: 'Naranjo',
};

const NORMALIZED_WINE_TYPE_LABELS: Record<string, string> = {
  red: 'Tinto',
  tinto: 'Tinto',
  white: 'Blanco',
  blanco: 'Blanco',
  rose: 'Rosado',
  'rosé': 'Rosado',
  rosado: 'Rosado',
  sparkling: 'Espumante',
  espumante: 'Espumante',
  espumoso: 'Espumante',
  orange: 'Naranjo',
  naranjo: 'Naranjo',
};

/**
 * Traduce un tipo de vino al español de forma case-insensitive.
 * Si ya viene en español o no está mapeado, lo devuelve normalizado o tal cual.
 */
export const getWineTypeLabel = (wineType?: string | null): string => {
  if (!wineType) return 'Vino';
  const trimmed = wineType.trim();
  if (!trimmed) return 'Vino';
  return NORMALIZED_WINE_TYPE_LABELS[trimmed.toLowerCase()] ?? trimmed;
};
