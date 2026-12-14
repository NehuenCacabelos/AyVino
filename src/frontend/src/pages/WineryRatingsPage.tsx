import { Link } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Grid,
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
  ReviewsTrendCard,
  RatingsDistributionCard,
  RatedWinesRankingCard,
  LatestReviewsCard,
  CellarsRankingCard,
} from '../features/winery/components/ratings';

/**
 * WineryRatingsPage (/bodega/puntajes)
 * Vista de análisis de puntajes, reseñas y presencia en cavas de la bodega.
 */
export default function WineryRatingsPage() {
  const { data, isLoading, error, reload } = useWineryRatingsOverview();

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
              color: '#a3a3a3',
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
            Evolución de calificaciones, reseñas recientes y presencia de tus etiquetas en cavas de la comunidad.
          </Typography>
        </Box>
      </Stack>

      {/* Estado de carga */}
      {isLoading && (
        <Stack spacing={3} aria-label="Cargando análisis de puntajes">
          <Grid container spacing={2.5}>
            {[1, 2, 3].map((item) => (
              <Grid key={item} size={{ xs: 12, md: 6, lg: 4 }}>
                <Skeleton
                  variant="rounded"
                  height={280}
                  sx={{ borderRadius: 4, bgcolor: 'rgba(255,255,255,0.06)' }}
                />
              </Grid>
            ))}
          </Grid>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.7fr) minmax(0, 1fr)' },
              gap: 2.5,
              alignItems: 'start',
            }}
          >
            <Stack spacing={2} sx={{ minWidth: 0 }}>
              <Skeleton
                variant="rounded"
                height={320}
                sx={{ borderRadius: 4, bgcolor: 'rgba(255,255,255,0.06)' }}
              />
              <Skeleton
                variant="rounded"
                height={240}
                sx={{ borderRadius: 4, bgcolor: 'rgba(255,255,255,0.06)' }}
              />
            </Stack>
            <Skeleton
              variant="rounded"
              height={420}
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

      {/* Fila 1: Resumen con gráficos + Fila 2: Asimétrica (Rankings/Cavas a la izquierda, Últimas reseñas a la derecha) */}
      {!isLoading && !error && data && (
        <Stack spacing={3}>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, md: 6, lg: 4 }}>
              <RatingsGaugeCard summary={data.summary} />
            </Grid>
            <Grid size={{ xs: 12, md: 6, lg: 4 }}>
              <ReviewsTrendCard
                reviewsByWeek={data.reviewsByWeek}
                reviewsLast30Days={data.summary.reviewsLast30Days}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6, lg: 4 }}>
              <RatingsDistributionCard distribution={data.distribution} />
            </Grid>
          </Grid>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.7fr) minmax(0, 1fr)' },
              gap: 2.5,
              alignItems: 'start',
            }}
          >
            <Stack spacing={2} sx={{ minWidth: 0 }}>
              <RatedWinesRankingCard
                topRated={data.topRated}
                mostReviewed={data.mostReviewed}
              />
              <CellarsRankingCard mostInCellars={data.mostInCellars} />
            </Stack>
            <Box sx={{ minWidth: 0 }}>
              <LatestReviewsCard latestReviews={data.latestReviews} />
            </Box>
          </Box>
        </Stack>
      )}
    </Stack>
  );
}
