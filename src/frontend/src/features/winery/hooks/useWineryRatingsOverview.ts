import { useState, useEffect, useCallback, useMemo } from 'react';
import { getRatingsOverview } from '../api/ratingsApi';
import { getMyCatalog } from '../api/wineryCatalogApi';
import { getErrorMessage } from '../types/problemDetails';
import type { WineryCatalogResponseDto } from '../types/catalog';
import type { WineryRatingsOverviewDto } from '../types/ratings';

export interface UseWineryRatingsOverviewReturn {
  data: WineryRatingsOverviewDto | null;
  catalog: WineryCatalogResponseDto | null;
  isLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

/**
 * Hook para consultar en paralelo el análisis de puntajes y el catálogo propio de la bodega.
 * Si falla el catálogo complementario, preserva la vista principal de puntajes.
 */
export function useWineryRatingsOverview(): UseWineryRatingsOverviewReturn {
  const [data, setData] = useState<WineryRatingsOverviewDto | null>(null);
  const [catalog, setCatalog] = useState<WineryCatalogResponseDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    Promise.allSettled([
      getRatingsOverview(controller.signal),
      getMyCatalog(controller.signal),
    ])
      .then(([overviewResult, catalogResult]) => {
        if (!isMounted || controller.signal.aborted) return;

        if (overviewResult.status === 'fulfilled') {
          setData(overviewResult.value);
          setError(null);
          setCatalog(catalogResult.status === 'fulfilled' ? catalogResult.value : null);
          return;
        }

        setError(getErrorMessage(overviewResult.reason, 'No pudimos cargar el análisis de puntajes.'));
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [reloadKey]);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  }, []);

  return useMemo(
    () => ({
      data,
      catalog,
      isLoading,
      error,
      reload,
    }),
    [data, catalog, isLoading, error, reload],
  );
}
