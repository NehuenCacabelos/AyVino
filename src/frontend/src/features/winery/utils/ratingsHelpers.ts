import { getRealWineTypeLabel } from '../../wines/utils/wineTypeUtils';
import type { WineryCatalogResponseDto } from '../types/catalog';
import type { WeeklyReviewCountDto, WineryRatingsOverviewDto } from '../types/ratings';

export type RankingTabValue = 'top' | 'most' | 'cellars';

export interface RecentWeeksComparison {
  current4Weeks: number;
  previous4Weeks: number;
  delta: number;
}

export interface WineTypePerformanceItem {
  wineType: string;
  label: string;
  winesCount: number;
  reviewCount: number;
  weightedRating: number | null;
  cellarsCount: number;
  bottlesCount: number;
}

export type CellarVsRatingYAxisMode = 'rating' | 'reviews';

export interface CellarVsRatingPoint {
  wineId: number;
  name: string;
  typeLabel: string;
  year: number | null;
  usersCount: number;
  bottlesCount: number;
  reviewCount: number;
  averageRating: number | null;
  yValue: number;
}

export interface CellarVsRatingDataset {
  mode: CellarVsRatingYAxisMode;
  points: CellarVsRatingPoint[];
}

const SPANISH_SHORT_MONTHS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const;

