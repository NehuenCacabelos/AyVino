import type { WeeklyReviewCountDto } from '../types/ratings';

export type RankingTabValue = 'top' | 'most' | 'cellars';

export interface RecentWeeksComparison {
  current4Weeks: number;
  previous4Weeks: number;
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
