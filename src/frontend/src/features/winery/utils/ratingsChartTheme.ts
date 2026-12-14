import type { SxProps, Theme } from '@mui/material/styles';

/**
 * Tokens cromáticos y tipográficos finales para /bodega/puntajes ("Cava Nocturna").
 * Regla de un solo amarillo por rol:
 * - champagne (#fde68a): puntaje (arco del gauge, estrellas, reseñas en ranking y puesto 1).
 * - gold (#b48c36): tendencia semanal y barras finas de progreso del ranking.
 */
export const RATINGS_CHART_COLORS = {
  card: '#121015',
  border: 'rgba(255,255,255,0.1)',
  track: '#1c1c22',
  baseline: '#2a2a30',
  grid: 'rgba(255,255,255,0.06)',
  textPrimary: '#f5f5f5',
  textBody: '#d4d4d4',
  textSecondary: '#a3a3a3',
  textMuted: '#737373',
  champagne: '#fde68a',
  gold: '#b48c36',
  wine: '#a24a55',
  wineLight: '#c46a76',
  wineAvatar: '#722f37',
  rose: '#fda4af',
  starEmpty: '#404040',
  thumbBg: '#1c1917',
} as const;

export const RATINGS_CHART_FONTS = {
  serif: "'EB Garamond', 'Cormorant Garamond', Georgia, serif",
  mono: "'JetBrains Mono', ui-monospace, monospace",
} as const;

/**
 * Estilo reutilizable para tarjetas de análisis de bodega ("Cava Nocturna").
 */
export const ratingsCardSx: SxProps<Theme> = {
  borderRadius: 4,
  bgcolor: RATINGS_CHART_COLORS.card,
  border: `1px solid ${RATINGS_CHART_COLORS.border}`,
  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.45)',
};

/**
 * Estilo uniforme de título de card heredado de la cinta de métricas (WineryKpiRibbon).
 */
export const ratingsCardTitleSx: SxProps<Theme> = {
  fontFamily: RATINGS_CHART_FONTS.mono,
  fontSize: '0.625rem',
  letterSpacing: '0.2em',
  textTransform: 'uppercase',
  color: RATINGS_CHART_COLORS.textSecondary,
  fontWeight: 500,
};

/**
 * Estilo reutilizable para ejes, ticks y grillas de MUI X Charts.
 */
export const ratingsChartAxisSx: SxProps<Theme> = {
  '& .MuiChartsAxis-tickLabel': {
    fontFamily: RATINGS_CHART_FONTS.mono,
    fontSize: 10,
    fill: RATINGS_CHART_COLORS.textSecondary,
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
        color: RATINGS_CHART_COLORS.textSecondary,
        fontFamily: RATINGS_CHART_FONTS.mono,
        fontSize: '0.7rem',
      },
      '& .MuiChartsTooltip-valueCell': {
        color: RATINGS_CHART_COLORS.textPrimary,
        fontFamily: RATINGS_CHART_FONTS.mono,
        fontSize: '0.75rem',
        fontWeight: 600,
      },
    },
  },
};
