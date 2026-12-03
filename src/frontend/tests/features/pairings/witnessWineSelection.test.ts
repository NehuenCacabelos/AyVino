import { describe, it, expect } from 'vitest';
import {
  matchesVarietal,
  selectDishSuggestedWines,
  selectPairingWines,
} from '@/features/pairings/utils/witnessWineSelection';
import type { CatalogWineItemDto } from '@/types/wine';
import type { WitnessBottle } from '@/data/pairingsData';

describe('witnessWineSelection', () => {
  const samplePreferred: WitnessBottle[] = [
    { winery: 'Bodega Test', label: 'Vino Test Uno', region: 'Luján de Cuyo', vintage: '2021' },
    { winery: 'Bodega Test', label: 'Vino Test Dos', region: 'Valle de Uco', vintage: '2022' },
  ];

  it('selecciona exactamente 4 vinos distintos sin mutar los arrays de entrada', () => {
    const frozenPreferred = Object.freeze([...samplePreferred]);
    const realWines: readonly CatalogWineItemDto[] = Object.freeze([]);

    const result = selectPairingWines({
      realWines,
      preferredBottles: frozenPreferred,
      varietalName: 'Malbec',
      selectionSeed: 'wine:malbec:tradicional',
      limit: 4,
    });

    expect(result).toHaveLength(4);
    const uniqueNames = new Set(result.map((w) => w.name.toLowerCase()));
    expect(uniqueNames.size).toBe(4);
  });

  it('prioriza vinos reales del catálogo y evita duplicados con el pool general', () => {
    const realWine: CatalogWineItemDto = {
      id: 99,
      wineryId: 1,
      wineryName: 'Bodega Real',
      wineryNameText: 'Bodega Real',
      name: 'Reserva Real Malbec',
      description: null,
      wineType: 'Red',
      locationId: 1,
      regionName: 'Gualtallary',
      varietal: 'Malbec',
      vintage: 2021,
      imageId: null,
      imageUrl: null,
      sourceType: 'Official',
      duplicateOfWineId: null,
      averageRating: 4.5,
      reviewCount: 12,
    };

    const result = selectPairingWines({
      realWines: [realWine],
      catalogPool: [realWine],
      preferredBottles: samplePreferred,
      varietalName: 'Malbec',
      selectionSeed: 'wine:malbec:tradicional',
      limit: 4,
    });

    expect(result).toHaveLength(4);
    expect(result.filter((w) => w.id === '99')).toHaveLength(1);
    expect(result[0].name).toBe('Reserva Real Malbec');
  });

  it('varía de forma determinista la selección al cambiar de cepa o estilo', () => {
    const malbecTrad = selectPairingWines({
      realWines: [],
      preferredBottles: samplePreferred,
      varietalName: 'Malbec',
      selectionSeed: 'wine:malbec:tradicional',
      limit: 4,
    });

    const malbecAltura = selectPairingWines({
      realWines: [],
      preferredBottles: samplePreferred,
      varietalName: 'Malbec',
      selectionSeed: 'wine:malbec:altura',
      limit: 4,
    });

    const cabernet = selectPairingWines({
      realWines: [],
      preferredBottles: samplePreferred,
      varietalName: 'Cabernet Sauv.',
      selectionSeed: 'wine:cabernet-sauvignon:clasico',
      limit: 4,
    });

    // Determinista para la misma semilla
    expect(
      selectPairingWines({
        realWines: [],
        preferredBottles: samplePreferred,
        varietalName: 'Malbec',
        selectionSeed: 'wine:malbec:tradicional',
        limit: 4,
      }).map((w) => w.name)
    ).toEqual(malbecTrad.map((w) => w.name));

    // Distinta al cambiar estilo o cepa
    expect(malbecTrad.map((w) => w.name)).not.toEqual(malbecAltura.map((w) => w.name));
    expect(malbecTrad.map((w) => w.name)).not.toEqual(cabernet.map((w) => w.name));
  });

  it('filtra estrictamente por la cepa seleccionada sin mezclar otras cepas ni rosados', () => {
    const mixedCatalog: CatalogWineItemDto[] = [
      {
        id: 201,
        wineryId: 1,
        wineryName: 'Bodega A',
        wineryNameText: 'Bodega A',
        name: 'Gran Malbec Clásico',
        description: null,
        wineType: 'Red',
        locationId: 1,
        regionName: 'Maipú',
        varietal: 'Malbec',
        vintage: 2021,
        imageId: null,
        imageUrl: null,
        sourceType: 'Official',
        duplicateOfWineId: null,
        averageRating: 4.4,
        reviewCount: 5,
      },
      {
        id: 202,
        wineryId: 2,
        wineryName: 'Bodega B',
        wineryNameText: 'Bodega B',
        name: 'Cabernet de Montaña',
        description: null,
        wineType: 'Red',
        locationId: 1,
        regionName: 'Uco',
        varietal: 'Cabernet Sauvignon',
        vintage: 2020,
        imageId: null,
        imageUrl: null,
        sourceType: 'Official',
        duplicateOfWineId: null,
        averageRating: 4.3,
        reviewCount: 4,
      },
      {
        id: 203,
        wineryId: 3,
        wineryName: 'Bodega C',
        wineryNameText: 'Bodega C',
        name: 'Finca Fresca Rosé de Malbec',
        description: null,
        wineType: 'Rose',
        locationId: 1,
        regionName: 'Luján',
        varietal: 'Rosé de Malbec',
        vintage: 2023,
        imageId: null,
        imageUrl: null,
        sourceType: 'Official',
        duplicateOfWineId: null,
        averageRating: 4.1,
        reviewCount: 3,
      },
    ];

    const malbecResult = selectPairingWines({
      realWines: mixedCatalog,
      catalogPool: mixedCatalog,
      preferredBottles: [],
      varietalName: 'Malbec',
      selectionSeed: 'wine:malbec:tradicional',
      limit: 4,
    });

    expect(malbecResult.length).toBeGreaterThan(0);
    expect(malbecResult.length).toBeLessThanOrEqual(4);
    expect(malbecResult.every((wine) => matchesVarietal(wine, 'Malbec'))).toBe(true);
    expect(malbecResult.some((wine) => wine.name.includes('Cabernet'))).toBe(false);
    expect(malbecResult.some((wine) => wine.name.includes('Rosé'))).toBe(false);

    const cabernetOnlyResult = selectPairingWines({
      realWines: [],
      preferredBottles: [],
      varietalName: 'Cabernet Sauv.',
      selectionSeed: 'wine:cabernet-sauvignon:reserva',
      limit: 4,
    });

    expect(cabernetOnlyResult.length).toBeGreaterThan(0);
    expect(cabernetOnlyResult.every((wine) => matchesVarietal(wine, 'Cabernet Sauv.'))).toBe(true);
  });

  it('selecciona vinos sugeridos para un plato cubriendo estilos por afinidad y contraste sin duplicados', () => {
    const result = selectDishSuggestedWines({
      suggestedLinks: [
        { id: 'malbec', label: 'Malbec Tradicional (Crianza)', styleAnchor: 'tradicional' },
        { id: 'cabernet-sauvignon', label: 'Cabernet Sauvignon Reserva' },
        { id: 'cabernet-franc', label: 'Cabernet Franc de Altura' },
        { id: 'blends-de-guarda', label: 'Blend Gran Reserva' },
      ],
      dishWitnessBottles: [
        { winery: 'Bodega Dante Robino', label: "The President's Malbec", region: 'Perdriel', vintage: '2020', catalogWineId: 132 },
        { winery: 'Cadus Wines', label: 'Single Vineyard Finca Las Torcazas Malbec', region: 'Luján de Cuyo', vintage: '2021', catalogWineId: 101 },
      ],
      catalogPool: [],
      selectionSeed: 'food:asado-tira',
      limit: 4,
    });

    expect(result).toHaveLength(4);
    expect(result.some((w) => matchesVarietal(w, 'Malbec'))).toBe(true);
    expect(result.some((w) => matchesVarietal(w, 'Cabernet Sauv.'))).toBe(true);
    expect(result.some((w) => matchesVarietal(w, 'Cabernet Franc'))).toBe(true);
    expect(result.some((w) => matchesVarietal(w, 'Blends de Guarda'))).toBe(true);
    const uniqueNames = new Set(result.map((w) => w.name.toLowerCase()));
    expect(uniqueNames.size).toBe(4);
  });
});
