import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Box, Button, Stack, Typography } from '@mui/material';
import {
  MapPin,
  Calendar,
  AlertTriangle,
} from 'lucide-react';
import {
  useWinery,
  useWineryCatalog,
  getWineryPublicProfile,
  getLocationById,
  WineryKpiRibbon,
  WineryQuickActions,
  WineryChecklistCard,
  WineryRecentWines,
  WineryLogo,
  toPublicCatalogWines,
  type WineryPublicCatalogWineDto,
} from '../features/winery';

/**
 * WineryDashboardPage Component (/bodega/dashboard)
 * Pantalla de inicio del panel oficial de bodega en AyVino.
 * Integra saludo editorial de bienvenida, cinta de 4 KPIs, accesos rápidos,
 * checklist interactivo de perfil institucional, modal de nueva etiqueta
 * y catálogo visual de etiquetas registradas a ancho completo.
 */
export default function WineryDashboardPage() {
  const { winery } = useWinery();
  const { catalog, isLoading: isCatalogLoading } = useWineryCatalog();
  const navigate = useNavigate();

  const [asyncLocationName, setAsyncLocationName] = useState<string | null>(null);
  const [publicData, setPublicData] = useState<{
    followersCount: number | null;
    averageRating: number | null;
    totalReviews: number;
  }>({
    followersCount: null,
    averageRating: null,
    totalReviews: 0,
  });
  const [isLoadingPublic, setIsLoadingPublic] = useState<boolean>(() => Boolean(winery?.id));

  // Fecha editorial formateada en español rioplatense
  const formattedDate = new Date().toLocaleDateString('es-AR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const capitalizedDate = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);

  // Terruño derivado directamente de la entidad o del lookup asíncrono
  const locationName = winery?.location
    ? `${winery.location.regionName}, ${winery.location.stateName}`
    : asyncLocationName;

  // Derivar etiquetas públicas a partir del catálogo del dueño usando el adaptador
  const wines = catalog?.wines;
  const publicWines: WineryPublicCatalogWineDto[] = useMemo(() => {
    if (!wines) return [];
    return toPublicCatalogWines(wines);
  }, [wines]);

  const winesCount = catalog?.totals.labels ?? publicWines.length;

  // Derivar métricas de añadas a partir de los totales del catálogo
  const vintagesStats = catalog?.totals
    ? {
        total: catalog.totals.vintages,
        approved: catalog.totals.vintagesApproved,
        pending: catalog.totals.vintagesPending,
      }
    : {
        total: 0,
        approved: 0,
        pending: 0,
      };

  const wineryId = winery?.id;

  // 1. Resolver Terruño Geográfico de respaldo si no viene embebido
  const locationId = winery?.locationId;
  const hasEmbeddedLocation = Boolean(winery?.location);
  useEffect(() => {
    if (hasEmbeddedLocation || !locationId) return;
    let isMounted = true;

    Promise.resolve().then(async () => {
      try {
        const loc = await getLocationById(locationId);
        if (isMounted) {
          setAsyncLocationName(`${loc.cityName}, ${loc.stateName}`);
        }
      } catch {
        // Ignorar fallo de geolocalización
      }
    });

    return () => {
      isMounted = false;
    };
  }, [hasEmbeddedLocation, locationId]);

  // Función para recargar datos públicos (KPIs)
  const fetchPublicData = useCallback(async (signal?: AbortSignal) => {
    if (!wineryId) return;
    setIsLoadingPublic(true);
    try {
      const profile = await getWineryPublicProfile(wineryId, signal);
      setPublicData({
        followersCount: profile.followersCount ?? 0,
        averageRating: profile.averageRating ?? null,
        totalReviews: profile.reviewCount ?? 0,
      });
    } catch {
      setPublicData({
        followersCount: null,
        averageRating: null,
        totalReviews: 0,
      });
    } finally {
      setIsLoadingPublic(false);
    }
  }, [wineryId]);

  // 2. Consulta unificada al endpoint público (seguidores, valoración y totales)
  useEffect(() => {
    const controller = new AbortController();
    void fetchPublicData(controller.signal);
    return () => {
      controller.abort();
    };
  }, [fetchPublicData]);

  const isApproved = winery?.status === 'Approved';
  const isRejected = winery?.status === 'Rejected';
  const canViewPublicProfile = Boolean(isApproved && winery?.id);

  return (
    <Stack spacing={3}>
      {/* 1. Encabezado Editorial */}
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2.5}
        sx={{
          alignItems: { xs: 'flex-start', md: 'center' },
          justifyContent: 'space-between',
        }}
      >
        <Stack spacing={1} sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Typography
              component="span"
              variant="overline"
              sx={{ color: 'text.secondary', fontSize: '0.6875rem', letterSpacing: '0.18em' }}
            >
              {capitalizedDate}
            </Typography>
            <Box component="span" sx={{ color: 'rgba(255,255,255,0.28)' }}>
              ·
            </Box>
            <Typography
              component="span"
              variant="overline"
              sx={{ color: 'secondary.light', opacity: 0.78, fontSize: '0.6875rem', letterSpacing: '0.18em', fontWeight: 600 }}
            >
              Panel Oficial de Cava
            </Typography>
          </Stack>

          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <WineryLogo
              framed
              src={winery?.logoUrl}
              logoImageId={winery?.logoImageId}
              name={winery?.name}
              size="lg"
              className="w-12 h-12 sm:w-14 sm:h-14 shrink-0"
            />

            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography
                  variant="h1"
                  sx={{
                    fontSize: { xs: '1.875rem', sm: '2.25rem', lg: '2.625rem' },
                    lineHeight: 1.08,
                    color: 'text.primary',
                  }}
                >
                  {winery?.name || 'Mi Bodega'}
                </Typography>

                {isRejected && (
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 0.75,
                      px: 1.25,
                      py: 0.375,
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                      fontWeight: 500,
                      bgcolor: 'rgba(136, 19, 55, 0.25)',
                      color: '#fda4af',
                      border: '1px solid rgba(159, 18, 57, 0.45)',
                    }}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Observaciones Pendientes</span>
                  </Box>
                )}
              </Stack>

              {/* Subtítulo: Terruño y Metadatos */}
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap', mt: 0.75 }}>
                {locationName && (
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: 'text.primary', fontSize: '0.75rem' }}>
                    <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <Typography variant="caption" sx={{ color: 'text.primary', fontSize: '0.75rem' }}>
                      {locationName}
                    </Typography>
                  </Stack>
                )}
                {winery?.foundationYear && (
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: 'text.secondary', fontSize: '0.75rem' }}>
                    <Calendar className="w-3.5 h-3.5 text-amber-300/80 shrink-0" />
                    <Typography
                      variant="caption"
                      sx={{
                        color: 'text.secondary',
                        fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                        fontSize: '0.75rem',
                      }}
                    >
                      Fundada en {winery.foundationYear}
                    </Typography>
                  </Stack>
                )}
              </Stack>
            </Box>
          </Stack>
        </Stack>

        {/* Acciones principales del header */}
        <Stack direction="row" spacing={1.5} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
          {canViewPublicProfile ? (
            <Button
              component={Link}
              to={`/bodegas/${winery?.id}`}
              variant="text"
              sx={{
                borderRadius: '6px',
                px: 1.5,
                py: 1,
                fontSize: '0.875rem',
                fontWeight: 500,
                color: 'rgba(255, 255, 255, 0.70)',
                '&:hover': {
                  color: '#ffffff',
                  bgcolor: 'transparent',
                },
              }}
            >
              Ver perfil público ↗
            </Button>
          ) : (
            <Button
              disabled
              variant="text"
              sx={{
                borderRadius: '6px',
                px: 1.5,
                py: 1,
                fontSize: '0.875rem',
                fontWeight: 500,
                '&.Mui-disabled': {
                  color: 'rgba(255, 255, 255, 0.38)',
                },
              }}
            >
              Perfil público (en revisión)
            </Button>
          )}

          <Button
            component={Link}
            to="/bodega/vinos/nuevo"
            variant="contained"
            color="primary"
            sx={{
              borderRadius: '6px',
              px: 2,
              py: 1,
              fontSize: '0.875rem',
              fontWeight: 500,
              boxShadow: 'none',
              '&:hover': {
                boxShadow: 'none',
                bgcolor: 'primary.dark',
              },
            }}
          >
            + Publicar etiqueta
          </Button>
        </Stack>
      </Stack>

      {/* 2. Franja editorial de métricas */}
      <WineryKpiRibbon
        winesCount={winesCount}
        vintagesCount={vintagesStats.total}
        approvedVintagesCount={vintagesStats.approved}
        pendingVintagesCount={vintagesStats.pending}
        followersCount={isApproved ? publicData.followersCount : null}
        averageRating={publicData.averageRating}
        totalReviews={publicData.totalReviews}
        isWineryApproved={isApproved}
        isLoading={isLoadingPublic || isCatalogLoading}
      />

      {/* 3. Checklist Institucional */}
      {winery && (
        <WineryChecklistCard winery={winery} winesCount={winesCount} />
      )}

      {/* 4. Barra operativa compacta */}
      <WineryQuickActions
        wineryId={winery?.id}
        isApproved={isApproved}
        incompleteCount={catalog?.totals.labelsIncomplete}
      />

      {/* 5. Etiquetas Registradas (ancho completo con cards de catálogo de usuario) */}
      <WineryRecentWines
        wines={publicWines}
        isLoading={isCatalogLoading}
        totalCount={winesCount}
        onOpenCreateModal={() => navigate('/bodega/vinos/nuevo')}
        wineryName={winery?.name}
        wineryId={winery?.id}
        regionName={locationName ?? undefined}
        wineryStatus={winery?.status}
      />
    </Stack>
  );
}
