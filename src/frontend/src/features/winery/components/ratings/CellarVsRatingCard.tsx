import { Box, Card, CardContent, Stack, Typography, useMediaQuery } from '@mui/material';
import { ScatterChart } from '@mui/x-charts/ScatterChart';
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
import { buildCellarVsRatingPoints, getAxisMax } from '../../utils/ratingsHelpers';

export interface CellarVsRatingCardProps {
  overview: WineryRatingsOverviewDto;
  catalog?: WineryCatalogResponseDto | null;
}

/**
 * Cruza presencia en cavas frente a calificación promedio (o volumen de reseñas
 * cuando ninguna etiqueta superó todavía el mínimo de 5 reseñas).
 */
export default function CellarVsRatingCard({
  overview,
  catalog = null,
}: CellarVsRatingCardProps) {
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { mode, points } = buildCellarVsRatingPoints(overview, catalog);

  const isRatingMode = mode === 'rating';
  const pointByWineId = new Map(points.map((point) => [point.wineId, point]));
  const xAxisMax = Math.max(2, Math.ceil(getAxisMax(points.map((p) => p.usersCount), 0.25)));
  const yReviewsMax = Math.max(2, Math.ceil(getAxisMax(points.map((p) => p.yValue), 0.25)));

  const subtitle = isRatingMode
    ? 'Arriba a la derecha: etiquetas más guardadas y mejor calificadas'
    : 'Cavas vs. reseñas por etiqueta (el eje vertical pasa a puntaje desde las 5 reseñas)';

  const chartDescription = points
    .map((point) => {
      const metric = point.averageRating !== null
        ? `${point.averageRating.toFixed(1)} estrellas`
        : `${point.reviewCount} reseñas`;
      return `${point.name}: ${point.usersCount} cavas, ${metric}`;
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
        <Box>
          <Typography component="h2" sx={ratingsCardTitleSx}>
            {isRatingMode ? 'Cavas vs. calificación' : 'Cavas vs. reseñas'}
          </Typography>
          <Typography variant="caption" sx={{ color: RATINGS_CHART_COLORS.textMuted, display: 'block', mt: 0.5 }}>
            {subtitle}
          </Typography>
        </Box>

        {points.length === 0 ? (
          <Typography
            variant="body2"
            sx={{ py: 4, textAlign: 'center', color: RATINGS_CHART_COLORS.textMuted }}
          >
            Todavía no hay datos suficientes para cruzar cavas y reseñas.
          </Typography>
        ) : (
          <>
            <ScatterChart
              height={195}
              hideLegend
              grid={{ horizontal: true, vertical: true }}
              skipAnimation={prefersReducedMotion}
              margin={{ top: 14, right: 16, bottom: 26, left: 4 }}
              xAxis={[
                {
                  min: 0,
                  max: xAxisMax,
                  tickMinStep: 1,
                  valueFormatter: (value: number) => `${Math.round(value)}`,
                },
              ]}
              yAxis={[
                isRatingMode
                  ? {
                      min: 1,
                      max: 5.2,
                      width: 34,
                      tickMinStep: 1,
                      valueFormatter: (value: number) => `${Number(value).toFixed(1)}`,
                    }
                  : {
                      min: 0,
                      max: yReviewsMax,
                      width: 30,
                      tickMinStep: 1,
                      valueFormatter: (value: number) => `${Math.round(value)}`,
                    },
              ]}
              series={[
                {
                  id: 'cellar-vs-rating',
                  label: 'Etiquetas',
                  color: RATINGS_CHART_COLORS.champagne,
                  markerSize: 6,
                  data: points.map((point) => ({
                    x: point.usersCount,
                    y: point.yValue,
                    id: point.wineId,
                  })),
                  valueFormatter: (value) => {
                    if (!value) {
                      return '';
                    }
                    const point = pointByWineId.get(Number(value.id));
                    if (!point) {
                      return `${value.x} cavas`;
                    }
                    const ratingPart = point.averageRating !== null
                      ? `${point.averageRating.toFixed(1)} ★ (${point.reviewCount} res.)`
                      : `${point.reviewCount} ${point.reviewCount === 1 ? 'reseña' : 'reseñas'}`;
                    const yearPart = point.year ? ` ${point.year}` : '';
                    return `${point.name}${yearPart}: ${point.usersCount} cavas (${point.bottlesCount} bot.) · ${ratingPart}`;
                  },
                },
              ]}
              slotProps={ratingsChartTooltipSlotProps}
              aria-label={chartDescription}
              title={isRatingMode ? 'Cavas vs. calificación' : 'Cavas vs. reseñas'}
              desc={chartDescription}
              sx={ratingsChartAxisSx}
            />

            <Stack
              direction="row"
              spacing={2}
              sx={{ justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 0.5 }}
            >
              <Typography
                variant="caption"
                sx={{ fontFamily: RATINGS_CHART_FONTS.mono, fontSize: '0.6875rem', color: RATINGS_CHART_COLORS.textMuted }}
              >
                Eje X: usuarios con la etiqueta en cava
              </Typography>
              <Typography
                variant="caption"
                sx={{ fontFamily: RATINGS_CHART_FONTS.mono, fontSize: '0.6875rem', color: RATINGS_CHART_COLORS.textMuted }}
              >
                {isRatingMode ? 'Eje Y: promedio (★)' : 'Eje Y: cantidad de reseñas'}
              </Typography>
            </Stack>
          </>
        )}
      </CardContent>
    </Card>
  );
}
