import { Link } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import {
  useWineryRatingsOverview,
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
} from '../features/winery';
import {
  RatingsGaugeCard,
  ActivityTrendCard,
  RatedWinesRankingCard,
  LatestReviewsCard,
  WineTypePerformanceCard,
  CellarVsRatingCard,
} from '../features/winery/components/ratings';

/**
 * WineryRatingsPage (/bodega/puntajes)
 * Panel estadístico de la bodega: puntaje global, actividad semanal, ranking unificado
 * (incluyendo presencia en cavas), reseñas acotadas y comparativas analíticas.
 */
export default function WineryRatingsPage() {
  const { data, catalog = null, isLoading, error, reload } = useWineryRatingsOverview();

  return (
    <Stack spacing={4}>
      {/* Encabezado editorial */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'flex-end' },
          pb: 2,
          borderBottom: `1px solid ${RATINGS_CHART_COLORS.grid}`,
        }}
      >
        <Box>
          <Button
            component={Link}
            to="/bodega/dashboard"
            variant="text"
            size="small"
            sx={{
              mb: 1,
              px: 0,
              minWidth: 'auto',
              fontFamily: RATINGS_CHART_FONTS.mono,
              fontSize: '0.75rem',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: RATINGS_CHART_COLORS.textSecondary,
              '&:hover': {
                color: '#e5e5e5',
                backgroundColor: 'transparent',
              },
            }}
          >
            ← Volver al panel
          </Button>
          <Typography
            variant="h1"
            sx={{
              fontFamily: RATINGS_CHART_FONTS.serif,
              fontSize: { xs: '2rem', sm: '2.5rem' },
              fontWeight: 600,
              color: RATINGS_CHART_COLORS.textPrimary,
              lineHeight: 1.15,
            }}
          >
            Puntajes y reseñas
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5, color: RATINGS_CHART_COLORS.textSecondary }}>
            Evolución de calificaciones, ritmo de actividad, reseñas recientes y presencia en cavas.
          </Typography>
        </Box>
      </Stack>

      {/* Estado de carga */}
      {isLoading && (
        <Stack spacing={3} aria-label="Cargando análisis de puntajes">
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 0.9fr) minmax(0, 1.6fr)' },
              gap: 2.5,
            }}
          >
            <Skeleton
              variant="rounded"
              height={320}
              sx={{ borderRadius: 4, bgcolor: 'rgba(255,255,255,0.06)' }}
            />
            <Skeleton
              variant="rounded"
              height={320}
              sx={{ borderRadius: 4, bgcolor: 'rgba(255,255,255,0.06)' }}
            />
          </Box>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.5fr) minmax(0, 1fr)' },
              gap: 2.5,
              alignItems: 'start',
            }}
          >
            <Skeleton
              variant="rounded"
              height={340}
              sx={{ borderRadius: 4, bgcolor: 'rgba(255,255,255,0.06)' }}
            />
            <Skeleton
              variant="rounded"
              height={340}
              sx={{ borderRadius: 4, bgcolor: 'rgba(255,255,255,0.06)' }}
            />
          </Box>
        </Stack>
      )}

      {/* Estado de error */}
      {!isLoading && error && (
        <Alert
          severity="error"
          variant="outlined"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => void reload()}
              sx={{ fontWeight: 600 }}
            >
              Reintentar
            </Button>
          }
          sx={{
            borderRadius: 3,
            bgcolor: RATINGS_CHART_COLORS.card,
            borderColor: RATINGS_CHART_COLORS.wine,
            color: RATINGS_CHART_COLORS.textPrimary,
          }}
        >
          {error}
        </Alert>
      )}

      {/* Fila 1: Puntaje global + Actividad | Fila 2: Ranking unificado + Últimas reseñas | Fila 3: Analítica */}
      {!isLoading && !error && data && (
        <Stack spacing={3}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 0.9fr) minmax(0, 1.6fr)' },
              gap: 2.5,
              alignItems: 'stretch',
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <RatingsGaugeCard summary={data.summary} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <ActivityTrendCard
                reviewsLast30Days={data.summary.reviewsLast30Days}
                totalReviews={data.summary.totalReviews}
                reviewedWines={data.summary.reviewedWines}
                totalCatalogLabels={catalog?.totals.labels ?? null}
                reviewsByWeek={data.reviewsByWeek}
              />
            </Box>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.5fr) minmax(0, 1fr)' },
              gap: 2.5,
              alignItems: 'start',
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <RatedWinesRankingCard
                topRated={data.topRated}
                mostReviewed={data.mostReviewed}
                mostInCellars={data.mostInCellars}
              />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <LatestReviewsCard
                latestReviews={data.latestReviews}
                totalReviews={data.summary.totalReviews}
              />
            </Box>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' },
              gap: 2.5,
              alignItems: 'stretch',
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <WineTypePerformanceCard overview={data} catalog={catalog} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <CellarVsRatingCard overview={data} catalog={catalog} />
            </Box>
          </Box>
        </Stack>
      )}
    </Stack>
  );
}
