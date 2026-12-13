import { Link } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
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
              <Grid key={item} size={{ xs: 12, md: item === 3 ? 12 : 6, lg: 4 }}>
                <Skeleton
                  variant="rounded"
                  height={240}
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

      {/* Placeholders provisionales de secciones con datos */}
      {!isLoading && !error && data && (
        <Stack spacing={3}>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, md: 6, lg: 4 }}>
              <Card
                sx={{
                  bgcolor: RATINGS_CHART_COLORS.card,
                  border: `1px solid ${RATINGS_CHART_COLORS.border}`,
                  borderRadius: 4,
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Typography variant="overline" color="text.secondary">
                    Puntaje Global
                  </Typography>
                  <Typography variant="body2" color="text.primary" sx={{ mt: 1 }}>
                    {data.summary.totalReviews} reseñas registradas en {data.summary.reviewedWines} vinos.
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, md: 6, lg: 4 }}>
              <Card
                sx={{
                  bgcolor: RATINGS_CHART_COLORS.card,
                  border: `1px solid ${RATINGS_CHART_COLORS.border}`,
                  borderRadius: 4,
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Typography variant="overline" color="text.secondary">
                    Tendencia reciente
                  </Typography>
                  <Typography variant="body2" color="text.primary" sx={{ mt: 1 }}>
                    {data.summary.reviewsLast30Days} reseñas en los últimos 30 días ({data.reviewsByWeek.length} semanas).
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, md: 12, lg: 4 }}>
              <Card
                sx={{
                  bgcolor: RATINGS_CHART_COLORS.card,
                  border: `1px solid ${RATINGS_CHART_COLORS.border}`,
                  borderRadius: 4,
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Typography variant="overline" color="text.secondary">
                    Distribución de estrellas
                  </Typography>
                  <Typography variant="body2" color="text.primary" sx={{ mt: 1 }}>
                    {data.distribution.length} niveles de puntuación disponibles.
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, lg: 8 }}>
              <Card
                sx={{
                  bgcolor: RATINGS_CHART_COLORS.card,
                  border: `1px solid ${RATINGS_CHART_COLORS.border}`,
                  borderRadius: 4,
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Typography variant="overline" color="text.secondary">
                    Rankings de vinos
                  </Typography>
                  <Typography variant="body2" color="text.primary" sx={{ mt: 1 }}>
                    {data.topRated.length} mejor puntuados · {data.mostReviewed.length} más reseñados.
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, lg: 4 }}>
              <Card
                sx={{
                  bgcolor: RATINGS_CHART_COLORS.card,
                  border: `1px solid ${RATINGS_CHART_COLORS.border}`,
                  borderRadius: 4,
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Typography variant="overline" color="text.secondary">
                    Últimas reseñas
                  </Typography>
                  <Typography variant="body2" color="text.primary" sx={{ mt: 1 }}>
                    {data.latestReviews.length} reseñas recientes de la comunidad.
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Card
            sx={{
              bgcolor: RATINGS_CHART_COLORS.card,
              border: `1px solid ${RATINGS_CHART_COLORS.border}`,
              borderRadius: 4,
            }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="overline" color="text.secondary">
                Más elegidos en cavas
              </Typography>
              <Typography variant="body2" color="text.primary" sx={{ mt: 1 }}>
                {data.mostInCellars.length} vinos con presencia registrada en cavas.
              </Typography>
            </CardContent>
          </Card>
        </Stack>
      )}
    </Stack>
  );
}
