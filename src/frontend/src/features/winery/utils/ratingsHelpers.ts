import type { WeeklyReviewCountDto, WineryRatingsOverviewDto } from '../types/ratings';

export type RankingTabValue = 'top' | 'most' | 'cellars';

export interface WeeklyComparison {
  currentWeek: number;
  previousWeek: number;
  delta: number;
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
 * Formatea una fecha ISO de inicio de semana en formato compacto "D/M" (ej. "28/9")
 * para mostrar todas las semanas en el eje X sin solapamientos.
 */
export function formatWeekAxisLabel(isoDate: string): string {
  const parsed = parseIsoUtcDate(isoDate);
  if (!parsed) {
    return isoDate;
  }
  const day = parsed.getUTCDate();
  const month = parsed.getUTCMonth() + 1;
  return `${day}/${month}`;
}

/**
 * Formatea una fecha ISO de inicio de semana para tooltips (ej. "Semana del 14 oct").
 */
export function formatWeekTooltip(isoDate: string): string {
  const parsed = parseIsoUtcDate(isoDate);
  if (!parsed) {
    return `Semana del ${isoDate}`;
  }
  const day = parsed.getUTCDate();
  const month = SPANISH_SHORT_MONTHS[parsed.getUTCMonth()] ?? '';
  return `Semana del ${day} ${month}`;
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
 * Compara la última semana frente a la semana inmediatamente anterior
 * sobre la serie semanal continua.
 */
export function computeLatestWeekComparison(
  reviewsByWeek: readonly WeeklyReviewCountDto[],
): WeeklyComparison | null {
  if (reviewsByWeek.length < 2) {
    return null;
  }
  const currentWeek = reviewsByWeek[reviewsByWeek.length - 1]?.count ?? 0;
  const previousWeek = reviewsByWeek[reviewsByWeek.length - 2]?.count ?? 0;
  return {
    currentWeek,
    previousWeek,
    delta: currentWeek - previousWeek,
  };
}

/**
 * Calcula una altura estable en escritorio (lg+) para la Fila 2 usando la lista
 * más larga entre las 3 pestañas del ranking, de modo que ni Ranking ni Últimas reseñas
 * cambien de tamaño al alternar de solapa.
 */
export function getStableRankingRowHeightPx(overview: WineryRatingsOverviewDto): number {
  const maxTabItems = Math.max(
    Math.min(overview.topRated.length, 10),
    Math.min(overview.mostReviewed.length, 10),
    Math.min(overview.mostInCellars.length, 10),
  );
  return Math.min(640, Math.max(380, 112 + maxTabItems * 90));
}
