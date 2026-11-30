import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Users, ChevronRight, AlertCircle, RotateCcw } from 'lucide-react';
import {
  useWinery,
  getWineryFollowers,
  getWineryPublicProfile,
  type WineryFollowerDto,
} from '../features/winery';

const PAGE_SIZE = 20;

function formatFollowedDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function getUsernameInitial(username: string): string {
  const trimmed = username.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
}

/**
 * WineryFollowersPage (/bodega/seguidores)
 * Listado paginado de miembros que siguen la bodega del dueño.
 */
export default function WineryFollowersPage() {
  const { winery } = useWinery();
  const wineryId = winery?.id;
  const isApproved = winery?.status === 'Approved';

  const [followers, setFollowers] = useState<WineryFollowerDto[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoadingInitial, setIsLoadingInitial] = useState<boolean>(() =>
    Boolean(wineryId && isApproved),
  );
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  const isMountedRef = useRef<boolean>(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!wineryId || !isApproved) {
      return;
    }

    let isActive = true;
    const controller = new AbortController();

    Promise.resolve().then(async () => {
      if (!isActive) return;
      setIsLoadingInitial(true);
      setError(null);
      setLoadMoreError(null);

      const [followersResult, profileResult] = await Promise.allSettled([
        getWineryFollowers(wineryId, { pageNumber: 1, pageSize: PAGE_SIZE }),
        getWineryPublicProfile(wineryId, controller.signal),
      ]);

      if (!isActive) return;

      if (profileResult.status === 'fulfilled') {
        setTotalCount(profileResult.value.followersCount ?? 0);
      } else {
        setTotalCount(null);
      }

      if (followersResult.status === 'fulfilled') {
        const items = followersResult.value;
        setFollowers(items);
        setPageNumber(1);
        setHasMore(items.length >= PAGE_SIZE);
        setError(null);
      } else {
        setFollowers([]);
        setHasMore(false);
        setError('No pudimos cargar la lista de seguidores.');
      }

      setIsLoadingInitial(false);
    });

    return () => {
      isActive = false;
      controller.abort();
    };
  }, [wineryId, isApproved, reloadKey]);

  const handleRetry = () => {
    setReloadKey((prev) => prev + 1);
  };

  const handleLoadMore = async () => {
    if (!wineryId || !isApproved || isLoadingMore || !hasMore) return;

    const nextPage = pageNumber + 1;
    setIsLoadingMore(true);
    setLoadMoreError(null);

    try {
      const nextItems = await getWineryFollowers(wineryId, {
        pageNumber: nextPage,
        pageSize: PAGE_SIZE,
      });

      if (!isMountedRef.current) return;

      setFollowers((prev) => {
        const existingIds = new Set(prev.map((item) => item.userId));
        const uniqueNext = nextItems.filter((item) => !existingIds.has(item.userId));
        return [...prev, ...uniqueNext];
      });
      setPageNumber(nextPage);
      setHasMore(nextItems.length >= PAGE_SIZE);
    } catch {
      if (!isMountedRef.current) return;
      setLoadMoreError('No pudimos cargar más seguidores. Intentá nuevamente.');
    } finally {
      if (isMountedRef.current) {
        setIsLoadingMore(false);
      }
    }
  };

  return (
    <div className="max-w-3xl w-full mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Encabezado */}
      <div className="space-y-4 pb-4 border-b border-white/5">
        <Link
          to="/bodega/dashboard"
          className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-neutral-400 hover:text-neutral-100 transition-colors rounded-lg py-1 px-1 -ml-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <span aria-hidden="true">←</span>
          <span>Volver al panel</span>
        </Link>

        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-200/70 font-semibold block mb-1">
              Comunidad de Bodega
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-neutral-100 tracking-tight">
              Mis seguidores
            </h1>
          </div>

          {isApproved && totalCount !== null && (
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-neutral-400">
              {totalCount} {totalCount === 1 ? 'seguidor' : 'seguidores'}
            </span>
          )}
        </div>
      </div>

      {/* Contenido según estado */}
      {!isApproved ? (
        <div className="rounded-2xl bg-[#121015] border border-white/10 p-8 sm:p-10 text-center shadow-lg">
          <div className="w-12 h-12 rounded-2xl bg-stone-900 border border-white/10 text-neutral-400 flex items-center justify-center mx-auto mb-4">
            <Users className="w-5 h-5" />
          </div>
          <p className="font-serif text-xl text-neutral-100">
            Los seguidores estarán disponibles cuando tu bodega sea aprobada.
          </p>
          <p className="text-xs text-neutral-400 mt-2 max-w-md mx-auto">
            Una vez habilitada tu vidriera oficial, los miembros de AyVino podrán seguir tu bodega.
          </p>
        </div>
      ) : isLoadingInitial ? (
        <div className="space-y-3" aria-label="Cargando seguidores...">
          {[1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="rounded-2xl bg-[#121015] border border-white/10 px-5 py-4 flex items-center gap-4 animate-pulse"
            >
              <div className="w-10 h-10 rounded-full bg-white/10 shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-36 bg-white/10 rounded" />
                <div className="h-3 w-48 bg-white/5 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-[#121015] border border-white/10 p-8 text-center shadow-lg space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-950/40 border border-rose-800/40 text-rose-300 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <p className="text-sm text-neutral-200">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-[#6e1a24] hover:bg-[#85222e] text-zinc-100 border border-rose-800/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reintentar</span>
          </button>
        </div>
      ) : followers.length === 0 ? (
        <div className="rounded-2xl bg-[#121015] border border-white/10 p-8 sm:p-10 text-center shadow-lg">
          <div className="w-12 h-12 rounded-2xl bg-stone-900 border border-white/10 text-neutral-400 flex items-center justify-center mx-auto mb-4">
            <Users className="w-5 h-5" />
          </div>
          <p className="font-serif text-xl text-neutral-100">
            Todavía nadie sigue tu bodega.
          </p>
          <p className="text-xs text-neutral-400 mt-2 max-w-md mx-auto">
            Cuando los miembros de la comunidad sigan tu perfil oficial, aparecerán listados acá.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {followers.map((follower) => (
              <Link
                key={follower.userId}
                to={`/perfil/${encodeURIComponent(follower.username)}`}
                className="rounded-2xl bg-[#121015] border border-white/10 px-5 py-4 flex items-center justify-between gap-4 hover:border-white/20 hover:bg-[#16131a] transition-colors shadow-sm group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    aria-hidden="true"
                    className="w-10 h-10 rounded-full bg-stone-900 border border-white/10 text-rose-200 font-serif text-base font-semibold flex items-center justify-center shrink-0 group-hover:border-rose-900/40 transition-colors"
                  >
                    {getUsernameInitial(follower.username)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-neutral-100 truncate">
                      {follower.username}
                    </p>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      Te sigue desde {formatFollowedDate(follower.followedAt)}
                    </p>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-neutral-500 group-hover:text-neutral-300 transition-colors shrink-0" />
              </Link>
            ))}
          </div>

          {loadMoreError && (
            <p className="text-xs text-rose-300 text-center">{loadMoreError}</p>
          )}

          {hasMore && (
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => void handleLoadMore()}
                disabled={isLoadingMore}
                className="rounded-xl bg-[#121015] hover:bg-white/[0.04] border border-white/10 hover:border-white/20 text-neutral-200 px-6 py-2.5 text-xs font-mono uppercase tracking-[0.18em] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                {isLoadingMore ? 'Cargando…' : 'Cargar más'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
