import {
  FOOD_FAMILIES,
  DISH_PAIRINGS,
  WINE_VARIETIES,
  type PairingLink,
  type WitnessBottle,
} from '../../../data/pairingsData';
import { CURATED_WINES } from '../../wines/data/curatedWines';
import {
  catalogWineToDashboardWine,
  resolveBottleKind,
  type CatalogWineItemDto,
  type CuratedWine,
  type DashboardWine,
} from '../../../types/wine';

function normalizeWineKey(name: string): string {
  return name.trim().toLowerCase();
}

export function normalizeVarietalText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.'"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const CANONICAL_VARIETAL_PATTERNS: readonly { key: string; tokens: readonly string[] }[] = [
  { key: 'rosado', tokens: ['vinos rosados', 'rosado', 'rose'] },
  { key: 'naranjo', tokens: ['vinos naranjos', 'naranjo', 'orange'] },
  { key: 'blend', tokens: ['blends de guarda', 'gran corte', 'montchenot', 'blend', 'corte'] },
  { key: 'cabernet-franc', tokens: ['cabernet franc'] },
  { key: 'cabernet-sauvignon', tokens: ['cabernet sauvignon', 'cabernet sauv'] },
  { key: 'sauvignon-blanc', tokens: ['sauvignon blanc'] },
  { key: 'pinot-noir', tokens: ['pinot noir'] },
  { key: 'chardonnay', tokens: ['chardonnay'] },
  { key: 'torrontes', tokens: ['torrontes'] },
  { key: 'malbec', tokens: ['malbec'] },
  { key: 'bonarda', tokens: ['bonarda'] },
  { key: 'syrah', tokens: ['syrah', 'shiraz'] },
  { key: 'merlot', tokens: ['merlot'] },
];

function resolveCanonicalVarietalKey(rawValue?: string): string | undefined {
  if (!rawValue) return undefined;
  const normalized = normalizeVarietalText(rawValue);
  if (!normalized || normalized === 'varietal') return undefined;

  for (const group of CANONICAL_VARIETAL_PATTERNS) {
    if (group.tokens.some((token) => normalized.includes(token))) {
      return group.key;
    }
  }

  return normalized;
}

function inferVarietalFromBottleLabel(label: string): string | undefined {
  const normalized = normalizeVarietalText(label);
  if (!normalized) return undefined;

  if (normalized.includes('rose') || normalized.includes('rosado')) return 'Vinos Rosados';
  if (normalized.includes('naranjo')) return 'Vinos Naranjos';
  if (
    normalized.includes('gran corte') ||
    normalized.includes('montchenot') ||
    normalized.includes('blend')
  ) {
    return 'Blends de Guarda';
  }
  if (normalized.includes('cabernet franc')) return 'Cabernet Franc';
  if (normalized.includes('cabernet sauvignon') || normalized.includes('cabernet sauv')) {
    return 'Cabernet Sauvignon';
  }
  if (normalized.includes('sauvignon blanc')) return 'Sauvignon Blanc';
  if (normalized.includes('pinot noir')) return 'Pinot Noir';
  if (normalized.includes('chardonnay')) return 'Chardonnay';
  if (normalized.includes('torrontes')) return 'Torrontés';
  if (normalized.includes('bonarda')) return 'Bonarda';
  if (normalized.includes('syrah') || normalized.includes('shiraz')) return 'Syrah';
  if (normalized.includes('merlot')) return 'Merlot';
  if (normalized.includes('malbec')) return 'Malbec';

  return undefined;
}

export function matchesVarietal(wine: Pick<DashboardWine, 'name' | 'varietal'>, varietalName?: string): boolean {
  const targetKey = resolveCanonicalVarietalKey(varietalName);
  if (!targetKey) return true;

  const wineVarietalKey = resolveCanonicalVarietalKey(wine.varietal);
  const labelKey = inferVarietalFromBottleLabel(wine.name);
  const canonicalLabelKey = resolveCanonicalVarietalKey(labelKey);

  // Evitar falsos positivos como "Rosé de Malbec" o cortes cuando se filtra una cepa pura
  if (targetKey !== 'rosado' && (wineVarietalKey === 'rosado' || canonicalLabelKey === 'rosado')) {
    return false;
  }
  if (targetKey !== 'blend' && (wineVarietalKey === 'blend' || canonicalLabelKey === 'blend')) {
    return false;
  }

  if (wineVarietalKey) {
    if (wineVarietalKey === targetKey) {
      return true;
    }
    const normalizedVarietal = normalizeVarietalText(wine.varietal);
    const normalizedTarget = normalizeVarietalText(varietalName ?? '');
    if (normalizedTarget && normalizedVarietal.includes(normalizedTarget)) {
      return true;
    }
    if (targetKey === 'cabernet-sauvignon' && normalizedVarietal.includes('cabernet sauvignon')) {
      return true;
    }
    return false;
  }

  if (canonicalLabelKey) {
    return canonicalLabelKey === targetKey;
  }

  const normalizedTarget = normalizeVarietalText(varietalName ?? '');
  return normalizedTarget ? normalizeVarietalText(wine.name).includes(normalizedTarget) : false;
}

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function deterministicOrder<T>(
  items: readonly T[],
  seed: string,
  keyOf: (item: T) => string
): T[] {
  return items
    .map((item) => ({
      item,
      score: hashSeed(`${seed}::${keyOf(item)}`),
    }))
    .toSorted((a, b) => a.score - b.score || keyOf(a.item).localeCompare(keyOf(b.item)))
    .map((entry) => entry.item);
}

