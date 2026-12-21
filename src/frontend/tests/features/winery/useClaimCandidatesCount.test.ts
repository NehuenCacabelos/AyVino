import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useClaimCandidatesCount } from '@/features/winery/hooks/useClaimCandidatesCount';
import * as wineryApi from '@/features/winery/api';

vi.mock('@/features/winery/api', async (importOriginal) => {
  const actual = await importOriginal<typeof wineryApi>();
  return {
    ...actual,
    getClaimCandidates: vi.fn(),
  };
});

describe('useClaimCandidatesCount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no consulta la API cuando enabled es false y devuelve count = 0', () => {
    const { result } = renderHook(() => useClaimCandidatesCount(42, false));

    expect(result.current.count).toBe(0);
    expect(result.current.isLoading).toBe(false);
    expect(wineryApi.getClaimCandidates).not.toHaveBeenCalled();
  });

  it('no consulta la API cuando wineryId es undefined', () => {
    const { result } = renderHook(() => useClaimCandidatesCount(undefined, true));

    expect(result.current.count).toBe(0);
    expect(result.current.isLoading).toBe(false);
    expect(wineryApi.getClaimCandidates).not.toHaveBeenCalled();
  });

  it('devuelve la cantidad de candidatos cuando enabled es true y la consulta responde', async () => {
    vi.mocked(wineryApi.getClaimCandidates).mockResolvedValueOnce([
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ] as never);

    const { result } = renderHook(() => useClaimCandidatesCount(42, true));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.count).toBe(3);
    });
    expect(wineryApi.getClaimCandidates).toHaveBeenCalledWith(42);
  });

  it('devuelve 0 en silencio si la API falla sin lanzar excepciones', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(wineryApi.getClaimCandidates).mockRejectedValueOnce(new Error('403 Forbidden'));

    const { result } = renderHook(() => useClaimCandidatesCount(42, true));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.count).toBe(0);
    });
    expect(consoleErrorSpy).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });
});
