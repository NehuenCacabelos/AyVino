export type WineDataKey =
  | 'year'
  | 'grapes'
  | 'description'
  | 'image'
  | 'alcohol'
  | 'serving'
  | 'aging'
  | 'pairings'
  | 'oak'
  | 'persistence';

export type WineMissingOptionalDataKey =
  | 'description'
  | 'image'
  | 'alcohol'
  | 'serving'
  | 'aging'
  | 'pairings'
  | 'oak'
  | 'persistence';

/**
 * Mapa de claves de completitud del backend (WineCompletenessCalculator) a etiquetas en español.
 */
export const WINE_DATA_KEY_LABELS: Record<WineDataKey, string> = {
  year: 'Año',
  grapes: 'Uva',
  description: 'Descripción',
  image: 'Foto',
  alcohol: 'Graduación',
  serving: 'Servicio',
  aging: 'Guarda',
  pairings: 'Maridajes',
  oak: 'Crianza',
  persistence: 'Persistencia',
};

export interface MissingWineDataItem {
  key: WineMissingOptionalDataKey;
  label: string;
}

export interface GetMissingWineDataInput {
  description: string;
  hasImage: boolean;
  hasAlcohol: boolean;
  hasServing: boolean;
  hasAging: boolean;
  pairingsCount: number;
  pendingSensoryKeys: readonly string[];
}

/**
 * Calcula los datos opcionales faltantes en el alta siguiendo el mismo orden estable del backend.
 * Los ejes calculados desde las uvas (cuerpo, taninos, acidez y fruta) no se consideran faltantes.
 */
export function getMissingWineData(input: GetMissingWineDataInput): MissingWineDataItem[] {
  const pendingSensorySet = new Set(input.pendingSensoryKeys);
  const missing: MissingWineDataItem[] = [];

  if (!input.description.trim()) {
    missing.push({ key: 'description', label: WINE_DATA_KEY_LABELS.description });
  }
  if (!input.hasImage) {
    missing.push({ key: 'image', label: WINE_DATA_KEY_LABELS.image });
  }
  if (!input.hasAlcohol) {
    missing.push({ key: 'alcohol', label: WINE_DATA_KEY_LABELS.alcohol });
  }
  if (!input.hasServing) {
    missing.push({ key: 'serving', label: WINE_DATA_KEY_LABELS.serving });
  }
  if (!input.hasAging) {
    missing.push({ key: 'aging', label: WINE_DATA_KEY_LABELS.aging });
  }
  if (input.pairingsCount <= 0) {
    missing.push({ key: 'pairings', label: WINE_DATA_KEY_LABELS.pairings });
  }
  if (pendingSensorySet.has('oak')) {
    missing.push({ key: 'oak', label: WINE_DATA_KEY_LABELS.oak });
  }
  if (pendingSensorySet.has('persistence')) {
    missing.push({ key: 'persistence', label: WINE_DATA_KEY_LABELS.persistence });
  }

  return missing;
}
