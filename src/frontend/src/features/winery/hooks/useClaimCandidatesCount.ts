import { useState, useEffect } from 'react';
import { getClaimCandidates, getClaimVintageCandidates } from '../api';

export interface UseClaimCandidatesCountResult {
  count: number;
  isLoading: boolean;
}

/**
 * Consulta en segundo plano cuántos vinos y añadas comunitarias coinciden para reclamar/moderar.
 * Evita llamar a /wines/claim-candidates/{id} cuando la bodega no está aprobada (evita 403).
 */
export function useClaimCandidatesCount(
  wineryId: number | undefined,
  enabled: boolean
): UseClaimCandidatesCountResult {
  const shouldFetch = Boolean(enabled && wineryId);
  const [state, setState] = useState<{
    fetchedKey: string | null;
    count: number;
  }>({
    fetchedKey: null,
    count: 0,
  });

  const requestKey = shouldFetch ? `${wineryId}` : null;

  useEffect(() => {
    if (!shouldFetch || !wineryId) return;
    let isMounted = true;
    const currentKey = `${wineryId}`;

    Promise.allSettled([
      getClaimCandidates(wineryId),
      getClaimVintageCandidates(wineryId),
    ])
      .then(([labelsRes, vintagesRes]) => {
        if (!isMounted) return;
        const labelsCount =
          labelsRes.status === 'fulfilled' && Array.isArray(labelsRes.value)
            ? labelsRes.value.length
            : 0;
        const vintagesCount =
          vintagesRes.status === 'fulfilled' && Array.isArray(vintagesRes.value)
            ? vintagesRes.value.length
            : 0;

        setState({
          fetchedKey: currentKey,
          count: labelsCount + vintagesCount,
        });
      })
      .catch(() => {
        if (isMounted) {
          setState({
            fetchedKey: currentKey,
            count: 0,
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [shouldFetch, wineryId]);

  if (!requestKey) {
    return { count: 0, isLoading: false };
  }

  const isLoading = state.fetchedKey !== requestKey;
  const count = isLoading ? 0 : state.count;
  return { count, isLoading };
}
