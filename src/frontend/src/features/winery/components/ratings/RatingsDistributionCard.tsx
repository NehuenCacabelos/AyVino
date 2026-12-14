import { Box, Card, CardContent, Stack, Typography, useMediaQuery } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import type { RatingDistributionItemDto } from '../../types/ratings';
import {
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
  ratingsCardSx,
  ratingsCardTitleSx,
  ratingsChartAxisSx,
  ratingsChartTooltipSlotProps,
} from '../../utils/ratingsChartTheme';
import { getAxisMax, getLeaderIndexes } from '../../utils/ratingsHelpers';

export interface RatingsDistributionCardProps {
  distribution: RatingDistributionItemDto[];
}

const STAR_ORDER = [5, 4, 3, 2, 1] as const;

/**
 * Tarjeta de distribución de calificaciones (5★ a 1★) con barras horizontales en bordó apagado.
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

  const labels = ordered.map((item) => item.label);
  const counts = ordered.map((item) => item.count);
  const total = counts.reduce((acc, value) => acc + value, 0);
  const axisMax = getAxisMax(counts, 0.2);
  const leaderIndexes = new Set(getLeaderIndexes(counts));

  const summaryText = ordered.map((item) => `${item.label}: ${item.count}`).join(' · ');
  const chartDescription = `Distribución de ${total} reseñas por estrellas: ${summaryText}.`;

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
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Typography component="h2" sx={ratingsCardTitleSx}>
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
                borderRadius={4}
                grid={{ vertical: true }}
                skipAnimation={prefersReducedMotion}
                margin={{ top: 6, right: 44, bottom: 6, left: 4 }}
                yAxis={[
                  {
                    scaleType: 'band',
                    data: labels,
                    width: 38,
                    disableLine: true,
                    disableTicks: true,
                    categoryGapRatio: 0.35,
                    colorMap: {
                      type: 'ordinal',
                      values: labels,
                      colors: labels.map((_, idx) =>
                        leaderIndexes.has(idx)
                          ? RATINGS_CHART_COLORS.wineLight
                          : RATINGS_CHART_COLORS.wine,
                      ),
                    },
                  },
                ]}
                xAxis={[{ min: 0, max: axisMax, position: 'none' }]}
                series={[
                  {
                    data: counts,
                    barLabel: (item) => String(item.value ?? 0),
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
                    fill: RATINGS_CHART_COLORS.textSecondary,
                    fontFamily: RATINGS_CHART_FONTS.mono,
                    fontSize: 11,
                    fontWeight: 600,
                  },
                }}
              />
            </Box>
            <Box component="span" className="sr-only">
              {summaryText}
            </Box>
          </>
        ) : (
          <Box
            sx={{
              minHeight: 220,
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
