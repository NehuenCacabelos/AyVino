export const QUICK_FILTER_CHIPS = [
  'Todos',
  'Malbec',
  'Cabernet Sauvignon',
  'Blancos',
  'Espumantes',
  'Mendoza',
  'Salta',
  'Patagonia',
] as const;

export type QuickFilterChip = (typeof QUICK_FILTER_CHIPS)[number];

export interface RatingFilterOption {
  label: string;
  value: number | null;
  minRating: number | null;
  maxRating: number | null;
}

export const RATING_FILTER_OPTIONS: readonly RatingFilterOption[] = [
  { label: 'Cualquier puntaje', value: null, minRating: null, maxRating: null },
  { label: '★ 4.5+', value: 4.5, minRating: 4.5, maxRating: null },
  { label: '★ 4.0+', value: 4.0, minRating: 4.0, maxRating: null },
  { label: '★ 3.5+', value: 3.5, minRating: 3.5, maxRating: null },
  { label: 'Menor puntaje (≤ 2.0 ★)', value: null, minRating: null, maxRating: 2.0 },
];

export function normalizeFilterLabel(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function isPatagoniaRegion(region: string): boolean {
  const norm = normalizeFilterLabel(region);
  return norm === 'patagonia' || norm.includes('rio negro') || norm.includes('neuquen');
}
