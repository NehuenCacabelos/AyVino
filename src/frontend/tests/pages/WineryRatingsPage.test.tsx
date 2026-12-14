import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import WineryRatingsPage from '@/pages/WineryRatingsPage';
import * as wineryModule from '@/features/winery';
import { ayvinoTheme } from '@/theme/ayvinoTheme';
import type { WineryRatingsOverviewDto } from '@/features/winery/types';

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
  distribution: [
    { stars: 5, count: 12 },
    { stars: 4, count: 4 },
    { stars: 3, count: 2 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ],
  reviewsByWeek: [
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
  latestReviews: [
    {
      reviewId: 501,
      userName: 'catadora',
      rating: 5.0,
      comment: 'Gran equilibrio.',
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      wineId: 101,
      wineName: 'Gran Malbec Reserva',
      vintageYear: 2021,
    },
  ],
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
      isLoading: false,
      error: 'Error al consultar puntajes',
      reload,
    });

    renderPage();

    expect(screen.getByText('Error al consultar puntajes')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('renderiza la página completa con gráficos, rankings, reseñas y cavas cuando hay datos disponibles', () => {
    mockUseWineryRatingsOverview.mockReturnValue({
      data: sampleOverview,
      isLoading: false,
      error: null,
      reload: vi.fn(),
    });

    renderPage();

    expect(screen.getByText('4.7')).toBeInTheDocument();
    expect(screen.getByText('18 reseñas')).toBeInTheDocument();
    expect(screen.getByText('reseñas en los últimos 30 días')).toBeInTheDocument();
    expect(screen.getByText('hace 12 sem')).toBeInTheDocument();
    expect(screen.getByText('esta sem')).toBeInTheDocument();
    expect(screen.getByText('18 total')).toBeInTheDocument();
    expect(screen.getByText('5★: 12 · 4★: 4 · 3★: 2 · 2★: 0 · 1★: 0')).toHaveClass('sr-only');
    expect(screen.getByRole('tab', { name: 'Mejor puntuados' })).toBeInTheDocument();
    const wineLinks = screen.getAllByRole('link', { name: /Gran Malbec Reserva/i });
    expect(wineLinks.length).toBeGreaterThanOrEqual(2);
    expect(wineLinks[0]).toHaveAttribute('href', '/bodega/vinos/101');
    expect(screen.getByText('catadora')).toBeInTheDocument();
    expect(screen.getByText('Gran equilibrio.')).toBeInTheDocument();
    expect(screen.getByText('Gran Malbec Reserva: 9 usuarios · 22 botellas')).toBeInTheDocument();
  });
});
