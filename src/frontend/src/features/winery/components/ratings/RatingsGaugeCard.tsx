import { Box, Card, CardContent, Rating, Stack, Typography, useMediaQuery } from '@mui/material';
import { Gauge, gaugeClasses } from '@mui/x-charts/Gauge';
import type { WineryRatingsSummaryDto } from '../../types/ratings';
import {
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
  ratingsCardSx,
} from '../../utils/ratingsChartTheme';

export interface RatingsGaugeCardProps {
  summary: WineryRatingsSummaryDto;
}

/**
 * Tarjeta de resumen con Gauge semicircular dorado del puntaje global de la bodega.
 */
export default function RatingsGaugeCard({ summary }: RatingsGaugeCardProps) {
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { averageRating, totalReviews } = summary;
  const hasAverage = averageRating !== null && averageRating > 0;

  const reviewsCaption = hasAverage
    ? `${totalReviews} ${totalReviews === 1 ? 'reseña' : 'reseñas'} de la comunidad`
    : totalReviews > 0
      ? `${totalReviews} ${totalReviews === 1 ? 'reseña' : 'reseñas'} registradas`
      : 'Aguardando primeras catas';

  const chartDescription = hasAverage
    ? `Puntaje global promedio de ${averageRating.toFixed(1)} sobre 5.0 basado en ${totalReviews} reseñas.`
    : `Aún sin valoración oficial. ${reviewsCaption}.`;

  return (
    <Card sx={ratingsCardSx}>
      <CardContent sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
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
          Puntaje Global
        </Typography>

        <Box sx={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', my: 1 }}>
          <Gauge
            value={hasAverage ? averageRating : 0}
            valueMin={0}
            valueMax={5}
            startAngle={-90}
            endAngle={90}
            height={140}
            cornerRadius="50%"
            innerRadius="78%"
            outerRadius="100%"
            skipAnimation={prefersReducedMotion}
            text=""
            aria-label={chartDescription}
            title="Puntaje Global"
            desc={chartDescription}
            sx={{
              [`& .${gaugeClasses.valueArc}`]: {
                fill: RATINGS_CHART_COLORS.gold,
              },
              [`& .${gaugeClasses.referenceArc}`]: {
                fill: 'rgba(255, 255, 255, 0.08)',
              },
            }}
          />

          <Box
            sx={{
              position: 'absolute',
              bottom: 12,
              left: 0,
              right: 0,
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            {hasAverage ? (
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'baseline', justifyContent: 'center' }}>
                <Typography
                  component="span"
                  sx={{
                    fontFamily: RATINGS_CHART_FONTS.serif,
                    fontSize: '2.25rem',
                    fontWeight: 600,
                    lineHeight: 1,
                    color: RATINGS_CHART_COLORS.goldSoft,
                  }}
                >
                  {averageRating.toFixed(1)}
                </Typography>
                <Typography
                  component="span"
                  sx={{
                    fontFamily: RATINGS_CHART_FONTS.mono,
                    fontSize: '0.75rem',
                    color: 'rgba(253, 230, 138, 0.65)',
                  }}
                >
                  / 5.0
                </Typography>
              </Stack>
            ) : (
              <Typography
                sx={{
                  fontFamily: RATINGS_CHART_FONTS.serif,
                  fontSize: '1.35rem',
                  fontWeight: 400,
                  color: 'text.secondary',
                }}
              >
                Aún sin valoración
              </Typography>
            )}
          </Box>
        </Box>

        <Stack spacing={0.75} sx={{ alignItems: 'center' }}>
          <Rating
            value={hasAverage ? averageRating : 0}
            precision={0.1}
            readOnly
            size="small"
            aria-label={hasAverage ? `Calificación ${averageRating.toFixed(1)} de 5` : 'Sin calificación'}
            sx={{
              '& .MuiRating-iconFilled': { color: RATINGS_CHART_COLORS.gold },
              '& .MuiRating-iconEmpty': { color: 'rgba(255, 255, 255, 0.15)' },
            }}
          />
          <Typography variant="caption" sx={{ color: RATINGS_CHART_COLORS.textMuted, textAlign: 'center' }}>
            {reviewsCaption}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
