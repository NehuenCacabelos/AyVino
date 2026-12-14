import { Box, Card, CardContent, Divider, Stack, Typography, useMediaQuery, useTheme } from '@mui/material';
import { LineChart } from '@mui/x-charts/LineChart';
import type { WeeklyReviewCountDto } from '../../types/ratings';
import {
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
  ratingsCardSx,
  ratingsCardTitleSx,
  ratingsChartAxisSx,
  ratingsChartTooltipSlotProps,
} from '../../utils/ratingsChartTheme';
import {
  computeLatestWeekComparison,
  formatWeekAxisLabel,
  formatWeekTooltip,
  getAxisMax,
} from '../../utils/ratingsHelpers';

export interface ActivityTrendCardProps {
  reviewsLast30Days: number;
  totalReviews: number;
  reviewedWines: number;
  totalCatalogLabels?: number | null;
  reviewsByWeek: WeeklyReviewCountDto[];
}

/**
 * Tarjeta de actividad reciente: combina indicadores de lectura inmediata
 * con una serie semanal legible de área/línea mostrando todas las semanas.
 */
export default function ActivityTrendCard({
  reviewsLast30Days,
  totalReviews,
  reviewedWines,
  totalCatalogLabels = null,
  reviewsByWeek,
}: ActivityTrendCardProps) {
  const theme = useTheme();
  const isCompact = useMediaQuery(theme.breakpoints.down('sm'));
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const weekStarts = reviewsByWeek.map((item) => item.weekStart);
  const counts = reviewsByWeek.map((item) => item.count);
  const comparison = computeLatestWeekComparison(reviewsByWeek);
  const yAxisMax = Math.max(2, Math.ceil(getAxisMax(counts, 0.25)));

  const hasTotalLabels =
    totalCatalogLabels !== null && totalCatalogLabels > 0 && totalCatalogLabels >= reviewedWines;
  const chartDescription =
    `Actividad de la bodega: ${reviewsLast30Days} reseñas en los últimos 30 días, ${totalReviews} en total. ` +
    `Evolución semana a semana de las últimas ${reviewsByWeek.length} semanas.`;

  return (
    <Card sx={{ ...ratingsCardSx, height: '100%' }}>
      <CardContent
        sx={{
          p: 2.5,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Stack spacing={1.5}>
          <Typography component="h2" sx={ratingsCardTitleSx}>
            Actividad
          </Typography>

          {/* Indicador principal + comparativa semanal */}
          <Stack spacing={0.5}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
              <Typography
                component="span"
                sx={{
                  fontFamily: RATINGS_CHART_FONTS.serif,
                  fontSize: { xs: '2.35rem', sm: '2.65rem' },
                  fontWeight: 600,
                  lineHeight: 1,
                  color: RATINGS_CHART_COLORS.textPrimary,
                }}
              >
                {reviewsLast30Days}
              </Typography>
              <Typography variant="body2" sx={{ color: RATINGS_CHART_COLORS.textSecondary }}>
                {reviewsLast30Days === 1
                  ? 'reseña en los últimos 30 días'
                  : 'reseñas en los últimos 30 días'}
              </Typography>
            </Stack>

            {comparison !== null && (
              <Typography variant="caption" sx={{ color: RATINGS_CHART_COLORS.textBody }}>
                {comparison.delta > 0 ? (
                  <>
                    <Box
                      component="span"
                      sx={{ color: RATINGS_CHART_COLORS.champagne, mr: 0.75 }}
                      aria-hidden="true"
                    >
                      ▲
                    </Box>
                    {comparison.delta} más esta semana que la semana anterior
                  </>
                ) : comparison.delta < 0 ? (
                  <>
                    <Box
                      component="span"
                      sx={{ color: RATINGS_CHART_COLORS.rose, mr: 0.75 }}
                      aria-hidden="true"
                    >
                      ▼
                    </Box>
                    {Math.abs(comparison.delta)} menos esta semana que la semana anterior
                  </>
                ) : (
                  `Esta semana: ${comparison.currentWeek} ${comparison.currentWeek === 1 ? 'reseña' : 'reseñas'} (igual que la semana anterior)`
                )}
              </Typography>
            )}
          </Stack>

          <Divider sx={{ borderColor: RATINGS_CHART_COLORS.grid }} />

          {/* KPIs secundarios */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 2,
            }}
          >
            <Box>
              <Typography
                sx={{
                  fontFamily: RATINGS_CHART_FONTS.serif,
                  fontSize: '1.75rem',
                  fontWeight: 600,
                  lineHeight: 1.1,
                  color: RATINGS_CHART_COLORS.textPrimary,
                }}
              >
                {totalReviews}
              </Typography>
              <Typography variant="caption" sx={{ color: RATINGS_CHART_COLORS.textSecondary }}>
                reseñas en total
              </Typography>
            </Box>

            <Box>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'baseline' }}>
                <Typography
                  component="span"
                  sx={{
                    fontFamily: RATINGS_CHART_FONTS.serif,
                    fontSize: '1.75rem',
                    fontWeight: 600,
                    lineHeight: 1.1,
                    color: RATINGS_CHART_COLORS.textPrimary,
                  }}
                >
                  {reviewedWines}
                </Typography>
                {hasTotalLabels && (
                  <Typography
                    component="span"
                    sx={{
                      fontFamily: RATINGS_CHART_FONTS.serif,
                      fontSize: '1.25rem',
                      color: RATINGS_CHART_COLORS.textSecondary,
                    }}
                  >
                    de {totalCatalogLabels}
                  </Typography>
                )}
              </Stack>
              <Typography variant="caption" sx={{ color: RATINGS_CHART_COLORS.textSecondary }}>
                {reviewedWines === 1 && !hasTotalLabels
                  ? 'etiqueta con reseñas'
                  : 'etiquetas con reseñas'}
              </Typography>
            </Box>
          </Box>
        </Stack>

        {/* Serie temporal semanal con todas las semanas visibles */}
        <Box>
          <Typography
            variant="caption"
            sx={{
              display: 'block',
              mb: 0.5,
              fontFamily: RATINGS_CHART_FONTS.mono,
              fontSize: '0.6875rem',
              color: RATINGS_CHART_COLORS.textMuted,
            }}
          >
            Reseñas por semana (últimas {reviewsByWeek.length || 12} semanas)
          </Typography>

          {reviewsByWeek.length > 0 ? (
            <LineChart
              height={152}
              hideLegend
              grid={{ horizontal: true }}
              skipAnimation={prefersReducedMotion}
              margin={{ top: 10, right: 18, bottom: 26, left: 4 }}
              xAxis={[
                {
                  scaleType: 'point',
                  data: weekStarts,
                  tickInterval: (_value, index) =>
                    isCompact ? index % 2 === 0 || index === weekStarts.length - 1 : true,
                  tickLabelStyle: isCompact ? { fontSize: 9 } : { fontSize: 10 },
                  valueFormatter: (value, context) =>
                    context.location === 'tooltip'
                      ? formatWeekTooltip(String(value))
                      : formatWeekAxisLabel(String(value)),
                },
              ]}
              yAxis={[
                {
                  min: 0,
                  max: yAxisMax,
                  width: 28,
                  tickMinStep: 1,
                  valueFormatter: (value: number) => `${Math.round(value)}`,
                },
              ]}
              series={[
                {
                  id: 'weekly-reviews',
                  label: 'Reseñas',
                  data: counts,
                  color: RATINGS_CHART_COLORS.gold,
                  area: true,
                  curve: 'monotoneX',
                  showMark: true,
                  valueFormatter: (value) => {
                    const n = value ?? 0;
                    return `${n} ${n === 1 ? 'reseña' : 'reseñas'}`;
                  },
                },
              ]}
              slotProps={ratingsChartTooltipSlotProps}
              aria-label={chartDescription}
              title="Reseñas por semana"
              desc={chartDescription}
              sx={{
                ...ratingsChartAxisSx,
                '& .MuiAreaElement-root': {
                  fillOpacity: 0.18,
                },
                '& .MuiLineElement-root': {
                  strokeWidth: 2.25,
                },
                '& .MuiMarkElement-root': {
                  fill: RATINGS_CHART_COLORS.card,
                  stroke: RATINGS_CHART_COLORS.gold,
                  strokeWidth: 2,
                  r: 3.5,
                },
              }}
            />
          ) : (
            <Typography
              variant="body2"
              sx={{ py: 3, textAlign: 'center', color: RATINGS_CHART_COLORS.textMuted }}
            >
              Sin historial semanal disponible
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
