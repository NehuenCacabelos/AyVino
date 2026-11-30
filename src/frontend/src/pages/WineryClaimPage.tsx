import { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  Wine,
  AlertCircle,
  SearchX,
} from 'lucide-react';
import {
  useWinery,
  getClaimCandidates,
  claimWines,
  getWineVintages,
  WineryClaimCandidateCard,
  WineryClaimFiltersBar,
  WineryClaimActionBar,
  type ClaimReviewsFilter,
  type WineResponseDto,
  type WineVintageResponseDto,
  type GrapeResponseDto,
} from '../features/winery';
import { fetchAllGrapes } from '../features/wines/hooks/useWineCatalogs';

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * WineryClaimPage Component (/bodega/reclamar)
 * Permite a la bodega oficial adoptar y certificar etiquetas cargadas previamente por aficionados,
 * transfiriendo su titularidad técnica oficial sin alterar las notas de cata y calificaciones históricas.
 */
export default function WineryClaimPage() {
  const { winery } = useWinery();
  const isApproved = winery?.status === 'Approved';

  const [candidates, setCandidates] = useState<WineResponseDto[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(
    () => Boolean(winery?.id && winery?.status === 'Approved'),
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filtros en cliente
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [wineTypeFilter, setWineTypeFilter] = useState<string>('');
  const [reviewsFilter, setReviewsFilter] = useState<ClaimReviewsFilter>('all');

  // Detalle desplegable y caché en memoria
  const [expandedWineId, setExpandedWineId] = useState<number | null>(null);
  const [vintagesByWineId, setVintagesByWineId] = useState<
    Record<number, WineVintageResponseDto[]>
  >({});
  const [detailLoadingById, setDetailLoadingById] = useState<Record<number, boolean>>({});
  const [detailErrorById, setDetailErrorById] = useState<Record<number, string | null>>({});
  const [grapesCatalog, setGrapesCatalog] = useState<GrapeResponseDto[]>([]);
  const grapesLoadedRef = useRef<boolean>(false);
  const isMountedRef = useRef<boolean>(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Auto-dismiss con limpieza garantizada de timer (Regla 9)
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  useEffect(() => {
    let isMounted = true;
    if (!winery?.id || winery.status !== 'Approved') return;

    Promise.resolve().then(async () => {
      if (!isMounted) return;
      setIsLoading(true);
      try {
        const data = await getClaimCandidates(winery.id);
        if (!isMounted) return;
        setCandidates(data);
      } catch {
        if (isMounted) {
          setErrorMessage('No pudimos cargar las botellas comunitarias disponibles para reclamo.');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [winery?.id, winery?.status]);

  const grapeNameById = useMemo(() => {
    const map = new Map<number, string>();
    grapesCatalog.forEach((g) => {
      map.set(g.id, g.name);
    });
    return map;
  }, [grapesCatalog]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || wineTypeFilter !== '' || reviewsFilter !== 'all';

  const filteredCandidates = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchQuery);

    return candidates.filter((candidate) => {
      if (normalizedQuery) {
        const normalizedName = normalizeSearchText(candidate.name ?? '');
        if (!normalizedName.includes(normalizedQuery)) return false;
      }

      if (wineTypeFilter) {
        const candidateType =
          typeof candidate.wineType === 'string' ? candidate.wineType.toLowerCase() : '';
        if (candidateType !== wineTypeFilter.toLowerCase()) return false;
      }

      if (reviewsFilter === 'with' && candidate.reviewCount <= 0) return false;
      if (reviewsFilter === 'without' && candidate.reviewCount > 0) return false;

      return true;
    });
  }, [candidates, searchQuery, wineTypeFilter, reviewsFilter]);

  const visibleIds = useMemo(
    () => filteredCandidates.map((c) => c.id),
    [filteredCandidates],
  );

  const visibleIdsSet = useMemo(() => new Set(visibleIds), [visibleIds]);

  const allVisibleSelected = useMemo(
    () => visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id)),
    [visibleIds, selectedIds],
  );

  const hiddenSelectedCount = useMemo(
    () => selectedIds.filter((id) => !visibleIdsSet.has(id)).length,
    [selectedIds, visibleIdsSet],
  );

  const loadWineDetail = async (wineId: number) => {
    if (detailLoadingById[wineId]) return;

    setDetailLoadingById((prev) => ({ ...prev, [wineId]: true }));
    setDetailErrorById((prev) => ({ ...prev, [wineId]: null }));

    try {
      const shouldFetchGrapes = !grapesLoadedRef.current;
      const [vintages, grapes] = await Promise.all([
        getWineVintages(wineId),
        shouldFetchGrapes ? fetchAllGrapes().catch(() => null) : Promise.resolve(null),
      ]);

      if (!isMountedRef.current) return;

      setVintagesByWineId((prev) => ({ ...prev, [wineId]: vintages }));

      if (grapes !== null) {
        grapesLoadedRef.current = true;
        setGrapesCatalog(grapes);
      }
    } catch {
      if (!isMountedRef.current) return;
      setDetailErrorById((prev) => ({
        ...prev,
        [wineId]: 'No pudimos cargar las cosechas de este vino.',
      }));
    } finally {
      if (isMountedRef.current) {
        setDetailLoadingById((prev) => ({ ...prev, [wineId]: false }));
      }
    }
  };

  const handleToggleExpand = (wineId: number) => {
    if (expandedWineId === wineId) {
      setExpandedWineId(null);
      return;
    }

    setExpandedWineId(wineId);
    if (vintagesByWineId[wineId] === undefined && !detailLoadingById[wineId]) {
      void loadWineDetail(wineId);
    }
  };

  const handleRetryDetail = (wineId: number) => {
    void loadWineDetail(wineId);
  };

  const handleToggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleSelectAllVisible = () => {
    if (visibleIds.length === 0) return;

    setSelectedIds((prev) => {
      const allSelected = visibleIds.every((id) => prev.includes(id));
      if (allSelected) {
        return prev.filter((id) => !visibleIdsSet.has(id));
      }
      const nextSet = new Set(prev);
      visibleIds.forEach((id) => nextSet.add(id));
      return Array.from(nextSet);
    });
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setWineTypeFilter('');
    setReviewsFilter('all');
  };

  const handleClaim = async () => {
    if (!winery?.id || selectedIds.length === 0) return;

    const toClaim = [...selectedIds];
    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await claimWines(winery.id, { wineIds: toClaim });
      const claimedCount = toClaim.length;
      setSuccessMessage(
        `¡Excelente! Se ${
          claimedCount === 1 ? 'certificó 1 vino' : `certificaron ${claimedCount} vinos`
        } para tu bodega. Ya figuran en tu catálogo oficial.`,
      );

      // Remover los reclamados de la lista de candidatos y de la selección de forma inmutable
      setCandidates((prev) => prev.filter((c) => !toClaim.includes(c.id)));
      setSelectedIds((prev) => prev.filter((id) => !toClaim.includes(id)));
      setExpandedWineId((prev) => (prev !== null && toClaim.includes(prev) ? null : prev));
    } catch (err: unknown) {
      let detail: string | undefined;
      if (isAxiosError<{ detail?: string; title?: string }>(err)) {
        detail = err.response?.data?.detail ?? err.response?.data?.title;
      }
      setErrorMessage(
        detail ?? 'Ocurrió un error al procesar el reclamo de los vinos seleccionados.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Encabezado Editorial */}
      <div className="pb-2 border-b border-white/5">
        <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-neutral-400 font-medium">
          Adopción y Certificación
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold mt-1 text-neutral-100 tracking-tight">
          Reclamo de Vinos Comunitarios
        </h1>
        <p className="text-xs text-neutral-400 mt-1 font-sans leading-relaxed max-w-2xl">
          Asumí la titularidad oficial de botellas subidas previamente por aficionados que
          coinciden con el nombre de tu bodega, preservando intacto el historial de reseñas y catas.
        </p>
      </div>

      {/* Alertas */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-950/30 border border-emerald-800/40 text-emerald-200 text-xs font-sans shadow-lg animate-in fade-in"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-3 p-4 rounded-2xl bg-rose-950/30 border border-rose-800/40 text-rose-200 text-xs font-sans shadow-lg animate-in fade-in"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Estado si la bodega aún NO está aprobada */}
      {!isApproved ? (
        <div className="rounded-2xl bg-[#141416] border border-white/5 p-10 sm:p-12 text-center space-y-4 max-w-xl mx-auto shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-amber-950/30 border border-amber-900/40 text-amber-300 mx-auto flex items-center justify-center shadow-sm">
            <Clock className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <h2 className="font-serif text-2xl font-semibold text-neutral-100">
              Función disponible al certificar tu cuenta
            </h2>
            <p className="text-xs text-neutral-400 font-sans leading-relaxed">
              Para reclamar y oficializar botellas comunitarias, tu bodega debe encontrarse en estado{' '}
              <strong className="text-amber-200 font-medium">Oficial</strong>. El equipo de sommeliers
              de AyVino está verificando tu solicitud.
            </p>
          </div>

          <div className="pt-2">
            <Link
              to="/bodega/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-neutral-200 border border-white/10 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors"
            >
              <span>Volver al Dashboard</span>
            </Link>
          </div>
        </div>
      ) : isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-[#121015] border border-white/10 p-6 animate-pulse"
            />
          ))}
        </div>
      ) : candidates.length === 0 ? (
        /* Empty State */
        <div className="rounded-2xl bg-[#121015] border border-white/10 p-12 text-center shadow-xl space-y-4 max-w-xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-stone-900 border border-white/10 text-neutral-400 mx-auto flex items-center justify-center shadow-sm">
            <ShieldCheck className="w-7 h-7 text-emerald-400" />
          </div>

          <div className="space-y-1.5">
            <h2 className="font-serif text-xl font-semibold text-neutral-100">
              No hay botellas pendientes de reclamo
            </h2>
            <p className="text-xs text-neutral-400 font-sans leading-relaxed">
              No encontramos etiquetas comunitarias huérfanas que coincidan con el nombre de{' '}
              <strong className="text-neutral-200">{winery?.name}</strong>. Podés dar de alta nuevas
              etiquetas oficiales desde tu catálogo.
            </p>
          </div>

          <div className="pt-2">
            <Link
              to="/bodega/vinos"
              className="inline-flex items-center gap-2 rounded-xl bg-[#6e1a24] hover:bg-[#85222e] text-zinc-100 border border-rose-800/40 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer shadow-md"
            >
              <Wine className="w-4 h-4" />
              <span>Ir a Mis Vinos</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Barra sticky de selección múltiple y reclamo */}
          <WineryClaimActionBar
            selectedCount={selectedIds.length}
            hiddenSelectedCount={hiddenSelectedCount}
            visibleCount={filteredCandidates.length}
            allVisibleSelected={allVisibleSelected}
            isSubmitting={isSubmitting}
            onToggleSelectAllVisible={handleToggleSelectAllVisible}
            onClaim={handleClaim}
          />

          {/* Filtros en cliente */}
          <WineryClaimFiltersBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            wineTypeFilter={wineTypeFilter}
            onWineTypeChange={setWineTypeFilter}
            reviewsFilter={reviewsFilter}
            onReviewsFilterChange={setReviewsFilter}
            visibleCount={filteredCandidates.length}
            totalCount={candidates.length}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
          />

          {/* Listado de Candidatos o estado vacío de filtros */}
          {filteredCandidates.length === 0 ? (
            <div className="rounded-2xl bg-[#121015] border border-white/10 p-10 text-center space-y-3 shadow-lg">
              <div className="w-12 h-12 rounded-2xl bg-stone-900 border border-white/10 text-neutral-400 mx-auto flex items-center justify-center">
                <SearchX className="w-6 h-6 text-neutral-400" />
              </div>
              <h2 className="font-serif text-lg font-semibold text-neutral-100">
                Ningún vino coincide con los filtros
              </h2>
              <p className="text-xs text-neutral-400 font-sans">
                Probá ajustando la búsqueda o limpiando los filtros activos.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredCandidates.map((candidate) => (
                <WineryClaimCandidateCard
                  key={candidate.id}
                  candidate={candidate}
                  isSelected={selectedIds.includes(candidate.id)}
                  isExpanded={expandedWineId === candidate.id}
                  vintages={vintagesByWineId[candidate.id]}
                  isLoadingDetail={Boolean(detailLoadingById[candidate.id])}
                  detailError={detailErrorById[candidate.id] ?? null}
                  grapeNameById={grapeNameById}
                  onToggleSelect={handleToggleSelect}
                  onToggleExpand={handleToggleExpand}
                  onRetryDetail={handleRetryDetail}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
