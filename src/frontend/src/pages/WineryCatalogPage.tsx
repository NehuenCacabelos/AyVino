import { useMemo, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import {
  Plus,
  Clock,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react';
import { DashboardWineCard, WineCardSkeleton } from '../features/dashboard';
import {
  useWinery,
  useWineryCatalog,
  WineryCatalogRibbon,
  WineryCatalogToolbar,
  WineryCatalogEmptyState,
  filterAndSortCatalogWines,
  toPublicCatalogWine,
  adaptWineryPublicCatalogWineToDashboardWine,
  getAttentionStatusChips,
  type CatalogDataStatus,
  type CatalogSortOption,
} from '../features/winery';

const PAGE_SIZE = 12;

const VALID_WINE_TYPES: Record<string, string> = {
  red: 'Red',
  white: 'White',
  rose: 'Rose',
  sparkling: 'Sparkling',
  orange: 'Orange',
};

const VALID_SORT_OPTIONS = new Set<CatalogSortOption>([
  'name_asc',
  'name_desc',
  'rating_desc',
  'year_desc',
]);

const VALID_WINERY_PENDING_STATUSES = new Set(['Draft', 'Rejected']);
const VALID_WINERY_APPROVED_STATUSES = new Set(['Approved', 'Pending', 'Rejected']);

export default function WineryCatalogPage() {
  const { winery } = useWinery();
  const { catalog, isLoading, error, reload } = useWineryCatalog();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // Redireccionar ?action=new o ?nuevo=1 hacia /bodega/vinos/nuevo
  const actionParam = searchParams.get('action');
  const nuevoParam = searchParams.get('nuevo');
  useEffect(() => {
    if (actionParam === 'new' || nuevoParam === '1') {
      navigate('/bodega/vinos/nuevo', { replace: true });
    }
  }, [actionParam, nuevoParam, navigate]);

  // Extraer valores estables del catálogo para memoización
  const wines = catalog?.wines;
  const wineryStatus = catalog?.wineryStatus;
  const isWineryPending = catalog?.wineryStatus === 'Pending' || winery?.status === 'Pending';
  const isWineryRejected = catalog?.wineryStatus === 'Rejected' || winery?.status === 'Rejected';

  // Lista de uvas únicas derivadas del catálogo
  const availableGrapes = useMemo(() => {
    if (!wines) return [];
    const grapesSet = new Set<string>();
    for (const w of wines) {
      for (const v of w.vintages) {
        for (const g of v.grapes) {
          if (g.grapeName) grapesSet.add(g.grapeName);
        }
      }
    }
    return Array.from(grapesSet).sort((a, b) => a.localeCompare(b, 'es'));
  }, [wines]);

  // Lista de años únicos derivados del catálogo
  const availableYears = useMemo(() => {
    if (!wines) return [];
    const yearsSet = new Set<number>();
    for (const w of wines) {
      for (const v of w.vintages) {
        if (typeof v.year === 'number' && !isNaN(v.year)) {
          yearsSet.add(v.year);
        }
      }
    }
    return Array.from(yearsSet).sort((a, b) => b - a);
  }, [wines]);

  // Derivar filtros, orden y página únicamente desde URLSearchParams (sin useState duplicado)
  const searchQuery = searchParams.get('q') ?? '';
  const rawType = searchParams.get('tipo')?.trim().toLowerCase() ?? '';
  const wineType = VALID_WINE_TYPES[rawType] ?? 'All';

  const rawGrape = searchParams.get('uva');
  const grape = rawGrape && (!wines || availableGrapes.includes(rawGrape)) ? rawGrape : 'All';

  const rawYear = searchParams.get('anio');
  const year =
    rawYear && (!wines || availableYears.some((y) => String(y) === rawYear)) ? rawYear : 'All';

  const rawStatus = searchParams.get('estado');
  const validStatusSet = isWineryPending
    ? VALID_WINERY_PENDING_STATUSES
    : VALID_WINERY_APPROVED_STATUSES;
  const vintageStatus =
    rawStatus &&
    (catalog ? validStatusSet.has(rawStatus) : rawStatus === 'Draft' || VALID_WINERY_APPROVED_STATUSES.has(rawStatus))
      ? rawStatus
      : 'All';

  const rawDataStatus = searchParams.get('datos');
  const dataStatus: CatalogDataStatus =
    rawDataStatus === 'incompletos' ? 'Incomplete' : 'All';

  const rawSort = searchParams.get('orden') as CatalogSortOption | null;
  const sortBy: CatalogSortOption =
    rawSort && VALID_SORT_OPTIONS.has(rawSort) ? rawSort : 'name_asc';

  const updateCatalogParams = useCallback(
    (updates: Record<string, string | null>, options?: { resetPage?: boolean }) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(updates)) {
            if (value === null || value === '') {
              next.delete(key);
            } else {
              next.set(key, value);
            }
          }
          if (options?.resetPage) {
            next.delete('pagina');
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  // Indicador de filtros activos
  const hasOtherFilters =
    searchQuery.trim() !== '' ||
    wineType !== 'All' ||
    grape !== 'All' ||
    year !== 'All' ||
    vintageStatus !== 'All';

  const hasActiveFilters =
    hasOtherFilters ||
    dataStatus !== 'All' ||
    sortBy !== 'name_asc';

  // Handler para restablecer filtros en URL limpia
  const handleResetFilters = () => {
    updateCatalogParams(
      {
        q: null,
        tipo: null,
        uva: null,
        anio: null,
        estado: null,
        datos: null,
        orden: null,
      },
      { resetPage: true }
    );
  };

  // Filtrado y ordenamiento reactivo (Inmutable)
  const filteredWines = useMemo(() => {
    if (!wines) return [];
    return filterAndSortCatalogWines(wines, {
      searchQuery,
      wineType,
      grape,
      year,
      vintageStatus,
      dataStatus,
      sortBy,
      wineryStatus,
    });
  }, [wines, wineryStatus, searchQuery, wineType, grape, year, vintageStatus, dataStatus, sortBy]);

  // Paginación derivada (Inmutable)
  const totalPages = Math.max(1, Math.ceil(filteredWines.length / PAGE_SIZE));
  const rawPage = searchParams.get('pagina');
  const parsedPage = rawPage && /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const normalizedPage = parsedPage >= 1 ? parsedPage : 1;
  const safeCurrentPage = wines ? Math.min(normalizedPage, totalPages) : normalizedPage;

  const paginatedWines = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredWines.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredWines, safeCurrentPage]);

  const regionName = winery?.location
    ? `${winery.location.regionName}, ${winery.location.stateName}`
    : undefined;

  if (isLoading && !catalog) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-[#121015] rounded-2xl border border-white/5" />
        <div className="h-32 bg-[#121015] rounded-2xl border border-white/5" />
        <Box
          component="ul"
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
      </div>
    );
  }

  if (error && !catalog) {
    return (
      <div className="p-8 text-center rounded-2xl bg-rose-950/20 border border-rose-900/40 space-y-3">
        <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
        <h3 className="font-serif text-lg text-zinc-100">Error al cargar el catálogo</h3>
        <p className="text-xs text-rose-300/80">{error}</p>
        <button
          type="button"
          onClick={() => void reload()}
          className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-200 hover:text-white transition-colors cursor-pointer"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Encabezado Editorial */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-2 border-b border-white/5">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-neutral-400 font-medium">
            Portfolio Oficial de Cosechas
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold mt-1 text-neutral-100 tracking-tight">
            Mi catálogo
          </h1>
          <p className="text-xs text-neutral-400 mt-1 font-sans leading-relaxed">
            Administrá tus botellas oficiales, cortes varietales y añadas habilitadas para la comunidad.
          </p>
        </div>

        {/* Acciones principales del Encabezado */}
        <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
          {!isWineryRejected && (
            <button
              type="button"
              onClick={() => navigate('/bodega/vinos/nuevo')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6e1a24] hover:bg-[#85222e] text-zinc-100 border border-rose-800/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva etiqueta</span>
            </button>
          )}
        </div>
      </div>

      {/* Cartel Informativo: Bodega en Revisión */}
      {isWineryPending && (
        <div
          role="status"
          className="flex items-start gap-3.5 p-4 rounded-2xl bg-amber-950/20 border border-amber-800/40 text-amber-200 text-xs font-sans shadow-lg animate-in fade-in"
        >
          <Clock className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium text-amber-100">Tu bodega está en revisión</p>
            <p className="text-amber-200/80 leading-relaxed">
              Podés cargar tus vinos: permanecerán como borradores privados y serán visibles para los usuarios una vez que el equipo de moderación apruebe tu bodega.
            </p>
          </div>
        </div>
      )}

      {/* Cartel Informativo: Aviso de Límite HasMore */}
      {catalog?.hasMore && (
        <div
          role="status"
          className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 border border-white/10 text-neutral-300 text-xs font-sans shadow-sm"
        >
          <Info className="w-4 h-4 text-rose-400 shrink-0" />
          <span>Mostrando las primeras 200 etiquetas de tu bodega.</span>
        </div>
      )}

      {/* Cinta de Totales */}
      {catalog?.totals && (
        <WineryCatalogRibbon
          totals={catalog.totals}
          isWineryPending={isWineryPending}
        />
      )}

      {/* Barra de Herramientas y Filtros */}
      <WineryCatalogToolbar
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          updateCatalogParams({ q: val || null }, { resetPage: true });
        }}
        wineType={wineType}
        onWineTypeChange={(val) => {
          updateCatalogParams({ tipo: val === 'All' ? null : val }, { resetPage: true });
        }}
        grape={grape}
        onGrapeChange={(val) => {
          updateCatalogParams({ uva: val === 'All' ? null : val }, { resetPage: true });
        }}
        year={year}
        onYearChange={(val) => {
          updateCatalogParams({ anio: val === 'All' ? null : val }, { resetPage: true });
        }}
        vintageStatus={vintageStatus}
        onVintageStatusChange={(val) => {
          updateCatalogParams({ estado: val === 'All' ? null : val }, { resetPage: true });
        }}
        dataStatus={dataStatus}
        onDataStatusChange={(val) => {
          updateCatalogParams(
            { datos: val === 'Incomplete' ? 'incompletos' : null },
            { resetPage: true }
          );
        }}
        sortBy={sortBy}
        onSortByChange={(val) => {
          updateCatalogParams({ orden: val === 'name_asc' ? null : val }, { resetPage: true });
        }}
        onResetFilters={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
        availableGrapes={availableGrapes}
        availableYears={availableYears}
        isWineryPending={isWineryPending}
      />

      {/* Contenido: Grilla de Vinos o Estado Vacío */}
      {filteredWines.length === 0 ? (
        <WineryCatalogEmptyState
          isFiltered={hasActiveFilters}
          isAllDataCompleteEmpty={
            dataStatus === 'Incomplete' && !hasOtherFilters && (wines?.length ?? 0) > 0
          }
          onClearDataStatusFilter={() => {
            updateCatalogParams({ datos: null }, { resetPage: true });
          }}
          onResetFilters={handleResetFilters}
          onCreateWine={() => navigate('/bodega/vinos/nuevo')}
          canCreateWine={!isWineryRejected}
        />
      ) : (
        <div className="space-y-6">
          <Box
            component="ul"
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
            {paginatedWines.map((wine) => {
              const dashboardWine = adaptWineryPublicCatalogWineToDashboardWine(
                toPublicCatalogWine(wine),
                winery?.name,
                winery?.id,
                regionName
              );
              return (
                <DashboardWineCard
                  key={wine.id}
                  wine={dashboardWine}
                  to={`/bodega/vinos/${wine.id}`}
                  hideQuickActions
                  statusChips={getAttentionStatusChips(wine.vintages, catalog?.wineryStatus)}
                />
              );
            })}
          </Box>

          {/* Barra de Paginación */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-white/5 text-xs text-neutral-400">
              <span className="font-mono">
                Página {safeCurrentPage} de {totalPages} ({filteredWines.length} etiquetas)
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const prevPage = Math.max(1, safeCurrentPage - 1);
                    updateCatalogParams({ pagina: prevPage <= 1 ? null : String(prevPage) });
                  }}
                  disabled={safeCurrentPage <= 1}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none border border-white/10 text-neutral-200 transition-colors cursor-pointer"
                  aria-label="Página anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextPage = Math.min(totalPages, safeCurrentPage + 1);
                    updateCatalogParams({ pagina: nextPage <= 1 ? null : String(nextPage) });
                  }}
                  disabled={safeCurrentPage >= totalPages}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none border border-white/10 text-neutral-200 transition-colors cursor-pointer"
                  aria-label="Página siguiente"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