function parseIsoUtcDate(isoDate: string): Date | null {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formatea una fecha ISO de inicio de semana en formato corto legible para ejes (ej. "14 oct").
 */
export function formatWeekAxisLabel(isoDate: string): string {
  const parsed = parseIsoUtcDate(isoDate);
  if (!parsed) {
    return isoDate;
  }
  const day = parsed.getUTCDate();
  const month = SPANISH_SHORT_MONTHS[parsed.getUTCMonth()] ?? '';
  return `${day} ${month}`;
}

/**
 * Formatea una fecha ISO de inicio de semana para tooltips (ej. "Semana del 14 oct").
 */
export function formatWeekTooltip(isoDate: string): string {
  const parsed = parseIsoUtcDate(isoDate);
  if (!parsed) {
    return `Semana del ${isoDate}`;
  }
  return `Semana del ${formatWeekAxisLabel(isoDate)}`;
}

/**
 * Calcula el máximo del eje de valores agregando un margen porcentual,
 * con piso mínimo de 1 para evitar dominios degenerados cuando todos los valores son 0.
 */
export function getAxisMax(values: readonly number[], margin: number): number {
  const safeValues = values.filter((v) => Number.isFinite(v) && v > 0);
  if (safeValues.length === 0) {
    return 1;
  }
  const maxVal = Math.max(...safeValues);
  const safeMargin = Number.isFinite(margin) && margin > 0 ? margin : 0;
  return Math.max(1, maxVal * (1 + safeMargin));
}

/**
 * Devuelve los índices (base 0) que alcanzan el valor máximo positivo de la serie.
 * Si el arreglo está vacío o el máximo es <= 0, devuelve [].
 */
export function getLeaderIndexes(values: readonly number[]): number[] {
  if (values.length === 0) {
    return [];
  }
  const maxVal = Math.max(...values);
  if (!Number.isFinite(maxVal) || maxVal <= 0) {
    return [];
  }
  return values.reduce<number[]>((acc, val, idx) => (val === maxVal ? [...acc, idx] : acc), []);
}

/**
 * Deriva la pestaña efectiva del ranking sin usar estado duplicado:
 * respeta la selección del usuario o cae en 'top' si hay vinos con >= 5 reseñas,
 * luego 'most' si hay reseñas o 'cellars' si solo hay presencia en cavas.
 */
export function resolveRankingTab(
  selected: RankingTabValue | null,
  topRated: readonly unknown[],
  mostReviewed: readonly unknown[] = [],
  mostInCellars: readonly unknown[] = [],
): RankingTabValue {
  if (selected !== null) {
    return selected;
  }
  if (topRated.length > 0) {
    return 'top';
  }
  if (mostReviewed.length === 0 && mostInCellars.length > 0) {
    return 'cellars';
  }
  return 'most';
}

/**
 * Compara las últimas 4 semanas frente a las 4 semanas inmediatamente anteriores
 * sobre la serie semanal continua de 12 semanas.
 */
export function computeRecentFourWeeksComparison(
  reviewsByWeek: readonly WeeklyReviewCountDto[],
): RecentWeeksComparison | null {
  if (reviewsByWeek.length < 8) {
    return null;
  }
  const recentSlice = reviewsByWeek.slice(-4);
  const previousSlice = reviewsByWeek.slice(-8, -4);
  const current4Weeks = recentSlice.reduce((sum, item) => sum + item.count, 0);
  const previous4Weeks = previousSlice.reduce((sum, item) => sum + item.count, 0);
  return {
    current4Weeks,
    previous4Weeks,
    delta: current4Weeks - previous4Weeks,
  };
}

/**
 * Consolida el desempeño por tipo de vino combinando el catálogo propio (si está disponible)
 * con las listas de puntajes y cavas recibidas desde ratings-overview.
 */
export function buildWineTypePerformance(
  overview: WineryRatingsOverviewDto,
  catalog: WineryCatalogResponseDto | null,
): WineTypePerformanceItem[] {
  const cellarsByWineId = new Map(
    overview.mostInCellars.map((item) => [item.wineId, item]),
  );

  interface AggregatedWine {
    wineId: number;
    wineType: string;
    reviewCount: number;
    averageRating: number | null;
    usersCount: number;
    bottlesCount: number;
  }

  const mergedByWineId = new Map<number, AggregatedWine>();

  if (catalog && catalog.wines.length > 0) {
    for (const wine of catalog.wines) {
      const cellar = cellarsByWineId.get(wine.id);
      mergedByWineId.set(wine.id, {
        wineId: wine.id,
        wineType: wine.wineType,
        reviewCount: wine.reviewCount,
        averageRating: wine.averageRating ?? null,
        usersCount: cellar?.usersCount ?? 0,
        bottlesCount: cellar?.bottlesCount ?? 0,
      });
    }
  } else {
    for (const ranked of [...overview.topRated, ...overview.mostReviewed]) {
      const cellar = cellarsByWineId.get(ranked.wineId);
      const existing = mergedByWineId.get(ranked.wineId);
      mergedByWineId.set(ranked.wineId, {
        wineId: ranked.wineId,
        wineType: ranked.wineType,
        reviewCount: Math.max(existing?.reviewCount ?? 0, ranked.reviewCount),
        averageRating: ranked.averageRating ?? existing?.averageRating ?? null,
        usersCount: cellar?.usersCount ?? existing?.usersCount ?? 0,
        bottlesCount: cellar?.bottlesCount ?? existing?.bottlesCount ?? 0,
      });
    }
  }

  for (const cellar of overview.mostInCellars) {
    const existing = mergedByWineId.get(cellar.wineId);
    if (!existing) {
      mergedByWineId.set(cellar.wineId, {
        wineId: cellar.wineId,
        wineType: cellar.wineType,
        reviewCount: 0,
        averageRating: null,
        usersCount: cellar.usersCount,
        bottlesCount: cellar.bottlesCount,
      });
    } else if (existing.usersCount === 0 && existing.bottlesCount === 0) {
      mergedByWineId.set(cellar.wineId, {
        ...existing,
        usersCount: cellar.usersCount,
        bottlesCount: cellar.bottlesCount,
      });
    }
  }

  interface Bucket {
    wineType: string;
    winesCount: number;
    reviewCount: number;
    ratingWeightedSum: number;
    ratingWeightTotal: number;
    cellarsCount: number;
    bottlesCount: number;
  }

  const buckets = new Map<string, Bucket>();

  for (const wine of mergedByWineId.values()) {
    const current = buckets.get(wine.wineType) ?? {
      wineType: wine.wineType,
      winesCount: 0,
      reviewCount: 0,
      ratingWeightedSum: 0,
      ratingWeightTotal: 0,
      cellarsCount: 0,
      bottlesCount: 0,
    };

    const hasValidRating = wine.averageRating !== null && wine.reviewCount > 0;
    buckets.set(wine.wineType, {
      wineType: wine.wineType,
      winesCount: current.winesCount + 1,
      reviewCount: current.reviewCount + wine.reviewCount,
      ratingWeightedSum:
        current.ratingWeightedSum + (hasValidRating ? (wine.averageRating ?? 0) * wine.reviewCount : 0),
      ratingWeightTotal:
        current.ratingWeightTotal + (hasValidRating ? wine.reviewCount : 0),
      cellarsCount: current.cellarsCount + wine.usersCount,
      bottlesCount: current.bottlesCount + wine.bottlesCount,
    });
  }

  return Array.from(buckets.values())
    .map((bucket) => ({
      wineType: bucket.wineType,
      label: getRealWineTypeLabel(bucket.wineType),
      winesCount: bucket.winesCount,
      reviewCount: bucket.reviewCount,
      weightedRating:
        bucket.ratingWeightTotal > 0
          ? Number((bucket.ratingWeightedSum / bucket.ratingWeightTotal).toFixed(1))
          : null,
      cellarsCount: bucket.cellarsCount,
      bottlesCount: bucket.bottlesCount,
    }))
    .filter((item) => item.reviewCount > 0 || item.cellarsCount > 0)
    .sort((a, b) => {
      const activityDiff = (b.reviewCount + b.cellarsCount) - (a.reviewCount + a.cellarsCount);
      if (activityDiff !== 0) {
        return activityDiff;
      }
      return b.winesCount - a.winesCount;
    });
}

/**
 * Cruza presencia en cavas con calificación promedio (o cantidad de reseñas si ninguna
 * etiqueta alcanzó todavía el mínimo de 5 reseñas para publicar promedio).
 */
export function buildCellarVsRatingPoints(
  overview: WineryRatingsOverviewDto,
  catalog: WineryCatalogResponseDto | null,
): CellarVsRatingDataset {
  interface MergedPoint {
    wineId: number;
    name: string;
    typeLabel: string;
    year: number | null;
    usersCount: number;
    bottlesCount: number;
    reviewCount: number;
    averageRating: number | null;
  }

  const byWineId = new Map<number, MergedPoint>();

  if (catalog) {
    for (const wine of catalog.wines) {
      const latestYear = wine.vintages.reduce<number | null>((maxYear, vintage) => {
        const yearValue = vintage.year ?? null;
        if (yearValue !== null && (maxYear === null || yearValue > maxYear)) {
          return yearValue;
        }
        return maxYear;
      }, null);
      byWineId.set(wine.id, {
        wineId: wine.id,
        name: wine.name,
        typeLabel: getRealWineTypeLabel(wine.wineType),
        year: latestYear,
        usersCount: 0,
        bottlesCount: 0,
        reviewCount: wine.reviewCount,
        averageRating: wine.averageRating ?? null,
      });
    }
  }

  for (const ranked of [...overview.mostReviewed, ...overview.topRated]) {
    const existing = byWineId.get(ranked.wineId);
    byWineId.set(ranked.wineId, {
      wineId: ranked.wineId,
      name: ranked.name,
      typeLabel: getRealWineTypeLabel(ranked.wineType),
      year: ranked.year ?? existing?.year ?? null,
      usersCount: existing?.usersCount ?? 0,
      bottlesCount: existing?.bottlesCount ?? 0,
      reviewCount: Math.max(existing?.reviewCount ?? 0, ranked.reviewCount),
      averageRating: ranked.averageRating ?? existing?.averageRating ?? null,
    });
  }

  for (const cellar of overview.mostInCellars) {
    const existing = byWineId.get(cellar.wineId);
    byWineId.set(cellar.wineId, {
      wineId: cellar.wineId,
      name: existing?.name ?? cellar.name,
      typeLabel: existing?.typeLabel ?? getRealWineTypeLabel(cellar.wineType),
      year: cellar.year ?? existing?.year ?? null,
      usersCount: cellar.usersCount,
      bottlesCount: cellar.bottlesCount,
      reviewCount: existing?.reviewCount ?? 0,
      averageRating: existing?.averageRating ?? null,
    });
  }

  const activeWines = Array.from(byWineId.values()).filter(
    (item) => item.usersCount > 0 || item.reviewCount > 0,
  );
  const ratedWines = activeWines.filter((item) => item.averageRating !== null);

  if (ratedWines.length > 0) {
    return {
      mode: 'rating',
      points: ratedWines.map((item) => ({
        ...item,
        yValue: item.averageRating!,
      })),
    };
  }

  return {
    mode: 'reviews',
    points: activeWines.map((item) => ({
      ...item,
      yValue: item.reviewCount,
    })),
  };
}
