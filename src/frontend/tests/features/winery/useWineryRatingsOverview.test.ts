import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useWineryRatingsOverview } from '@/features/winery/hooks/useWineryRatingsOverview';
import * as ratingsApi from '@/features/winery/api/ratingsApi';
import type { WineryRatingsOverviewDto } from '@/features/winery/types';

vi.mock('@/features/winery/api/ratingsApi', () => ({
  getRatingsOverview: vi.fn(),
}));

const mockOverview: WineryRatingsOverviewDto = {
  summary: {
    averageRating: 4.6,
    totalReviews: 12,
    reviewsLast30Days: 4,
    reviewedWines: 3,
  },
  distribution: [
    { stars: 5, count: 7 },
    { stars: 4, count: 4 },
    { stars: 3, count: 1 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ],
  reviewsByWeek: [{ weekStart: '2026-12-07', count: 2 }],
  topRated: [],
  mostReviewed: [],
  latestReviews: [],
  mostInCellars: [],
};

describe('useWineryRatingsOverview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('carga los datos iniciales correctamente', async () => {
    vi.mocked(ratingsApi.getRatingsOverview).mockResolvedValueOnce(mockOverview);

    const { result } = renderHook(() => useWineryRatingsOverview());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockOverview);
    expect(result.current.error).toBeNull();
  });

  it('maneja errores de la API y permite reintentar con reload', async () => {
    vi.mocked(ratingsApi.getRatingsOverview)
      .mockRejectedValueOnce(new Error('Error de red'))
      .mockResolvedValueOnce(mockOverview);

    const { result } = renderHook(() => useWineryRatingsOverview());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBe('Error de red');
    expect(result.current.data).toBeNull();

    await act(async () => {
      await result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.data).toEqual(mockOverview);
    expect(ratingsApi.getRatingsOverview).toHaveBeenCalledTimes(2);
  });

  it('aborta la petición y no actualiza estado al desmontar', async () => {
    let capturedSignal: AbortSignal | undefined;
    vi.mocked(ratingsApi.getRatingsOverview).mockImplementationOnce(
      (signal) =>
        new Promise(() => {
          capturedSignal = signal;
        }),
    );

    const { unmount } = renderHook(() => useWineryRatingsOverview());
    expect(capturedSignal?.aborted).toBe(false);

    unmount();
    expect(capturedSignal?.aborted).toBe(true);
  });
});
