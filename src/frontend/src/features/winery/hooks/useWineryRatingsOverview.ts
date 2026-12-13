import { useState, useEffect, useCallback, useMemo } from 'react';
import { getRatingsOverview } from '../api/ratingsApi';
import { getErrorMessage } from '../types/problemDetails';
import type { WineryRatingsOverviewDto } from '../types/ratings';

export interface UseWineryRatingsOverviewReturn {
  data: WineryRatingsOverviewDto | null;
  isLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

/**
 * Hook para consultar el análisis de puntajes y reseñas de la bodega autenticada.
 * Evita actualizar estado tras desmontar o abortar la petición.
 */
export function useWineryRatingsOverview(): UseWineryRatingsOverviewReturn {
  const [data, setData] = useState<WineryRatingsOverviewDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    getRatingsOverview(controller.signal)
      .then((overview) => {
        if (!isMounted) return;
        setData(overview);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!isMounted || controller.signal.aborted) return;
        setError(getErrorMessage(err, 'No pudimos cargar el análisis de puntajes.'));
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
      isLoading,
      error,
      reload,
    }),
    [data, isLoading, error, reload],
  );
}
