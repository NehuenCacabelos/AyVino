import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import WineryRatingsPage from '@/pages/WineryRatingsPage';
import * as wineryModule from '@/features/winery';
import { ayvinoTheme } from '@/theme/ayvinoTheme';
import type { WineryCatalogResponseDto, WineryRatingsOverviewDto } from '@/features/winery/types';

const mockUseWineryRatingsOverview = vi.fn();

vi.mock('@/features/winery', async (importOriginal) => {
  const actual = await importOriginal<typeof wineryModule>();
  return {
    ...actual,
    useWineryRatingsOverview: () => mockUseWineryRatingsOverview(),
  };
});

const sampleOverview: WineryRatingsOverviewDto = {
  summary: {
    averageRating: 4.7,
    totalReviews: 18,
    reviewsLast30Days: 6,
    reviewedWines: 4,
  },
  distribution: [],
  reviewsByWeek: [
    { weekStart: '2026-10-19', count: 1 },
    { weekStart: '2026-10-26', count: 0 },
    { weekStart: '2026-11-02', count: 1 },
    { weekStart: '2026-11-09', count: 1 },
    { weekStart: '2026-11-16', count: 2 },
    { weekStart: '2026-11-23', count: 1 },
    { weekStart: '2026-11-30', count: 2 },
    { weekStart: '2026-12-07', count: 4 },
  ],
  topRated: [
    {
      wineId: 101,
      name: 'Gran Malbec Reserva',
      wineType: 'Red',
      year: 2021,
      imageId: null,
      averageRating: 4.8,
      reviewCount: 12,
    },
  ],
  mostReviewed: [
    {
      wineId: 101,
      name: 'Gran Malbec Reserva',
      wineType: 'Red',
      year: 2021,
      imageId: null,
      averageRating: 4.8,
      reviewCount: 12,
    },
  ],
  latestReviews: [1, 2, 3, 4].map((idx) => ({
    reviewId: 500 + idx,
    userName: `catadora_${idx}`,
    rating: 5.0,
    comment: `Gran equilibrio ${idx}.`,
    createdAt: new Date(Date.now() - idx * 24 * 60 * 60 * 1000).toISOString(),
    wineId: 101,
    wineName: 'Gran Malbec Reserva',
    vintageYear: 2021,
  })),
  mostInCellars: [
    {
      wineId: 101,
      name: 'Gran Malbec Reserva',
      wineType: 'Red',
      year: 2021,
      imageId: null,
      usersCount: 9,
      bottlesCount: 22,
    },
  ],
};

const sampleCatalog: WineryCatalogResponseDto = {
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
  wines: [
    {
      id: 101,
      name: 'Gran Malbec Reserva',
      description: null,
      wineType: 'Red',
      sourceType: 'Winery',
      averageRating: 4.8,
      reviewCount: 12,
      vintages: [],
      missingData: [],
      isComplete: true,
    },
  ],
};

describe('WineryRatingsPage (/bodega/puntajes)', () => {
  beforeAll(() => {
    if (typeof globalThis.ResizeObserver === 'undefined') {
      globalThis.ResizeObserver = class ResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderPage = () =>
    render(
      <ThemeProvider theme={ayvinoTheme}>
        <MemoryRouter>
          <WineryRatingsPage />
        </MemoryRouter>
      </ThemeProvider>,
    );

  it('muestra el encabezado editorial y skeletons mientras carga', () => {
    mockUseWineryRatingsOverview.mockReturnValue({
      data: null,
      catalog: null,
      isLoading: true,
      error: null,
      reload: vi.fn(),
    });

    renderPage();

    expect(screen.getByRole('heading', { name: 'Puntajes y reseñas' })).toBeInTheDocument();
    const backLink = screen.getByRole('link', { name: /Volver al panel/i });
    expect(backLink).toHaveAttribute('href', '/bodega/dashboard');
    expect(screen.getByLabelText('Cargando análisis de puntajes')).toBeInTheDocument();
  });

  it('muestra el estado de error y permite reintentar llamando a reload', () => {
    const reload = vi.fn().mockResolvedValue(undefined);
    mockUseWineryRatingsOverview.mockReturnValue({
      data: null,
      catalog: null,
      isLoading: false,
      error: 'Error al consultar puntajes',
      reload,
    });

    renderPage();

    expect(screen.getByText('Error al consultar puntajes')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('renderiza únicamente las 2 filas definidas: puntaje, actividad, ranking con En cavas y últimas reseñas con scroll', () => {
    mockUseWineryRatingsOverview.mockReturnValue({
      data: sampleOverview,
      catalog: sampleCatalog,
      isLoading: false,
      error: null,
      reload: vi.fn(),
    });

    renderPage();

    expect(screen.getByText('4.7')).toBeInTheDocument();
    expect(screen.getByText('18 reseñas')).toBeInTheDocument();
    expect(screen.getByText('reseñas en los últimos 30 días')).toBeInTheDocument();
    expect(screen.getByText('de 5')).toBeInTheDocument();
    expect(screen.getByText('etiquetas con reseñas')).toBeInTheDocument();

    // Solapas de ranking incluyendo En cavas
    expect(screen.getByRole('tab', { name: 'Mejor puntuados' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'En cavas' }));
    expect(screen.getByText('9 cavas')).toBeInTheDocument();
    expect(screen.getByText('22 botellas')).toBeInTheDocument();

    // Últimas reseñas con contenedor scrolleable
    expect(screen.getByTestId('latest-reviews-scroll-area')).toBeInTheDocument();
    expect(screen.getByText('catadora_1')).toBeInTheDocument();
    expect(screen.getByText('catadora_4')).toBeInTheDocument();
    expect(screen.getByText('Mostrando las 4 reseñas más recientes de 18')).toBeInTheDocument();

    // Fila 3 eliminada
    expect(screen.queryByText('Desempeño por tipo de vino')).not.toBeInTheDocument();
    expect(screen.queryByText(/Cavas vs\./i)).not.toBeInTheDocument();
  });
});
