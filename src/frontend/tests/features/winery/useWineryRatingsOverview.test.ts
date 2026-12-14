import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useWineryRatingsOverview } from '@/features/winery/hooks/useWineryRatingsOverview';
import * as ratingsApi from '@/features/winery/api/ratingsApi';
import * as wineryCatalogApi from '@/features/winery/api/wineryCatalogApi';
import type { WineryCatalogResponseDto, WineryRatingsOverviewDto } from '@/features/winery/types';

vi.mock('@/features/winery/api/ratingsApi', () => ({
  getRatingsOverview: vi.fn(),
}));

vi.mock('@/features/winery/api/wineryCatalogApi', () => ({
  getMyCatalog: vi.fn(),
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

const mockCatalog: WineryCatalogResponseDto = {
  wineryId: 1,
  wineryStatus: 'Approved',
  totals: {
    labels: 5,
    vintages: 6,
    vintagesApproved: 6,
    vintagesPending: 0,
    vintagesRejected: 0,
    labelsIncomplete: 0,
  },
  hasMore: false,
  wines: [],
};

describe('useWineryRatingsOverview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(wineryCatalogApi.getMyCatalog).mockResolvedValue(mockCatalog);
  });

  it('carga puntajes y catálogo en paralelo correctamente', async () => {
    vi.mocked(ratingsApi.getRatingsOverview).mockResolvedValueOnce(mockOverview);

    const { result } = renderHook(() => useWineryRatingsOverview());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.catalog).toBeNull();
    expect(result.current.error).toBeNull();

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockOverview);
    expect(result.current.catalog).toEqual(mockCatalog);
    expect(result.current.error).toBeNull();
  });

  it('preserva la vista de puntajes con catalog null si getMyCatalog falla', async () => {
    vi.mocked(ratingsApi.getRatingsOverview).mockResolvedValueOnce(mockOverview);
    vi.mocked(wineryCatalogApi.getMyCatalog).mockRejectedValueOnce(new Error('Falla catálogo'));

    const { result } = renderHook(() => useWineryRatingsOverview());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockOverview);
    expect(result.current.catalog).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('maneja errores de la API principal y permite reintentar con reload', async () => {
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

  it('aborta las peticiones y no actualiza estado al desmontar', async () => {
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
