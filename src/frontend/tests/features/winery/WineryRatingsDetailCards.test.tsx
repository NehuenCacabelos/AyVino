import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import {
  RatedWinesRankingCard,
  LatestReviewsCard,
} from '@/features/winery/components/ratings';
import { ayvinoTheme } from '@/theme/ayvinoTheme';
import type { WineryLatestReviewDto, WineryRatingsOverviewDto } from '@/features/winery/types';

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

function buildReview(id: number): WineryLatestReviewDto {
  return {
    reviewId: id,
    userName: `catador_${id}`,
    rating: 4.5,
    comment: `Nota de cata ${id}`,
    createdAt: new Date(Date.now() - id * 3600 * 1000).toISOString(),
    wineId: 100 + id,
    wineName: `Vino ${id}`,
    vintageYear: 2022,
  };
}

const sampleOverview: WineryRatingsOverviewDto = {
  summary: {
    averageRating: 4.6,
    totalReviews: 12,
    reviewsLast30Days: 6,
    reviewedWines: 2,
  },
  distribution: [],
  reviewsByWeek: [],
  topRated: [
    {
      wineId: 101,
      name: 'Gran Malbec Reserva',
      wineType: 'Red',
      year: 2021,
      imageId: null,
      averageRating: 4.8,
      reviewCount: 8,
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
      reviewCount: 8,
    },
    {
      wineId: 102,
      name: 'Torrontés Clásico',
      wineType: 'White',
      year: 2023,
      imageId: null,
      averageRating: null,
      reviewCount: 4,
    },
  ],
  latestReviews: [],
  mostInCellars: [
    {
      wineId: 101,
      name: 'Gran Malbec Reserva',
      wineType: 'Red',
      year: 2021,
      imageId: null,
      usersCount: 12,
      bottlesCount: 28,
    },
    {
      wineId: 102,
      name: 'Torrontés Clásico',
      wineType: 'White',
      year: 2023,
      imageId: null,
      usersCount: 5,
      bottlesCount: 9,
    },
  ],
};

describe('Fila 2 - Ranking unificado y Últimas reseñas con scroll', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('RatedWinesRankingCard (con pestaña En cavas)', () => {
    it('muestra "Mejor puntuados", "Más reseñados" y la solapa "En cavas" con cavas y botellas', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <MemoryRouter>
            <RatedWinesRankingCard
              topRated={sampleOverview.topRated}
              mostReviewed={sampleOverview.mostReviewed}
              mostInCellars={sampleOverview.mostInCellars}
            />
          </MemoryRouter>
        </ThemeProvider>,
      );

      expect(screen.getByRole('tab', { name: 'Mejor puntuados' })).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByText('Gran Malbec Reserva')).toBeInTheDocument();
      expect(screen.getByText('4.8')).toBeInTheDocument();
      expect(screen.getByText('8 reseñas')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('tab', { name: 'En cavas' }));
      expect(screen.getByRole('tab', { name: 'En cavas' })).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByText('12 cavas')).toBeInTheDocument();
      expect(screen.getByText('28 botellas')).toBeInTheDocument();
      expect(screen.getByText('5 cavas')).toBeInTheDocument();
      expect(screen.getByText('9 botellas')).toBeInTheDocument();
    });

    it('deriva la pestaña inicial a "Más reseñados" cuando topRated está vacío sin mostrar la leyenda de Mejor puntuados', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <MemoryRouter>
            <RatedWinesRankingCard
              topRated={[]}
              mostReviewed={sampleOverview.mostReviewed}
              mostInCellars={sampleOverview.mostInCellars}
            />
          </MemoryRouter>
        </ThemeProvider>,
      );

      expect(screen.getByRole('tab', { name: 'Más reseñados' })).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByText('Etiquetas ordenadas por cantidad de reseñas recibidas')).toBeInTheDocument();
      expect(
        screen.queryByText('Ningún vino llegó a 5 reseñas, así que no hay promedio todavía.'),
      ).not.toBeInTheDocument();
      expect(screen.getByText('promedio —')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('tab', { name: 'Mejor puntuados' }));
      expect(
        screen.getByText('Ningún vino llegó a 5 reseñas, así que no hay promedio todavía.'),
      ).toBeInTheDocument();
    });
  });

  describe('LatestReviewsCard', () => {
    it('muestra todas las reseñas recientes dentro del contenedor scrolleable y aclara si hay más totales', () => {
      const fiveReviews = [1, 2, 3, 4, 5].map(buildReview);

      render(
        <ThemeProvider theme={ayvinoTheme}>
          <MemoryRouter>
            <LatestReviewsCard latestReviews={fiveReviews} totalReviews={15} />
          </MemoryRouter>
        </ThemeProvider>,
      );

      expect(screen.getByTestId('latest-reviews-scroll-area')).toBeInTheDocument();
      expect(screen.getByText('catador_1')).toBeInTheDocument();
      expect(screen.getByText('catador_5')).toBeInTheDocument();
      expect(screen.getByText('Mostrando las 5 reseñas más recientes de 15')).toBeInTheDocument();
    });

    it('muestra estado vacío cuando no hay reseñas', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <MemoryRouter>
            <LatestReviewsCard latestReviews={[]} />
          </MemoryRouter>
        </ThemeProvider>,
      );

      expect(screen.getByText('Todavía no recibiste reseñas.')).toBeInTheDocument();
    });
  });
});
