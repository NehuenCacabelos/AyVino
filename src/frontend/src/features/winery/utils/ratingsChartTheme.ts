import type { SxProps, Theme } from '@mui/material/styles';

/**
 * Tokens cromáticos y tipográficos compartidos para los gráficos de MUI X Charts
 * bajo la estética editorial "Cava Nocturna" de AyVino.
 */
export const RATINGS_CHART_COLORS = {
  gold: '#fbbf24',
  goldSoft: '#fde68a',
  wine: '#9f1239',
  wineDeep: '#722f37',
  rose: '#fb7185',
  card: '#121015',
  border: 'rgba(255,255,255,0.1)',
  grid: 'rgba(255,255,255,0.08)',
  textMuted: '#a18c8c',
} as const;

export const RATINGS_CHART_FONTS = {
  serif: "'EB Garamond', 'Cormorant Garamond', Georgia, serif",
  mono: "'JetBrains Mono', ui-monospace, monospace",
} as const;

/**
 * Estilo reutilizable para ejes, ticks y grillas de MUI X Charts.
 */
export const ratingsChartAxisSx: SxProps<Theme> = {
  '& .MuiChartsAxis-tickLabel': {
    fontFamily: RATINGS_CHART_FONTS.mono,
    fontSize: 10,
    fill: RATINGS_CHART_COLORS.textMuted,
  },
  '& .MuiChartsAxis-line, & .MuiChartsAxis-tick': {
    stroke: RATINGS_CHART_COLORS.grid,
  },
  '& .MuiChartsGrid-line': {
    stroke: RATINGS_CHART_COLORS.grid,
  },
};
