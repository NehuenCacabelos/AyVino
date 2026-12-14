import { Box, Card, CardContent, Stack, Typography, useMediaQuery } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import type { WineryCatalogResponseDto } from '../../types/catalog';
import type { WineryRatingsOverviewDto } from '../../types/ratings';
import {
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
  ratingsCardSx,
  ratingsCardTitleSx,
  ratingsChartAxisSx,
  ratingsChartTooltipSlotProps,
} from '../../utils/ratingsChartTheme';
import { buildWineTypePerformance, getAxisMax } from '../../utils/ratingsHelpers';

export interface WineTypePerformanceCardProps {
  overview: WineryRatingsOverviewDto;
  catalog?: WineryCatalogResponseDto | null;
}

/**
 * Compara reseñas recibidas, presencia en cavas y promedio ponderado por tipo de vino.
 */
export default function WineTypePerformanceCard({
  overview,
  catalog = null,
}: WineTypePerformanceCardProps) {
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const items = buildWineTypePerformance(overview, catalog);

  const labels = items.map((item) => item.label);
  const reviewsSeries = items.map((item) => item.reviewCount);
  const cellarsSeries = items.map((item) => item.cellarsCount);
  const yAxisMax = Math.max(2, Math.ceil(getAxisMax([...reviewsSeries, ...cellarsSeries], 0.25)));

  const chartDescription = items
    .map((item) => {
      const ratingPart = item.weightedRating !== null ? `, promedio ${item.weightedRating.toFixed(1)}` : '';
      return `${item.label}: ${item.reviewCount} reseñas, ${item.cellarsCount} cavas${ratingPart}`;
    })
    .join('. ');

  return (
    <Card sx={{ ...ratingsCardSx, height: '100%' }}>
      <CardContent
        sx={{
          p: 2.5,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }}
        >
          <Box>
            <Typography component="h2" sx={ratingsCardTitleSx}>
              Desempeño por tipo de vino
            </Typography>
            <Typography variant="caption" sx={{ color: RATINGS_CHART_COLORS.textMuted, display: 'block', mt: 0.5 }}>
              Reseñas y presencia en cavas agrupadas por estilo
            </Typography>
          </Box>

          {items.length > 0 && (
            <Stack direction="row" spacing={1.5} sx={{ flexShrink: 0 }}>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    bgcolor: RATINGS_CHART_COLORS.gold,
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{ fontFamily: RATINGS_CHART_FONTS.mono, fontSize: '0.6875rem', color: RATINGS_CHART_COLORS.textSecondary }}
                >
                  Reseñas
                </Typography>
              </Stack>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    bgcolor: RATINGS_CHART_COLORS.wine,
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{ fontFamily: RATINGS_CHART_FONTS.mono, fontSize: '0.6875rem', color: RATINGS_CHART_COLORS.textSecondary }}
                >
                  Cavas
                </Typography>
              </Stack>
            </Stack>
          )}
        </Stack>

        {items.length === 0 ? (
          <Typography
            variant="body2"
            sx={{ py: 4, textAlign: 'center', color: RATINGS_CHART_COLORS.textMuted }}
          >
            Todavía no hay actividad suficiente por tipo de vino.
          </Typography>
        ) : (
          <>
            <BarChart
              height={195}
              hideLegend
              borderRadius={3}
              grid={{ horizontal: true }}
              skipAnimation={prefersReducedMotion}
              margin={{ top: 12, right: 12, bottom: 26, left: 4 }}
              xAxis={[
                {
                  scaleType: 'band',
                  data: labels,
                  categoryGapRatio: 0.35,
                  barGapRatio: 0.15,
                },
              ]}
              yAxis={[
                {
                  min: 0,
                  max: yAxisMax,
                  width: 30,
                  tickMinStep: 1,
                  valueFormatter: (value: number) => `${Math.round(value)}`,
                },
              ]}
              series={[
                {
                  id: 'reviews-by-type',
                  label: 'Reseñas',
                  data: reviewsSeries,
                  color: RATINGS_CHART_COLORS.gold,
                  valueFormatter: (value, context) => {
                    const item = items[context.dataIndex];
                    const n = value ?? 0;
                    const avgText = item?.weightedRating !== null ? ` · ${item.weightedRating.toFixed(1)} ★` : '';
                    return `${n} ${n === 1 ? 'reseña' : 'reseñas'}${avgText}`;
                  },
                },
                {
                  id: 'cellars-by-type',
                  label: 'En cavas',
                  data: cellarsSeries,
                  color: RATINGS_CHART_COLORS.wine,
                  valueFormatter: (value, context) => {
                    const item = items[context.dataIndex];
                    const n = value ?? 0;
                    const botText = item && item.bottlesCount > 0 ? ` (${item.bottlesCount} bot.)` : '';
                    return `${n} ${n === 1 ? 'cava' : 'cavas'}${botText}`;
                  },
                },
              ]}
              slotProps={ratingsChartTooltipSlotProps}
              aria-label={chartDescription}
              title="Desempeño por tipo de vino"
              desc={chartDescription}
              sx={ratingsChartAxisSx}
            />

            <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', rowGap: 0.75 }}>
              {items.map((item) => (
                <Typography
                  key={item.wineType}
                  variant="caption"
                  sx={{
                    fontFamily: RATINGS_CHART_FONTS.mono,
                    fontSize: '0.6875rem',
                    color: RATINGS_CHART_COLORS.textSecondary,
                  }}
                >
                  {item.label}:{' '}
                  <Box
                    component="span"
                    sx={{
                      color:
                        item.weightedRating !== null
                          ? RATINGS_CHART_COLORS.champagne
                          : RATINGS_CHART_COLORS.textMuted,
                    }}
                  >
                    {item.weightedRating !== null ? `${item.weightedRating.toFixed(1)} ★` : 'sin prom.'}
                  </Box>
                </Typography>
              ))}
            </Stack>
          </>
        )}
      </CardContent>
    </Card>
  );
}
