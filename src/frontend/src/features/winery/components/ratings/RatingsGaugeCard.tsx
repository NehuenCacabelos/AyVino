import { Box, Card, CardContent, Rating, Stack, Typography, useMediaQuery } from '@mui/material';
import { Gauge, gaugeClasses } from '@mui/x-charts/Gauge';
import type { WineryRatingsSummaryDto } from '../../types/ratings';
import {
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
  ratingsCardSx,
  ratingsCardTitleSx,
} from '../../utils/ratingsChartTheme';

export interface RatingsGaugeCardProps {
  summary: WineryRatingsSummaryDto;
}

/**
 * Tarjeta de resumen con Gauge semicircular amplio y lectura protagonista del puntaje global.
 */
export default function RatingsGaugeCard({ summary }: RatingsGaugeCardProps) {
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { averageRating, totalReviews } = summary;
  const hasAverage = averageRating !== null && averageRating > 0;

  const reviewsCaption = hasAverage
    ? `${totalReviews} ${totalReviews === 1 ? 'reseña' : 'reseñas'}`
    : totalReviews > 0
      ? `${totalReviews} ${totalReviews === 1 ? 'reseña' : 'reseñas'} registradas`
      : 'Aguardando primeras catas';

  const chartDescription = hasAverage
    ? `Puntaje global promedio de ${averageRating.toFixed(1)} sobre 5.0 basado en ${totalReviews} reseñas.`
    : `Aún sin valoración oficial. ${reviewsCaption}.`;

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
        <Typography component="h2" sx={ratingsCardTitleSx}>
          Puntaje Global
        </Typography>

        <Box sx={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', my: 1 }}>
          <Gauge
            value={hasAverage ? averageRating : 0}
            valueMin={0}
            valueMax={5}
            startAngle={-90}
            endAngle={90}
            height={215}
            cornerRadius="50%"
            innerRadius="85%"
            outerRadius="100%"
            skipAnimation={prefersReducedMotion}
            text=""
            aria-label={chartDescription}
            title="Puntaje Global"
            desc={chartDescription}
            sx={{
              [`& .${gaugeClasses.valueArc}`]: {
                fill: RATINGS_CHART_COLORS.champagne,
                fillOpacity: 0.9,
              },
              [`& .${gaugeClasses.referenceArc}`]: {
                fill: RATINGS_CHART_COLORS.track,
              },
            }}
          />

          <Box
            sx={{
              position: 'absolute',
              bottom: 18,
              left: 0,
              right: 0,
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            {hasAverage ? (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', justifyContent: 'center' }}>
                <Typography
                  component="span"
                  sx={{
                    fontFamily: RATINGS_CHART_FONTS.serif,
                    fontSize: { xs: '2.75rem', sm: '3.25rem' },
                    fontWeight: 600,
                    lineHeight: 1,
                    color: RATINGS_CHART_COLORS.textPrimary,
                  }}
                >
                  {averageRating.toFixed(1)}
                </Typography>
                <Typography
                  component="span"
                  sx={{
                    fontFamily: RATINGS_CHART_FONTS.mono,
                    fontSize: '0.95rem',
                    color: RATINGS_CHART_COLORS.textMuted,
                  }}
                >
                  / 5.0
                </Typography>
              </Stack>
            ) : (
              <Typography
                sx={{
                  fontFamily: RATINGS_CHART_FONTS.serif,
                  fontSize: '1.5rem',
                  fontWeight: 400,
                  color: RATINGS_CHART_COLORS.textMuted,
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
            aria-label={hasAverage ? `Calificación ${averageRating.toFixed(1)} de 5` : 'Sin calificación'}
            sx={{
              fontSize: '1.4rem',
              '& .MuiRating-iconFilled': { color: RATINGS_CHART_COLORS.champagne },
              '& .MuiRating-iconEmpty': { color: RATINGS_CHART_COLORS.starEmpty },
            }}
          />
          <Typography
            variant="body2"
            sx={{ color: RATINGS_CHART_COLORS.textSecondary, textAlign: 'center', fontSize: '0.8125rem' }}
          >
            {reviewsCaption}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
