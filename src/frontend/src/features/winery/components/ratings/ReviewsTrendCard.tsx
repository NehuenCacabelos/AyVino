import { Box, Card, CardContent, Stack, Typography, useMediaQuery } from '@mui/material';
import { SparkLineChart } from '@mui/x-charts/SparkLineChart';
import type { WeeklyReviewCountDto } from '../../types/ratings';
import {
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
  ratingsCardSx,
  ratingsChartTooltipSlotProps,
} from '../../utils/ratingsChartTheme';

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
 * Tarjeta de tendencia semanal (últimas 12 semanas) y actividad en los últimos 30 días.
 */
export default function ReviewsTrendCard({
  reviewsByWeek,
  reviewsLast30Days,
}: ReviewsTrendCardProps) {
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const hasActivity = reviewsByWeek.length > 0 && reviewsByWeek.some((item) => item.count > 0);
  const counts = reviewsByWeek.map((item) => item.count);
  const weekStarts = reviewsByWeek.map((item) => item.weekStart);

  const chartDescription = `Tendencia de reseñas de las últimas 12 semanas. ${reviewsLast30Days} reseñas en los últimos 30 días.`;

  return (
    <Card sx={ratingsCardSx}>
      <CardContent sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <Stack spacing={1}>
          <Typography
            component="h2"
            sx={{
              fontFamily: RATINGS_CHART_FONTS.mono,
              fontSize: '0.625rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: RATINGS_CHART_COLORS.textMuted,
              fontWeight: 500,
            }}
          >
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
                color: 'text.primary',
              }}
            >
              {reviewsLast30Days}
            </Typography>
            <Typography variant="body2" sx={{ color: RATINGS_CHART_COLORS.textMuted }}>
              reseñas en los últimos 30 días
            </Typography>
          </Stack>
        </Stack>

        <Box sx={{ my: 2 }}>
          {hasActivity ? (
            <SparkLineChart
              data={counts}
              height={80}
              plotType="line"
              area
              curve="monotoneX"
              color={RATINGS_CHART_COLORS.gold}
              showTooltip
              showHighlight
              skipAnimation={prefersReducedMotion}
              xAxis={{
                scaleType: 'point',
                data: weekStarts,
                valueFormatter: (value) => formatWeekTooltip(String(value)),
              }}
              valueFormatter={(value) => {
                const count = value ?? 0;
                return `${count} ${count === 1 ? 'reseña' : 'reseñas'}`;
              }}
              slotProps={ratingsChartTooltipSlotProps}
              aria-label={chartDescription}
              title="Tendencia semanal de reseñas"
              desc={chartDescription}
              sx={{
                '& .MuiAreaElement-root': {
                  fillOpacity: 0.2,
                },
              }}
            />
          ) : (
            <Box
              sx={{
                height: 80,
                borderRadius: 2,
                border: `1px dashed ${RATINGS_CHART_COLORS.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                px: 2,
                textAlign: 'center',
              }}
            >
              <Typography variant="caption" sx={{ color: RATINGS_CHART_COLORS.textMuted }}>
                Sin reseñas registradas en las últimas 12 semanas
              </Typography>
            </Box>
          )}
        </Box>

        <Typography
          variant="caption"
          sx={{
            fontFamily: RATINGS_CHART_FONTS.mono,
            fontSize: '0.6875rem',
            color: RATINGS_CHART_COLORS.textMuted,
          }}
        >
          Últimas 12 semanas
        </Typography>
      </CardContent>
    </Card>
  );
}
