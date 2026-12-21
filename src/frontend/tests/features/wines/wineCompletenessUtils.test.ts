import { describe, it, expect } from 'vitest';
import {
  getMissingWineData,
  WINE_DATA_KEY_LABELS,
} from '@/features/wines/utils/wineCompletenessUtils';

describe('wineCompletenessUtils', () => {
  it('devuelve lista vacía cuando todos los datos opcionales están completos', () => {
    const result = getMissingWineData({
      description: 'Gran malbec de altura.',
      hasImage: true,
      hasAlcohol: true,
      hasServing: true,
      hasAging: true,
      pairingsCount: 1,
      pendingSensoryKeys: [],
    });

    expect(result).toEqual([]);
  });

  it('detecta cada clave faltante en el orden estable alineado con el backend e ignora ejes calculados', () => {
    const result = getMissingWineData({
      description: '   ',
      hasImage: false,
      hasAlcohol: false,
      hasServing: false,
      hasAging: false,
      pairingsCount: 0,
      pendingSensoryKeys: ['body', 'tannins', 'acidity', 'fruit', 'persistence', 'oak'],
    });

    expect(result).toEqual([
      { key: 'description', label: 'Descripción' },
      { key: 'image', label: 'Foto' },
      { key: 'alcohol', label: 'Graduación' },
      { key: 'serving', label: 'Servicio' },
      { key: 'aging', label: 'Guarda' },
      { key: 'pairings', label: 'Maridajes' },
      { key: 'oak', label: 'Crianza' },
      { key: 'persistence', label: 'Persistencia' },
    ]);
  });

  it('expone el mapa completo de etiquetas clave -> español', () => {
    expect(WINE_DATA_KEY_LABELS).toEqual({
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
    });
  });
});
