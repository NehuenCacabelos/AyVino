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
              color: RATINGS_CHART_COLORS.textMuted,
              '&:hover': {
                color: RATINGS_CHART_COLORS.goldSoft,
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
              color: 'text.primary',
              lineHeight: 1.15,
            }}
          >
            Puntajes y reseñas
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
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
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, lg: 8 }}>
              <Skeleton
                variant="rounded"
                height={320}
                sx={{ borderRadius: 4, bgcolor: 'rgba(255,255,255,0.06)' }}
              />
            </Grid>
            <Grid size={{ xs: 12, lg: 4 }}>
              <Skeleton
                variant="rounded"
                height={320}
                sx={{ borderRadius: 4, bgcolor: 'rgba(255,255,255,0.06)' }}
              />
            </Grid>
          </Grid>
          <Skeleton
            variant="rounded"
            height={260}
            sx={{ borderRadius: 4, bgcolor: 'rgba(255,255,255,0.06)' }}
          />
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
            borderColor: 'rgba(251, 113, 133, 0.4)',
          }}
        >
          {error}
        </Alert>
      )}

      {/* Fila 1: Resumen con gráficos */}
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

          {/* Fila 2: Rankings (2/3) + Últimas reseñas (1/3) */}
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, lg: 8 }}>
              <RatedWinesRankingCard
                topRated={data.topRated}
                mostReviewed={data.mostReviewed}
              />
            </Grid>
            <Grid size={{ xs: 12, lg: 4 }}>
              <LatestReviewsCard latestReviews={data.latestReviews} />
            </Grid>
          </Grid>

          {/* Fila 3: Más elegidos en cavas (ancho completo) */}
          <CellarsRankingCard mostInCellars={data.mostInCellars} />
        </Stack>
      )}
    </Stack>
  );
}