export function witnessBottleToDashboardWine(
  bottle: WitnessBottle,
  varietalName?: string
): DashboardWine {
  const parsedYear = Number.parseInt(bottle.vintage ?? '', 10);
  const vintage =
    Number.isFinite(parsedYear) && parsedYear > 0
      ? parsedYear
      : new Date().getFullYear();

  return {
    name: bottle.label,
    winery: bottle.winery,
    region: bottle.region,
    varietal: varietalName || 'Varietal',
    vintage,
    rating: 0,
    bottle: resolveBottleKind(undefined, varietalName),
  };
}

function curatedWineToDashboardWine(wine: CuratedWine): DashboardWine {
  const parsedYear = Number.parseInt(wine.vintage, 10);
  const vintage =
    Number.isFinite(parsedYear) && parsedYear > 0
      ? parsedYear
      : new Date().getFullYear();

  return {
    name: wine.name,
    winery: wine.winery,
    region: wine.region,
    varietal: wine.grape,
    vintage,
    rating: wine.rating ?? 0,
    bottle: resolveBottleKind(undefined, wine.grape),
    imageUrl: wine.imageUrl,
  };
}

function deduplicateWines(wines: readonly DashboardWine[]): DashboardWine[] {
  const seen = new Set<string>();
  return wines.filter((wine) => {
    const key = wine.id
      ? `id:${wine.id}|name:${normalizeWineKey(wine.name)}`
      : `name:${normalizeWineKey(wine.name)}`;
    const nameKey = `name:${normalizeWineKey(wine.name)}`;
    if (seen.has(key) || seen.has(nameKey)) {
      return false;
    }
    seen.add(key);
    seen.add(nameKey);
    return true;
  });
}

export function resolveCatalogSearchTerm(varietalName?: string): string | undefined {
  if (!varietalName) return undefined;
  const key = resolveCanonicalVarietalKey(varietalName);
  switch (key) {
    case 'cabernet-sauvignon':
      return 'Cabernet Sauvignon';
    case 'blend':
      return 'Blend';
    case 'rosado':
      return 'Rosé';
    case 'naranjo':
      return 'Naranjo';
    default:
      return varietalName;
  }
}

/**
 * Construye el conjunto completo e inmutable de vinos cargados en memoria
 * (selección curada + botellas testigo de todas las cepas, familias y platos).
 */
export function getAllLoadedPairingWines(): DashboardWine[] {
  const curated = CURATED_WINES.map(curatedWineToDashboardWine);

  const fromVarieties = Object.values(WINE_VARIETIES).flatMap((variety) =>
    variety.styles.flatMap((style) =>
      style.witnessBottles.map((bottle) =>
        witnessBottleToDashboardWine(bottle, variety.name)
      )
    )
  );

  const fromFamilies = FOOD_FAMILIES.flatMap((family) =>
    family.witnessBottles.map((bottle) =>
      witnessBottleToDashboardWine(
        bottle,
        inferVarietalFromBottleLabel(bottle.label) ?? family.affinities[0]?.label
      )
    )
  );

  const fromDishes = Object.values(DISH_PAIRINGS).flatMap((dish) =>
    dish.witnessBottles.map((bottle) =>
      witnessBottleToDashboardWine(
        bottle,
        inferVarietalFromBottleLabel(bottle.label) ?? dish.affinities[0]?.label
      )
    )
  );

  return deduplicateWines([
    ...curated,
    ...fromVarieties,
    ...fromFamilies,
    ...fromDishes,
  ]);
}

export interface SelectPairingWinesParams {
  realWines: readonly CatalogWineItemDto[];
  catalogPool?: readonly CatalogWineItemDto[];
  preferredBottles: readonly WitnessBottle[];
  varietalName?: string;
  selectionSeed: string;
  limit?: number;
}

/**
 * Selecciona hasta `limit` (4) vinos distintos de la cepa indicada combinando:
 * 1) Vinos reales del catálogo que coinciden estrictamente con la cepa.
 * 2) Etiquetas testigo del estilo y el resto de botellas cargadas de esa misma cepa,
 *    ordenadas de forma pura y determinista según `selectionSeed` para variar por cepa o estilo.
 */
