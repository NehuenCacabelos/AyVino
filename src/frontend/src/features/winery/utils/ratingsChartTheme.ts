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
 * Estilo reutilizable para tarjetas de análisis de bodega ("Cava Nocturna").
 */
export const ratingsCardSx: SxProps<Theme> = {
  height: '100%',
  borderRadius: 4,
  bgcolor: RATINGS_CHART_COLORS.card,
  border: `1px solid ${RATINGS_CHART_COLORS.border}`,
  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.45)',
};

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

/**
 * Estilo oscuro coherente para tooltips de MUI X Charts.
 */
export const ratingsChartTooltipSlotProps = {
  tooltip: {
    sx: {
      '& .MuiChartsTooltip-paper': {
        bgcolor: '#18141c',
        border: `1px solid ${RATINGS_CHART_COLORS.border}`,
        borderRadius: 2,
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.65)',
      },
      '& .MuiChartsTooltip-labelCell, & .MuiChartsTooltip-axisValueCell': {
        color: RATINGS_CHART_COLORS.textMuted,
        fontFamily: RATINGS_CHART_FONTS.mono,
        fontSize: '0.7rem',
      },
      '& .MuiChartsTooltip-valueCell': {
        color: RATINGS_CHART_COLORS.goldSoft,
        fontFamily: RATINGS_CHART_FONTS.mono,
        fontSize: '0.75rem',
        fontWeight: 600,
      },
    },
  },
};
