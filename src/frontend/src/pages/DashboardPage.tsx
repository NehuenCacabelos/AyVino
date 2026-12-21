import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { Link, useLocation, useOutletContext, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Collapse from '@mui/material/Collapse';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Pagination from '@mui/material/Pagination';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import WineBarOutlinedIcon from '@mui/icons-material/WineBarOutlined';
import {
  QuickActions,
  FilterChips,
  WineryBlock,
  DashboardWineCard,
  UncorkDialog,
  WineCardSkeleton,
  useQuickAddToCellar,
  useFavorites,
} from '../features/dashboard';
import {
  getCatalogFeed,
  searchCatalogWines,
  type CatalogFeedBlockDto,
} from '../features/dashboard/api/catalogApi';
import {
  isPatagoniaRegion,
  normalizeFilterLabel,
} from '../features/dashboard/utils/filterState';
import QuickAddBottleModal from '../features/cava/components/QuickAddBottleModal';
import { useAuth } from '../features/auth';
import { useDebounce } from '../hooks/useDebounce';
import {
  catalogWineToDashboardWine,
  type DashboardWine,
  type UncorkSubmission,
} from '../types/wine';
import type { AppOutletContext } from '../components/layout/AppLayout';
import { apiClient } from '../services/apiClient';
import { formatRating, normalizeRating } from '../lib/formatRating';
import { imageUrl } from '../lib/image';

function generateFeedSeed(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

interface SpaFeedSession {
  seed: string;
  pages: Record<number, CatalogFeedBlockDto[]>;
  totalWineries: number;
}

// Memoria de sesión SPA (se mantiene al navegar a /vinos/:id y volver; se reinicia en recarga F5 o al tocar "Explorar")
let spaFeedSession: SpaFeedSession | null = null;

export function resetDashboardFeedSession(): void {
  spaFeedSession = null;
}

function parsePositivePageParam(raw: string | null): number {
  if (!raw) return 1;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

function parseRatingParam(raw: string | null): number | null {
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 5 ? parsed : null;
}

interface WineryGroup {
  key: string;
  wineryId?: number;
  logoImageId?: string;
  name: string;
  region: string;
  initials: string;
  isCommunity?: boolean;
  totalWines?: number;
  wines: DashboardWine[];
}

function getWineryInitials(name: string): string {
  if (!name) return 'B';
  const clean = name.replace(/^bodega\s+/i, '').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 13) return 'Buenos días';
  if (hour >= 13 && hour < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

/**
 * DashboardPage Component (/dashboard)
 * - Hero equilibrado en reposo con saludo, titular, subtítulo y bloque unificado sticky (MUI TextField + FilterChips)
 *   para que la primera bodega y sus cards entren cómodamente en el viewport inicial.
 * - Al escribir o activar un filtro rápido (isFiltering), MUI <Collapse in={!isFiltering}> oculta suavemente el saludo
 *   y el titular sin ejecutar scrollIntoView, dejando fijos arriba tanto el buscador como los chips en una sola unidad.
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const { setStockCount, refreshStock } = useOutletContext<AppOutletContext>();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeChip = searchParams.get('chip') || 'Todos';
  const minRating = parseRatingParam(searchParams.get('rating'));
  const maxRating = parseRatingParam(searchParams.get('maxRating'));
  const urlPage = parsePositivePageParam(searchParams.get('page'));

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') ?? '');
  const [feedSeed, setFeedSeed] = useState<string>(() => {
    if (spaFeedSession) {
      return spaFeedSession.seed;
    }
    const nextSeed = generateFeedSeed();
    spaFeedSession = { seed: nextSeed, pages: {}, totalWineries: 0 };
    return nextSeed;
  });
  const [feedPagesCache, setFeedPagesCache] = useState<Record<number, CatalogFeedBlockDto[]>>(
    () => spaFeedSession?.pages ?? {},
  );
  const [feedTotalWineries, setFeedTotalWineries] = useState<number>(
    () => spaFeedSession?.totalWineries ?? 0,
  );
  const [catalogWines, setCatalogWines] = useState<DashboardWine[]>([]);
  const [isLoading, setIsLoading] = useState(() => !spaFeedSession?.pages[urlPage]);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isStickyElevated, setIsStickyElevated] = useState(false);

  const feedPage = urlPage;
  const lastResetExploreRef = useRef<unknown>(undefined);

  const [notification, setNotification] = useState<string | null>(null);
  const [uncorkingWine, setUncorkingWine] = useState<DashboardWine | null>(null);
  const notificationTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showNotification = useCallback((msg: string) => {
    clearTimeout(notificationTimerRef.current);
    setNotification(msg);
    notificationTimerRef.current = setTimeout(() => {
      setNotification(null);
    }, 3500);
  }, []);

  // Hook compartido para ingreso rápido a la cava
  const {
    isModalOpen: isCreateModalOpen,
    activeWine: activeCellarWine,
    initialName: createInitialName,
    openQuickAdd: handleAddToCellar,
    openQuickAddNew: handleCreateWine,
    closeQuickAdd: handleCloseQuickAdd,
  } = useQuickAddToCellar();

  // Hook compartido para favoritos (batch inicial optimizado + actualización optimista)
  const {
    favoriteWineIds,
    toggleFavorite: handleToggleFavorite,
  } = useFavorites({
    onError: showNotification,
  });

  // Derivados puros de búsqueda y estado de colapso
  const effectiveQuery = searchQuery.trim();
  const debouncedQuery = useDebounce(effectiveQuery, 350);
  const isSearching = effectiveQuery.length > 0;
  const isFiltering = isSearching || activeChip !== 'Todos' || minRating !== null || maxRating !== null;
  const displayName = user?.username ? user.username.split(' ')[0] : 'Nehuen';

  const [reloadKey, setReloadKey] = useState(0);

  // Carga paginada del feed en reposo con caché en memoria solo para las páginas visitadas
  const cachedCurrentFeedPage = feedPagesCache[feedPage];

  useEffect(() => {
    const resetToken = (location.state as { resetExplore?: unknown } | null)?.resetExplore;
    if (resetToken && resetToken !== lastResetExploreRef.current) {
      lastResetExploreRef.current = resetToken;
      const freshSeed = generateFeedSeed();
      spaFeedSession = { seed: freshSeed, pages: {}, totalWineries: 0 };
      setSearchQuery('');
      setFeedSeed(freshSeed);
      setFeedPagesCache({});
      setFeedTotalWineries(0);
      setSearchParams({}, { replace: true });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [location.state, setSearchParams]);

  // Sincroniza el texto de búsqueda debounced con ?q= en la URL sin ensuciar el historial por tecla
  useEffect(() => {
    const currentQ = searchParams.get('q') ?? '';
    if (debouncedQuery === currentQ) return;

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (debouncedQuery) {
          next.set('q', debouncedQuery);
        } else {
          next.delete('q');
        }
        next.delete('page');
        return next;
      },
      { replace: true },
    );
  }, [debouncedQuery, searchParams, setSearchParams]);

  useEffect(() => {
    if (isFiltering) return;
    if (cachedCurrentFeedPage !== undefined) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    const controller = new AbortController();
    setIsLoading(true);

    async function loadFeed() {
      try {
        const feed = await getCatalogFeed(
          {
            seed: feedSeed,
            pageNumber: feedPage,
            pageSize: 4,
            winesPerBlock: 12,
          },
          controller.signal,
        );

        if (isMounted) {
          setFeedPagesCache((prev) => {
            const nextPages = { ...prev, [feedPage]: feed.blocks };
            spaFeedSession = {
              seed: feedSeed,
              pages: nextPages,
              totalWineries: feed.totalWineries,
            };
            return nextPages;
          });
          setFeedTotalWineries(feed.totalWineries);
          setIsLoading(false);
          setFetchError(null);
        }
      } catch (err: unknown) {
        if (axios.isCancel(err) || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        console.error('Error al cargar feed de bodegas:', err);
        if (isMounted) {
          setFetchError('No se pudieron cargar las etiquetas del catálogo. Intentá nuevamente.');
          setIsLoading(false);
        }
      }
    }

    void loadFeed();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [isFiltering, cachedCurrentFeedPage, feedSeed, feedPage, reloadKey]);

  // Carga reactiva de búsqueda / filtros conectados al backend
  useEffect(() => {
    if (!isFiltering) return;

    let isMounted = true;
    const controller = new AbortController();
    setIsLoading(true);

    async function loadFilteredCatalog() {
      try {
        const wineTypeParam =
          activeChip === 'Blancos'
            ? 'White'
            : activeChip === 'Espumantes'
              ? 'Sparkling'
              : undefined;

        const items = await searchCatalogWines(
          {
            search: debouncedQuery || undefined,
            wineType: wineTypeParam,
            minRating: minRating ?? undefined,
            maxRating: maxRating ?? undefined,
            pageSize: 100,
          },
          controller.signal,
        );

        if (isMounted) {
          const mapped = items.map(catalogWineToDashboardWine);
          setCatalogWines(mapped);
          setIsLoading(false);
          setFetchError(null);
        }
      } catch (err: unknown) {
        if (axios.isCancel(err) || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        console.error('Error al cargar catálogo de vinos:', err);
        if (isMounted) {
          setFetchError('No se pudieron cargar las etiquetas del catálogo. Intentá nuevamente.');
          setIsLoading(false);
        }
      }
    }

    void loadFilteredCatalog();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [isFiltering, debouncedQuery, activeChip, minRating, maxRating, reloadKey]);

  const handleRetry = () => {
    setIsLoading(true);
    setFetchError(null);
    if (!isFiltering) {
      if (spaFeedSession) {
        spaFeedSession = { ...spaFeedSession, pages: {} };
      }
      setFeedPagesCache({});
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    }
    setReloadKey((prev) => prev + 1);
  };

  // Elevación sutil de la barra sticky al hacer scroll (sin auto-scroll ni blur del Hero)
  useEffect(() => {
    const handleScroll = () => {
      setIsStickyElevated(window.scrollY > 140);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(notificationTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (window.location.hash === '#catalogo') {
      const timer = setTimeout(() => {
        const catalogEl = document.getElementById('catalogo');
        catalogEl?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleUncorkSaved = async (data: UncorkSubmission) => {
    try {
      const vintageId = Number(data.wine.id ? data.wine.id.replace('api-item-', '') : NaN);
      const normalizedRating = data.rating !== null ? normalizeRating(data.rating) : null;
      const comment =
        normalizedRating !== null && data.tastingNotes?.trim()
          ? data.tastingNotes.trim()
          : data.occasion?.trim() || undefined;
      const uncorkBody = {
        rating: normalizedRating,
        comment: normalizedRating !== null ? comment : undefined,
      };

      if (!isNaN(vintageId) && vintageId > 0) {
        await apiClient.post(`/cellars/me/items/${vintageId}/uncork`, uncorkBody);
      } else {
        const cellarRes = await apiClient.get('/cellars/me');
        const userCellars = cellarRes.data;
        if (!Array.isArray(userCellars) || userCellars.length === 0) {
          throw new Error('No tenés una cava creada.');
        }
        const activeCellarId = userCellars[0].id;
        const itemsRes = await apiClient.get(`/cellars/${activeCellarId}/items`);
        const matchingItem = Array.isArray(itemsRes.data)
          ? itemsRes.data.find(
              (it: { name?: string; wineId?: number; wineVintageId?: number }) =>
                it.name === data.wine.name || it.wineId === Number(data.wine.id),
            )
          : null;
        if (!matchingItem) {
          throw new Error('No quedan botellas de esta cosecha en tu cava.');
        }
        await apiClient.post(
          `/cellars/${activeCellarId}/items/${matchingItem.wineVintageId}/uncork`,
          uncorkBody,
        );
      }

      showNotification(
        normalizedRating !== null
          ? `¡Descorche registrado! ${data.wine.name} calificado con ${formatRating(normalizedRating)} ★.`
          : `¡Descorche registrado! ${data.wine.name}.`,
      );
      if (refreshStock) {
        await refreshStock();
      }
      setStockCount((prev) => Math.max(0, prev - 1));
      setFeedPagesCache({});
      setReloadKey((prev) => prev + 1);
    } catch (err: unknown) {
      let errorMsg = 'Error al descorchar la botella.';
      if (axios.isAxiosError(err)) {
        errorMsg = err.response?.data?.detail || err.response?.data?.message || errorMsg;
      } else if (err instanceof Error) {
        errorMsg = err.message;
      }
      showNotification(errorMsg);
    }
  };

  // Filtrado reactivo derivado por chips rápidos + puntaje combinable con búsqueda de texto
  const filteredWines = useMemo(() => {
    return catalogWines
      .filter((wine) => {
        if (minRating !== null && wine.rating < minRating) {
          return false;
        }
        if (maxRating !== null && (wine.rating <= 0 || wine.rating > maxRating)) {
          return false;
        }

        if (activeChip === 'Todos') return true;

        const varietalNorm = normalizeFilterLabel(wine.varietal);
        const regionNorm = normalizeFilterLabel(wine.region);

        if (activeChip === 'Blancos') {
          return (
            varietalNorm.includes('blanco') ||
            varietalNorm.includes('chardonnay') ||
            varietalNorm.includes('torrontes') ||
            wine.bottle === 'white' ||
            wine.bottle === 'white-flute'
          );
        }
        if (activeChip === 'Espumantes') {
          return (
            varietalNorm.includes('espumante') ||
            varietalNorm.includes('champagne') ||
            wine.bottle === 'sparkling'
          );
        }
        if (activeChip === 'Malbec') {
          return varietalNorm.includes('malbec');
        }
        if (activeChip === 'Cabernet Sauvignon') {
          return varietalNorm.includes('cabernet');
        }
        if (activeChip === 'Mendoza') {
          return regionNorm.includes('mendoza');
        }
        if (activeChip === 'Salta') {
          return regionNorm.includes('salta');
        }
        if (activeChip === 'Patagonia') {
          return isPatagoniaRegion(wine.region);
        }

        return true;
      })
      .map((wine) => ({
        ...wine,
        isFavorite: favoriteWineIds.has(Number(wine.id)),
      }));
  }, [catalogWines, activeChip, minRating, maxRating, favoriteWineIds]);

  // Bloques del feed en reposo derivados desde la página visitada en caché con estado de favoritos
  const currentFeedBlocks = cachedCurrentFeedPage ?? [];
  const feedTotalPages = 1 + Math.ceil(Math.max(0, feedTotalWineries - 3) / 4);

  const feedWineryGroups = useMemo<WineryGroup[]>(() => {
    return currentFeedBlocks.map((block) => ({
      key: block.key,
      wineryId: block.wineryId ?? undefined,
      logoImageId: block.logoImageId ?? undefined,
      name: block.name,
      region: block.region,
      initials: block.isCommunity ? 'VC' : getWineryInitials(block.name),
      isCommunity: block.isCommunity,
      totalWines: block.totalWines,
      wines: block.wines.map((item) => ({
        ...catalogWineToDashboardWine(item),
        isFavorite: favoriteWineIds.has(item.id),
      })),
    }));
  }, [currentFeedBlocks, favoriteWineIds]);

  // Agrupamiento inmutable por bodega (para detección de coincidencias de bodega en búsqueda)
  const wineryGroups = useMemo<WineryGroup[]>(() => {
    const grouped = filteredWines.reduce<Map<string, WineryGroup>>((acc, wine) => {
      const wineryName = wine.winery?.trim() || 'Bodega Colección';
      const region = wine.region?.trim() || 'Mendoza, Argentina';
      const groupKey =
        wine.wineryId != null
          ? `winery-id-${wine.wineryId}`
          : `winery-text-${wineryName.toLowerCase()}`;

      const existing = acc.get(groupKey);
      if (existing) {
        acc.set(groupKey, {
          ...existing,
          logoImageId: existing.logoImageId || wine.wineryLogoImageId,
          wines: [...existing.wines, wine],
        });
      } else {
        acc.set(groupKey, {
          key: groupKey,
          wineryId: wine.wineryId,
          logoImageId: wine.wineryLogoImageId,
          name: wineryName,
          region,
          initials: getWineryInitials(wineryName),
          wines: [wine],
        });
      }

      return acc;
    }, new Map());

    return Array.from(grouped.values());
  }, [filteredWines]);

  // Bodegas coincidentes al buscar por texto cuyo término coincide con el nombre de una bodega interactiva
  const matchedWineries = useMemo<WineryGroup[]>(() => {
    if (!isSearching) return [];
    const queryNorm = normalizeFilterLabel(effectiveQuery);
    if (queryNorm.length < 2) return [];

    return wineryGroups.filter(
      (group) => group.wineryId != null && normalizeFilterLabel(group.name).includes(queryNorm),
    );
  }, [isSearching, effectiveQuery, wineryGroups]);

  // Paginación de vinos sueltos en modo búsqueda / filtro activo (4 filas x 4 columnas = 16 vinos)
  const WINES_PER_SEARCH_PAGE = 16;
  const totalPages = Math.max(1, Math.ceil(filteredWines.length / WINES_PER_SEARCH_PAGE));
  const safePage = Math.min(urlPage, totalPages);

  const paginatedSearchWines = useMemo(() => {
    const start = (safePage - 1) * WINES_PER_SEARCH_PAGE;
    return filteredWines.slice(start, start + WINES_PER_SEARCH_PAGE);
  }, [filteredWines, safePage]);

  const handlePageChange = (newPage: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (newPage > 1) {
        next.set('page', String(newPage));
      } else {
        next.delete('page');
      }
      return next;
    });
    const catalogEl = document.getElementById('catalogo');
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleFeedPageChange = (newPage: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (newPage > 1) {
        next.set('page', String(newPage));
      } else {
        next.delete('page');
      }
      return next;
    });
    const catalogEl = document.getElementById('catalogo');
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSearchChange = useCallback((nextQuery: string) => {
    setSearchQuery(nextQuery);
  }, []);

  const handleChipSelect = useCallback(
    (chip: string) => {
      const nextChip = activeChip === chip && chip !== 'Todos' ? 'Todos' : chip;
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextChip !== 'Todos') {
            next.set('chip', nextChip);
          } else {
            next.delete('chip');
          }
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [activeChip, setSearchParams],
  );

  const handleRatingRangeSelect = useCallback(
    (nextMinRating: number | null, nextMaxRating: number | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextMinRating !== null) {
            next.set('rating', String(nextMinRating));
          } else {
            next.delete('rating');
          }
          if (nextMaxRating !== null) {
            next.set('maxRating', String(nextMaxRating));
          } else {
            next.delete('maxRating');
          }
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  return (
    <Box
      sx={{
        position: 'relative',
        minHeight: '100vh',
        bgcolor: '#0d0d0f',
        color: '#e5e1e4',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {/* Fondo ambiental continuo (dot pattern + resplandor borgoña suave sin cortes horizontales) */}
      <Box
        aria-hidden="true"
        sx={{
          pointerEvents: 'none',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: isFiltering ? 210 : 400,
          zIndex: 0,
          overflow: 'hidden',
          transition: 'height 280ms ease, opacity 240ms ease',
          backgroundImage:
            'radial-gradient(ellipse 75% 70% at 50% 0%, rgba(120, 20, 40, 0.16), transparent 72%)',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            opacity: isFiltering ? 0.04 : 0.14,
            transition: 'opacity 240ms ease',
            backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)',
            backgroundSize: '24px 24px',
            maskImage: 'radial-gradient(ellipse 68% 72% at 50% 30%, #000 35%, transparent 100%)',
          }}
        />
      </Box>

      {/* Toast de Notificación Flotante */}
      {notification && (
        <Box
          component="aside"
          role="status"
          aria-live="polite"
          sx={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 1300,
            maxWidth: 420,
          }}
        >
          <Alert
            icon={<CheckCircleOutlineRoundedIcon sx={{ color: '#fbbf24' }} />}
            severity="info"
            sx={{
              bgcolor: '#1c1c22',
              color: '#f5f5f4',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: 3,
              boxShadow: '0 20px 40px -12px rgba(0, 0, 0, 0.75)',
              '& .MuiAlert-message': { fontSize: '0.78rem', fontWeight: 500 },
            }}
          >
            {notification}
          </Alert>
        </Box>
      )}

      {/* 1. Hero equilibrado con <Collapse in={!isFiltering}> sobre saludo, titular y subtítulo */}
      <Box
        component="section"
        id="hero-section"
        aria-labelledby="welcome-title"
        sx={{
          position: 'relative',
          zIndex: 10,
          pt: '72px',
        }}
      >
        <Collapse
          in={!isFiltering}
          timeout={260}
          data-testid="hero-intro-collapse"
          data-collapsed={isFiltering ? 'true' : 'false'}
        >
          <Container
            maxWidth="md"
            sx={{
              textAlign: 'center',
              pt: { xs: 3, sm: 4.5, md: '5.5vh' },
              pb: { xs: 2, sm: 2.5 },
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <Typography
              variant="overline"
              sx={{
                color: '#a8a29e',
                fontSize: { xs: '0.68rem', sm: '0.74rem' },
                letterSpacing: '0.22em',
                mb: 0.75,
              }}
            >
              {getGreeting().toUpperCase()}, {displayName.toUpperCase()}
            </Typography>

            <Typography
              id="welcome-title"
              variant="h1"
              sx={{
                fontSize: { xs: '2rem', sm: '2.7rem', lg: '3.1rem' },
                lineHeight: 1.12,
                color: '#f5f5f4',
                mb: 1,
              }}
            >
              ¿Qué vamos a{' '}
              <Box
                component="span"
                sx={{
                  backgroundImage: 'linear-gradient(90deg, #f5f5f4 0%, #fecdd3 52%, #fde68a 100%)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  color: 'transparent',
                }}
              >
                descorchar
              </Box>{' '}
              hoy?
            </Typography>

            <Divider
              aria-hidden="true"
              sx={{ width: 52, borderColor: 'rgba(163, 163, 163, 0.3)', my: 0.75 }}
            />

            <Typography
              variant="body2"
              sx={{
                color: '#a8a29e',
                maxWidth: 520,
                fontSize: { xs: '0.84rem', sm: '0.92rem' },
                lineHeight: 1.55,
              }}
            >
              Tu cava, tu historial de cata y las mejores bodegas argentinas, reunidas en un solo lugar.
            </Typography>
          </Container>
        </Collapse>
      </Box>

      {/* 2. Bloque Unificado STICKY: TextField de búsqueda + FilterChips (coordinado con DashboardNavbar de 72px) */}
      <Box
        component="section"
        aria-label="Buscador y filtros del catálogo"
        data-testid="sticky-search-bar"
        sx={{
          position: 'sticky',
          top: 'var(--ayvino-navbar-offset, 72px)',
          zIndex: 35,
          width: '100%',
          py: { xs: 1.5, sm: 2 },
          px: { xs: 2, sm: 3 },
          bgcolor:
            isStickyElevated || isFiltering
              ? 'rgba(13, 13, 15, 0.92)'
              : 'transparent',
          backdropFilter: isStickyElevated || isFiltering ? 'blur(16px)' : 'none',
          borderBottom: '1px solid',
          borderColor:
            isStickyElevated || isFiltering
              ? 'rgba(255, 255, 255, 0.08)'
              : 'transparent',
          boxShadow:
            isStickyElevated || isFiltering
              ? '0 14px 32px -18px rgba(0, 0, 0, 0.85)'
              : 'none',
          transition:
            'top 300ms ease, background-color 200ms ease, border-color 200ms ease, box-shadow 200ms ease',
        }}
      >
        <Box sx={{ maxWidth: 1280, mx: 'auto' }}>
          <QuickActions value={searchQuery} onSearch={handleSearchChange} />
          <Box sx={{ mt: 2 }}>
            <FilterChips
              activeChip={activeChip}
              onSelectChip={handleChipSelect}
              minRating={minRating}
              maxRating={maxRating}
              onSelectRatingRange={handleRatingRangeSelect}
            />
          </Box>
        </Box>
      </Box>

      {/* Aire sutil inferior del Hero en reposo (colapsa suavemente al buscar o filtrar) */}
      <Collapse in={!isFiltering} timeout={260}>
        <Box aria-hidden="true" sx={{ height: { xs: 8, sm: 16, md: '2.5vh' } }} />
      </Collapse>

      {/* 3. Contenido Principal: Catálogo alineado al ancho del Navbar (1280px) */}
      <Box sx={{ position: 'relative', zIndex: 10, width: '100%', flex: 1 }}>
        <Box
          component="main"
          sx={{
            position: 'relative',
            zIndex: 20,
            width: '100%',
            maxWidth: 1280,
            mx: 'auto',
            px: { xs: 2, sm: 3 },
            pt: isFiltering ? { xs: 2, sm: 2.5 } : { xs: 1.5, sm: 2 },
            pb: { xs: 10, sm: 14 },
          }}
        >
          <Box
            component="section"
            id="catalogo"
            aria-label={isFiltering ? 'Resultados de búsqueda' : 'Catálogo por bodegas'}
            sx={{
              scrollMarginTop: '180px',
              display: 'flex',
              flexDirection: 'column',
              gap: { xs: 3, sm: 4 },
            }}
          >

            {/* Error State con botón de reintentar */}
            {fetchError && !isLoading && (
              <Paper
                elevation={0}
                sx={{
                  borderRadius: 4,
                  border: '1px solid rgba(244, 63, 94, 0.22)',
                  bgcolor: 'rgba(20, 20, 23, 0.85)',
                  backdropFilter: 'blur(12px)',
                  p: { xs: 4, sm: 5 },
                  textAlign: 'center',
                }}
              >
                <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
                  <ErrorOutlineRoundedIcon sx={{ fontSize: 34, color: '#fb7185' }} />
                  <Typography variant="h4" sx={{ fontSize: '1.15rem', color: '#f5f5f4' }}>
                    Ocurrió un error al cargar las etiquetas
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#a3a3a3', maxWidth: 380 }}>
                    {fetchError}
                  </Typography>
                  <Button
                    type="button"
                    variant="outlined"
                    startIcon={<RefreshRoundedIcon sx={{ fontSize: 16 }} />}
                    onClick={handleRetry}
                    sx={{
                      mt: 1,
                      borderRadius: 2.5,
                      borderColor: 'rgba(255, 255, 255, 0.12)',
                      bgcolor: '#1c1c22',
                      color: '#e5e5e5',
                      fontSize: '0.75rem',
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      '&:hover': {
                        bgcolor: 'rgba(255, 255, 255, 0.08)',
                        borderColor: 'rgba(255, 255, 255, 0.22)',
                      },
                    }}
                  >
                    Reintentar
                  </Button>
                </Stack>
              </Paper>
            )}

            {/* Loading State */}
            {isLoading && (
              <Box
                component="ul"
                aria-label="Cargando catálogo de vinos..."
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: 'repeat(2, 1fr)',
                    lg: 'repeat(4, 1fr)',
                  },
                  gap: 2.5,
                  m: 0,
                  p: 0,
                  listStyle: 'none',
                }}
              >
                {['sk-1', 'sk-2', 'sk-3', 'sk-4', 'sk-5', 'sk-6', 'sk-7', 'sk-8'].map((slotKey) => (
                  <WineCardSkeleton key={slotKey} />
                ))}
              </Box>
            )}

            {/* Empty State: Búsqueda o filtro sin resultados */}
            {!isLoading &&
              !fetchError &&
              ((isFiltering && filteredWines.length === 0) ||
                (!isFiltering && feedWineryGroups.length === 0)) && (
              <Paper
                elevation={0}
                sx={{
                  borderRadius: 4,
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  bgcolor: 'rgba(20, 20, 23, 0.85)',
                  backdropFilter: 'blur(12px)',
                  p: { xs: 4, sm: 6 },
                  textAlign: 'center',
                }}
              >
                <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
                  <WineBarOutlinedIcon sx={{ fontSize: 34, color: '#a3a3a3' }} />
                  <Typography variant="h4" sx={{ fontSize: '1.25rem', color: '#f5f5f4' }}>
                    No se encontraron etiquetas
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#a3a3a3', maxWidth: 420 }}>
                    {isSearching
                      ? `No encontramos resultados para «${effectiveQuery}». Podés crear este vino para la comunidad o ajustar los filtros.`
                      : 'Probá ajustando el filtro o el término de búsqueda para ver más resultados.'}
                  </Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 1 }}>
                    {isSearching && (
                      <Button
                        type="button"
                        variant="contained"
                        startIcon={<AddRoundedIcon sx={{ fontSize: 18 }} />}
                        onClick={() => handleCreateWine(effectiveQuery)}
                        sx={{
                          borderRadius: 2.5,
                          bgcolor: '#722f37',
                          color: '#fff',
                          fontSize: '0.75rem',
                          letterSpacing: '0.06em',
                          textTransform: 'uppercase',
                          '&:hover': { bgcolor: '#881337' },
                        }}
                      >
                        Crear vino de comunidad
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outlined"
                      onClick={handleResetFilters}
                      sx={{
                        borderRadius: 2.5,
                        borderColor: 'rgba(255, 255, 255, 0.12)',
                        bgcolor: '#1c1c22',
                        color: '#e5e5e5',
                        fontSize: '0.75rem',
                        letterSpacing: '0.06em',
                        textTransform: 'uppercase',
                        '&:hover': {
                          bgcolor: 'rgba(255, 255, 255, 0.08)',
                          borderColor: 'rgba(255, 255, 255, 0.22)',
                        },
                      }}
                    >
                      Restablecer filtros
                    </Button>
                  </Stack>
                </Stack>
              </Paper>
            )}

            {/* MODO BÚSQUEDA / FILTRO ACTIVO: Grilla directa de vinos sueltos (+ acceso rápido a bodega coincidente) */}
            {!isLoading && !fetchError && isFiltering && filteredWines.length > 0 && (
              <Stack spacing={3}>
                <Stack
                  direction="row"
                  sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}
                >
                  <Typography
                    variant="caption"
                    aria-live="polite"
                    sx={{
                      fontFamily: 'monospace',
                      color: '#a8a29e',
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                    }}
                  >
                    {filteredWines.length}{' '}
                    {filteredWines.length === 1 ? 'vino encontrado' : 'vinos encontrados'}
                    {effectiveQuery ? ` para «${effectiveQuery}»` : ''}
                    {activeChip !== 'Todos' ? ` · ${activeChip}` : ''}
                    {minRating !== null ? ` · ★ ${minRating.toFixed(1)}+` : ''}
                    {maxRating !== null ? ` · ★ ≤ ${maxRating.toFixed(1)}` : ''}
                  </Typography>
                </Stack>

                {/* Coincidencia directa de bodega al buscar por nombre */}
                {matchedWineries.length > 0 && (
                  <Stack
                    direction="row"
                    useFlexGap
                    spacing={1.5}
                    data-testid="matched-wineries-strip"
                    sx={{ flexWrap: 'wrap' }}
                  >
                    {matchedWineries.map((winery) => {
                      const logoSrc = winery.logoImageId ? imageUrl(winery.logoImageId, 'logo') : null;
                      return (
                        <Paper
                          key={`matched-${winery.key}`}
                          elevation={0}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5,
                            px: 2,
                            py: 1.25,
                            borderRadius: 3,
                            bgcolor: 'rgba(20, 20, 24, 0.9)',
                            border: '1px solid rgba(255, 255, 255, 0.09)',
                          }}
                        >
                          <Avatar
                            src={logoSrc || undefined}
                            alt={winery.name}
                            variant="rounded"
                            sx={{
                              width: 36,
                              height: 36,
                              bgcolor: '#292524',
                              color: '#f5f5f4',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              border: '1px solid rgba(255,255,255,0.1)',
                            }}
                          >
                            {winery.initials}
                          </Avatar>

                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="subtitle2" noWrap sx={{ color: '#f5f5f4', fontWeight: 600 }}>
                              {winery.name}
                            </Typography>
                            <Typography variant="caption" noWrap sx={{ color: '#a8a29e', display: 'block' }}>
                              {winery.region}
                            </Typography>
                          </Box>

                          {winery.wineryId !== undefined && (
                            <Button
                              component={Link}
                              to={`/bodegas/${winery.wineryId}`}
                              size="small"
                              endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 14 }} />}
                              sx={{
                                ml: 1,
                                borderRadius: 2,
                                fontSize: '0.72rem',
                                color: '#fecdd3',
                                bgcolor: 'rgba(114, 47, 55, 0.28)',
                                border: '1px solid rgba(190, 18, 60, 0.35)',
                                '&:hover': {
                                  bgcolor: 'rgba(114, 47, 55, 0.45)',
                                  color: '#fff',
                                },
                              }}
                            >
                              Ver bodega
                            </Button>
                          )}
                        </Paper>
                      );
                    })}
                  </Stack>
                )}

                {/* Grilla directa de vinos sueltos (cards sin modificar) */}
                <Box
                  component="ul"
                  data-testid="search-results-grid"
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: '1fr',
                      sm: 'repeat(2, 1fr)',
                      lg: 'repeat(4, 1fr)',
                    },
                    gap: 2.5,
                    m: 0,
                    p: 0,
                    listStyle: 'none',
                  }}
                >
                  {paginatedSearchWines.map((wine) => (
                    <DashboardWineCard
                      key={`search-wine-${wine.id}`}
                      wine={wine}
                      onAddToCellar={handleAddToCellar}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </Box>

                {totalPages > 1 && (
                  <Stack
                    component="nav"
                    aria-label="Paginación de resultados"
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={2}
                    sx={{
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      pt: 3,
                      borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                    }}
                  >
                    <Typography variant="caption" sx={{ color: '#a3a3a3' }}>
                      Mostrando{' '}
                      <Box component="span" sx={{ fontFamily: 'monospace', color: '#e5e5e5' }}>
                        {(safePage - 1) * WINES_PER_SEARCH_PAGE + 1}
                      </Box>
                      –
                      <Box component="span" sx={{ fontFamily: 'monospace', color: '#e5e5e5' }}>
                        {Math.min(safePage * WINES_PER_SEARCH_PAGE, filteredWines.length)}
                      </Box>{' '}
                      de{' '}
                      <Box component="span" sx={{ fontFamily: 'monospace', color: '#e5e5e5' }}>
                        {filteredWines.length}
                      </Box>{' '}
                      vinos
                    </Typography>

                    <Pagination
                      count={totalPages}
                      page={safePage}
                      onChange={(_event, page) => handlePageChange(page)}
                      shape="rounded"
                      color="primary"
                      sx={{
                        '& .MuiPaginationItem-root': {
                          color: '#a3a3a3',
                          borderColor: 'rgba(255,255,255,0.08)',
                        },
                        '& .MuiPaginationItem-root.Mui-selected': {
                          bgcolor: '#722f37',
                          color: '#fff',
                          '&:hover': { bgcolor: '#881337' },
                        },
                      }}
                    />
                  </Stack>
                )}

                {isSearching && (
                  <Paper
                    elevation={0}
                    data-testid="create-community-wine-cta"
                    sx={{
                      p: { xs: 2.5, sm: 3 },
                      borderRadius: 3.5,
                      bgcolor: 'rgba(20, 20, 24, 0.88)',
                      border: '1px dashed rgba(190, 18, 60, 0.42)',
                      display: 'flex',
                      flexDirection: { xs: 'column', sm: 'row' },
                      alignItems: { xs: 'flex-start', sm: 'center' },
                      justifyContent: 'space-between',
                      gap: 2,
                    }}
                  >
                    <Box>
                      <Typography variant="subtitle1" sx={{ color: '#f5f5f4', fontWeight: 600 }}>
                        ¿No encontraste «{effectiveQuery}»?
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#a8a29e' }}>
                        Proponelo como un vino nuevo de comunidad y sumalo al catálogo de AyVino.
                      </Typography>
                    </Box>
                    <Button
                      type="button"
                      variant="contained"
                      startIcon={<AddRoundedIcon sx={{ fontSize: 18 }} />}
                      onClick={() => handleCreateWine(effectiveQuery)}
                      sx={{
                        flexShrink: 0,
                        borderRadius: 2.5,
                        bgcolor: '#722f37',
                        color: '#fff',
                        fontSize: '0.75rem',
                        letterSpacing: '0.06em',
                        textTransform: 'uppercase',
                        '&:hover': { bgcolor: '#881337' },
                      }}
                    >
                      Crear vino de comunidad
                    </Button>
                  </Paper>
                )}
              </Stack>
            )}

            {/* MODO REPOSO: Exploración paginada por Bodegas (caché solo de páginas visitadas) */}
            {!isLoading && !fetchError && !isFiltering && feedWineryGroups.length > 0 && (
              <Stack spacing={7}>
                {feedWineryGroups.map((group) => (
                  <WineryBlock
                    key={group.key}
                    wineryId={group.isCommunity ? undefined : group.wineryId}
                    logoImageId={group.logoImageId}
                    name={group.name}
                    region={group.region}
                    initials={group.initials}
                    total={group.totalWines ?? group.wines.length}
                    wines={group.wines}
                    onAddToCellar={handleAddToCellar}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}

                {feedTotalPages > 1 && (
                  <Stack
                    component="nav"
                    aria-label="Paginación de bodegas"
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={2}
                    sx={{
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      pt: 4,
                      borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                    }}
                  >
                    <Typography variant="caption" sx={{ color: '#a3a3a3' }}>
                      Página{' '}
                      <Box component="span" sx={{ fontFamily: 'monospace', color: '#e5e5e5' }}>
                        {feedPage}
                      </Box>{' '}
                      de{' '}
                      <Box component="span" sx={{ fontFamily: 'monospace', color: '#e5e5e5' }}>
                        {feedTotalPages}
                      </Box>
                    </Typography>

                    <Pagination
                      count={feedTotalPages}
                      page={feedPage}
                      onChange={(_event, page) => handleFeedPageChange(page)}
                      shape="rounded"
                      color="primary"
                      sx={{
                        '& .MuiPaginationItem-root': {
                          color: '#a3a3a3',
                          borderColor: 'rgba(255,255,255,0.08)',
                        },
                        '& .MuiPaginationItem-root.Mui-selected': {
                          bgcolor: '#722f37',
                          color: '#fff',
                          '&:hover': { bgcolor: '#881337' },
                        },
                      }}
                    />
                  </Stack>
                )}
              </Stack>
            )}
          </Box>
        </Box>

        {/* Fundido suave de salida hacia el Footer */}
        <Box
          aria-hidden="true"
          sx={{
            pointerEvents: 'none',
            position: 'absolute',
            insetInline: 0,
            bottom: 0,
            height: 96,
            background: 'linear-gradient(to top, #0d0d0f, rgba(13, 13, 15, 0.8), transparent)',
            zIndex: 10,
          }}
        />
      </Box>

      {/* Modal Profesional de Descorche y Ficha Técnica */}
      <UncorkDialog
        wine={uncorkingWine}
        onClose={() => setUncorkingWine(null)}
        onSave={handleUncorkSaved}
      />

      {/* Modal de Alta Rápida e Ingreso a Cava */}
      <QuickAddBottleModal
        isOpen={isCreateModalOpen}
        mode={activeCellarWine ? 'cava' : 'catalog'}
        initialName={createInitialName || searchParams.get('q') || ''}
        initialWine={activeCellarWine}
        showToast={showNotification}
        onClose={handleCloseQuickAdd}
        onAddBottle={async (payload) => {
          if (refreshStock) {
            await refreshStock();
          } else {
            setStockCount((prev) => prev + payload.units);
          }
          setFeedPagesCache({});
          setReloadKey((prev) => prev + 1);
        }}
      />
    </Box>
  );
}
