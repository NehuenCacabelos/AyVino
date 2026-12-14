import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import {
  RatedWinesRankingCard,
  LatestReviewsCard,
  WineTypePerformanceCard,
  CellarVsRatingCard,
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

describe('Fila 2 y 3 - Rankings unificados, Últimas reseñas con scroll y Analítica', () => {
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

    it('deriva la pestaña inicial a "Más reseñados" cuando topRated está vacío', () => {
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
      expect(screen.getByText('Ningún vino llegó a 5 reseñas, así que no hay promedio todavía.')).toBeInTheDocument();
      expect(screen.getByText('promedio —')).toBeInTheDocument();
    });
  });

  describe('LatestReviewsCard (tope inicial 3 + Ver más con scroll)', () => {
    it('muestra hasta 3 reseñas inicialmente y expande a scroll con "Ver más · N reseñas"', () => {
      const fiveReviews = [1, 2, 3, 4, 5].map(buildReview);

      render(
        <ThemeProvider theme={ayvinoTheme}>
          <MemoryRouter>
            <LatestReviewsCard latestReviews={fiveReviews} totalReviews={15} />
          </MemoryRouter>
        </ThemeProvider>,
      );

      expect(screen.getByText('catador_1')).toBeInTheDocument();
      expect(screen.getByText('catador_3')).toBeInTheDocument();
      expect(screen.queryByText('catador_4')).not.toBeInTheDocument();

      const expandBtn = screen.getByRole('button', { name: 'Ver más · 15 reseñas' });
      fireEvent.click(expandBtn);

      expect(screen.getByText('catador_4')).toBeInTheDocument();
      expect(screen.getByText('catador_5')).toBeInTheDocument();
      expect(screen.getByText('Mostrando las 5 reseñas más recientes')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Ver menos' })).toBeInTheDocument();
    });

    it('no muestra botón "Ver más" cuando hay 3 o menos reseñas', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <MemoryRouter>
            <LatestReviewsCard latestReviews={[buildReview(1), buildReview(2)]} totalReviews={2} />
          </MemoryRouter>
        </ThemeProvider>,
      );

      expect(screen.getByText('catador_1')).toBeInTheDocument();
      expect(screen.getByText('catador_2')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Ver más/i })).not.toBeInTheDocument();
    });
  });

  describe('WineTypePerformanceCard', () => {
    it('muestra el comparativo por tipo de vino y los promedios por estilo', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <WineTypePerformanceCard overview={sampleOverview} />
        </ThemeProvider>,
      );

      expect(screen.getByText('Desempeño por tipo de vino')).toBeInTheDocument();
      expect(screen.getByText('4.8 ★')).toBeInTheDocument();
      expect(screen.getByText('sin prom.')).toBeInTheDocument();
    });

    it('muestra estado vacío cuando no hay actividad por tipo', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <WineTypePerformanceCard
            overview={{
              ...sampleOverview,
              topRated: [],
              mostReviewed: [],
              mostInCellars: [],
            }}
          />
        </ThemeProvider>,
      );

      expect(screen.getByText('Todavía no hay actividad suficiente por tipo de vino.')).toBeInTheDocument();
    });
  });

  describe('CellarVsRatingCard', () => {
    it('muestra "Cavas vs. calificación" cuando hay vinos con promedio', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <CellarVsRatingCard overview={sampleOverview} />
        </ThemeProvider>,
      );

      expect(screen.getByText('Cavas vs. calificación')).toBeInTheDocument();
      expect(screen.getByText('Eje Y: promedio (★)')).toBeInTheDocument();
    });

    it('cambia a "Cavas vs. reseñas" si ninguna etiqueta alcanzó 5 reseñas', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <CellarVsRatingCard
            overview={{
              ...sampleOverview,
              topRated: [],
              mostReviewed: [sampleOverview.mostReviewed[1]],
              mostInCellars: [sampleOverview.mostInCellars[1]],
            }}
          />
        </ThemeProvider>,
      );

      expect(screen.getByText('Cavas vs. reseñas')).toBeInTheDocument();
      expect(screen.getByText('Eje Y: cantidad de reseñas')).toBeInTheDocument();
    });
  });
});
