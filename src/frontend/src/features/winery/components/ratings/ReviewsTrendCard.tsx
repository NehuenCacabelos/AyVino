import { Box, Card, CardContent, Stack, Typography, useMediaQuery } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import type { WeeklyReviewCountDto } from '../../types/ratings';
import {
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
  ratingsCardSx,
  ratingsCardTitleSx,
  ratingsChartTooltipSlotProps,
} from '../../utils/ratingsChartTheme';
import { getAxisMax } from '../../utils/ratingsHelpers';

export interface ReviewsTrendCardProps {
  reviewsByWeek: WeeklyReviewCountDto[];
  reviewsLast30Days: number;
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

function formatWeekTooltip(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return `Semana del ${isoDate}`;
  }
  const day = parsed.getUTCDate();
  const month = SPANISH_SHORT_MONTHS[parsed.getUTCMonth()] ?? '';
  return `Semana del ${day} ${month}`;
}

/**
 * Tarjeta de tendencia semanal (12 semanas) en barras apiladas con eje base visible.
 */
export default function ReviewsTrendCard({
  reviewsByWeek,
  reviewsLast30Days,
}: ReviewsTrendCardProps) {
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const weekStarts = reviewsByWeek.map((item) => item.weekStart);
  const counts = reviewsByWeek.map((item) => item.count);
  const lastIndex = reviewsByWeek.length - 1;

  // Separar semanas anteriores de la semana actual en dos series apiladas para destacar la semana vigente.
  const previousWeeksData = reviewsByWeek.map((item, idx) => (idx < lastIndex ? item.count : 0));
  const currentWeekData = reviewsByWeek.map((item, idx) => (idx === lastIndex ? item.count : 0));
  const axisMax = getAxisMax(counts, 0.15);

  const chartDescription = `Tendencia semanal de reseñas de las últimas 12 semanas. ${reviewsLast30Days} reseñas en los últimos 30 días.`;

  const formatTooltipCount = (value: number | null, dataIndex: number): string => {
    const count = value ?? 0;
    const weekLabel = formatWeekTooltip(weekStarts[dataIndex] ?? '');
    return `${weekLabel}: ${count} ${count === 1 ? 'reseña' : 'reseñas'}`;
  };

  return (
    <Card sx={{ ...ratingsCardSx, height: '100%' }}>
      <CardContent
        sx={{
          p: 2.5,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <Stack spacing={1}>
          <Typography component="h2" sx={ratingsCardTitleSx}>
            Tendencia reciente
          </Typography>

          <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
            <Typography
              component="span"
              sx={{
                fontFamily: RATINGS_CHART_FONTS.serif,
                fontSize: '2.25rem',
                fontWeight: 600,
                lineHeight: 1,
                color: RATINGS_CHART_COLORS.textPrimary,
              }}
            >
              {reviewsLast30Days}
            </Typography>
            <Typography variant="body2" sx={{ color: RATINGS_CHART_COLORS.textSecondary }}>
              reseñas en los últimos 30 días
            </Typography>
          </Stack>
        </Stack>

        <Box sx={{ my: 1.5 }}>
          {reviewsByWeek.length > 0 ? (
            <BarChart
              height={80}
              hideLegend
              borderRadius={3}
              skipAnimation={prefersReducedMotion}
              margin={{ top: 6, right: 4, bottom: 8, left: 4 }}
              xAxis={[
                {
                  scaleType: 'band',
                  data: weekStarts,
                  position: 'bottom',
                  height: 8,
                  disableTicks: true,
                  tickLabelStyle: { display: 'none' },
                  categoryGapRatio: 0.32,
                  valueFormatter: (value) => formatWeekTooltip(String(value)),
                },
              ]}
              yAxis={[{ position: 'none', min: 0, max: axisMax }]}
              series={[
                {
                  id: 'previous-weeks',
                  label: 'Semanas anteriores',
                  data: previousWeeksData,
                  stack: 'weekly',
                  color: 'rgba(180, 140, 54, 0.35)',
                  valueFormatter: (value, context) =>
                    context.dataIndex < lastIndex ? formatTooltipCount(value, context.dataIndex) : null,
                },
                {
                  id: 'current-week',
                  label: 'Esta semana',
                  data: currentWeekData,
                  stack: 'weekly',
                  color: RATINGS_CHART_COLORS.gold,
                  valueFormatter: (value, context) =>
                    context.dataIndex === lastIndex ? formatTooltipCount(value, context.dataIndex) : null,
                },
              ]}
              slotProps={ratingsChartTooltipSlotProps}
              aria-label={chartDescription}
              title="Tendencia semanal de reseñas"
              desc={chartDescription}
              sx={{
                '& .MuiChartsAxis-line': {
                  stroke: RATINGS_CHART_COLORS.baseline,
                  strokeWidth: 1,
                },
                '& .MuiChartsAxis-tick, & .MuiChartsAxis-tickLabel': {
                  display: 'none',
                },
              }}
            />
          ) : (
            <Box
              sx={{
                height: 80,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderBottom: `1px solid ${RATINGS_CHART_COLORS.baseline}`,
              }}
            >
              <Typography variant="caption" sx={{ color: RATINGS_CHART_COLORS.textMuted }}>
                Sin historial semanal disponible
              </Typography>
            </Box>
          )}
        </Box>

        <Stack
          direction="row"
          sx={{
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography
            variant="caption"
            sx={{
              fontFamily: RATINGS_CHART_FONTS.mono,
              fontSize: '0.6875rem',
              color: RATINGS_CHART_COLORS.textMuted,
            }}
          >
            hace 12 sem
          </Typography>
          <Typography
            variant="caption"
            sx={{
              fontFamily: RATINGS_CHART_FONTS.mono,
              fontSize: '0.6875rem',
              color: RATINGS_CHART_COLORS.textMuted,
            }}
          >
            esta sem
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
