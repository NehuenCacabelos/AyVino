import { Box, Card, CardContent, Stack, Typography, useMediaQuery } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import type { RatingDistributionItemDto } from '../../types/ratings';
import {
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
  ratingsCardSx,
  ratingsChartAxisSx,
  ratingsChartTooltipSlotProps,
} from '../../utils/ratingsChartTheme';

export interface RatingsDistributionCardProps {
  distribution: RatingDistributionItemDto[];
}

const STAR_ORDER = [5, 4, 3, 2, 1] as const;

/**
 * Tarjeta de distribución de calificaciones (5★ a 1★) con gráfico de barras horizontales.
 */
export default function RatingsDistributionCard({
  distribution,
}: RatingsDistributionCardProps) {
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  const countByStar = new Map<number, number>();
  distribution.forEach((item) => {
    countByStar.set(item.stars, (countByStar.get(item.stars) ?? 0) + item.count);
  });

  const ordered = STAR_ORDER.map((stars) => ({
    stars,
    label: `${stars}★`,
    count: countByStar.get(stars) ?? 0,
  }));

  const total = ordered.reduce((acc, item) => acc + item.count, 0);
  const summaryText = ordered.map((item) => `${item.label}: ${item.count}`).join(' · ');
  const chartDescription = `Distribución de ${total} reseñas por estrellas: ${summaryText}.`;

  return (
    <Card sx={ratingsCardSx}>
      <CardContent sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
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
            Distribución de estrellas
          </Typography>
          <Typography
            variant="caption"
            sx={{
              fontFamily: RATINGS_CHART_FONTS.mono,
              fontSize: '0.6875rem',
              color: RATINGS_CHART_COLORS.textMuted,
            }}
          >
            {total} total
          </Typography>
        </Stack>

        {total > 0 ? (
          <>
            <Box sx={{ width: '100%' }}>
              <BarChart
                layout="horizontal"
                height={220}
                hideLegend
                borderRadius={6}
                grid={{ vertical: true }}
                skipAnimation={prefersReducedMotion}
                margin={{ top: 6, right: 36, bottom: 6, left: 4 }}
                yAxis={[
                  {
                    scaleType: 'band',
                    data: ordered.map((item) => item.label),
                    width: 38,
                    disableLine: true,
                    disableTicks: true,
                  },
                ]}
                xAxis={[{ position: 'none' }]}
                series={[
                  {
                    data: ordered.map((item) => item.count),
                    color: RATINGS_CHART_COLORS.gold,
                    barLabel: 'value',
                    barLabelPlacement: 'outside',
                    valueFormatter: (value) => {
                      const count = value ?? 0;
                      return `${count} ${count === 1 ? 'reseña' : 'reseñas'}`;
                    },
                  },
                ]}
                slotProps={ratingsChartTooltipSlotProps}
                aria-label={chartDescription}
                title="Distribución de estrellas"
                desc={chartDescription}
                sx={{
                  ...ratingsChartAxisSx,
                  '& .MuiBarLabel-root': {
                    fill: RATINGS_CHART_COLORS.goldSoft,
                    fontFamily: RATINGS_CHART_FONTS.mono,
                    fontSize: 11,
                    fontWeight: 600,
                  },
                }}
              />
            </Box>
            <Typography
              variant="caption"
              sx={{
                fontFamily: RATINGS_CHART_FONTS.mono,
                fontSize: '0.65rem',
                color: RATINGS_CHART_COLORS.textMuted,
                textAlign: 'center',
              }}
            >
              {summaryText}
            </Typography>
          </>
        ) : (
          <Box
            sx={{
              minHeight: 220,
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
              Todavía no hay calificaciones registradas para mostrar la distribución.
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