export function selectPairingWines({
  realWines,
  catalogPool = [],
  preferredBottles,
  varietalName,
  selectionSeed,
  limit = 4,
}: SelectPairingWinesParams): DashboardWine[] {
  const mapCatalogItem = (item: CatalogWineItemDto): DashboardWine => {
    const adapted = catalogWineToDashboardWine(item);
    return {
      ...adapted,
      varietal: item.varietal || varietalName || adapted.varietal,
    };
  };

  const matchingReal = realWines
    .map(mapCatalogItem)
    .filter((wine) => matchesVarietal(wine, varietalName));

  const primaryReal = deterministicOrder(
    deduplicateWines(matchingReal),
    selectionSeed,
    (w) => `${w.id ?? ''}:${w.name}`
  );

  const secondaryPool = deduplicateWines(
    [
      ...catalogPool.map(mapCatalogItem),
      ...preferredBottles.map((b) => witnessBottleToDashboardWine(b, varietalName)),
      ...getAllLoadedPairingWines(),
    ].filter((wine) => matchesVarietal(wine, varietalName))
  );

  const primaryNames = new Set(primaryReal.map((w) => normalizeWineKey(w.name)));
  const primaryIds = new Set(primaryReal.map((w) => w.id).filter(Boolean));

  const remainingCandidates = secondaryPool.filter((w) => {
    if (w.id && primaryIds.has(w.id)) return false;
    return !primaryNames.has(normalizeWineKey(w.name));
  });

  const orderedRemaining = deterministicOrder(
    remainingCandidates,
    selectionSeed,
    (w) => `${w.id ?? ''}:${w.winery}:${w.name}`
  );

  return [...primaryReal, ...orderedRemaining].slice(0, limit);
}

export interface SelectDishSuggestedWinesParams {
  suggestedLinks: readonly PairingLink[];
  dishWitnessBottles: readonly WitnessBottle[];
  catalogPool?: readonly CatalogWineItemDto[];
  selectionSeed: string;
  limit?: number;
}

/**
 * Selecciona hasta `limit` (4) vinos de exploración conectados a los estilos/cepas
 * sugeridos para un plato o categoría gastronómica (afinidad y contraste).
 * Prioriza vinos reales del catálogo por cada estilo sugerido y completa sin duplicados
 * con botellas testigo del plato y del estilo correspondiente.
 */
export function selectDishSuggestedWines({
  suggestedLinks,
  dishWitnessBottles,
  catalogPool = [],
  selectionSeed,
  limit = 4,
}: SelectDishSuggestedWinesParams): DashboardWine[] {
  const catalogWines = catalogPool.map((item) => catalogWineToDashboardWine(item));
  const targetVarietalNames = suggestedLinks.map(
    (link) => WINE_VARIETIES[link.id]?.name ?? link.label
  );

  const dishBottles = dishWitnessBottles.map((bottle) =>
    witnessBottleToDashboardWine(
      bottle,
      inferVarietalFromBottleLabel(bottle.label) ?? targetVarietalNames[0]
    )
  );

  const styleBottles = suggestedLinks.flatMap((link) => {
    const variety = WINE_VARIETIES[link.id];
    if (!variety) return [];
    const matchedStyle =
      variety.styles.find((s) => s.styleId === link.styleAnchor) ??
      variety.styles[0];
    return matchedStyle.witnessBottles.map((bottle) =>
      witnessBottleToDashboardWine(bottle, variety.name)
    );
  });

  const candidatePool = deduplicateWines([
    ...catalogWines,
    ...dishBottles,
    ...styleBottles,
    ...getAllLoadedPairingWines(),
  ]);

  const initialSelection = targetVarietalNames.reduce<DashboardWine[]>(
    (acc, targetName) => {
      if (acc.length >= limit) return acc;

      const selectedNames = new Set(acc.map((w) => normalizeWineKey(w.name)));
      const selectedIds = new Set(acc.map((w) => w.id).filter(Boolean));

      const matches = candidatePool.filter(
        (candidate) =>
          matchesVarietal(candidate, targetName) &&
          !(candidate.id && selectedIds.has(candidate.id)) &&
          !selectedNames.has(normalizeWineKey(candidate.name))
      );

      if (matches.length === 0) return acc;

      // Mantener vinos reales del catálogo o testigos directos del plato arriba, variando de forma determinista por plato
      const primaryMatches = matches.filter(
        (m) =>
          Boolean(m.id) ||
          dishBottles.some((d) => normalizeWineKey(d.name) === normalizeWineKey(m.name))
      );
      const poolToOrder = primaryMatches.length > 0 ? primaryMatches : matches;
      const picked = deterministicOrder(
        poolToOrder,
        `${selectionSeed}::${targetName}`,
        (w) => `${w.id ?? ''}:${w.name}`
      )[0];

      return picked ? [...acc, picked] : acc;
    },
    []
  );

  if (initialSelection.length >= limit) {
    return initialSelection.slice(0, limit);
  }

  const chosenNames = new Set(
    initialSelection.map((w) => normalizeWineKey(w.name))
  );
  const chosenIds = new Set(initialSelection.map((w) => w.id).filter(Boolean));

  const extraMatches = deterministicOrder(
    candidatePool.filter((candidate) => {
      if (candidate.id && chosenIds.has(candidate.id)) return false;
      if (chosenNames.has(normalizeWineKey(candidate.name))) return false;
      return targetVarietalNames.some((targetName) =>
        matchesVarietal(candidate, targetName)
      );
    }),
    selectionSeed,
    (w) => `${w.id ?? ''}:${w.name}`
  );

  return [...initialSelection, ...extraMatches].slice(0, limit);
}
