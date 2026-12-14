export type RankingTabValue = 'top' | 'most';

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
 * respeta la selección del usuario o cae en 'top' si hay vinos con >= 5 reseñas, sino 'most'.
 */
export function resolveRankingTab(
  selected: RankingTabValue | null,
  topRated: readonly unknown[],
): RankingTabValue {
  if (selected !== null) {
    return selected;
  }
  return topRated.length > 0 ? 'top' : 'most';
}
