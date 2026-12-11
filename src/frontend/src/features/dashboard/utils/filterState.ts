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
}

export const RATING_FILTER_OPTIONS: readonly RatingFilterOption[] = [
  { label: 'Cualquier puntaje', value: null },
  { label: '★ 4.5+', value: 4.5 },
  { label: '★ 4.0+', value: 4.0 },
  { label: '★ 3.5+', value: 3.5 },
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
