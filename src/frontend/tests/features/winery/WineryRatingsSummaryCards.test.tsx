import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import {
  RatingsGaugeCard,
  ReviewsTrendCard,
  RatingsDistributionCard,
} from '@/features/winery/components/ratings';
import { ayvinoTheme } from '@/theme/ayvinoTheme';

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

function mockMatchMedia(matchesReducedMotion: boolean) {
  const matchMediaMock = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('prefers-reduced-motion') ? matchesReducedMotion : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: matchMediaMock,
  });

  return matchMediaMock;
}

describe('Bloque 4 - Fila de resumen con gráficos (RatingsGaugeCard, ReviewsTrendCard, RatingsDistributionCard)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMatchMedia(false);
  });

  describe('RatingsGaugeCard', () => {
    it('muestra el promedio, "/ 5.0", estrellas Rating de solo lectura y total de reseñas cuando hay valor', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <RatingsGaugeCard
            summary={{
              averageRating: 4.7,
              totalReviews: 23,
              reviewsLast30Days: 6,
              reviewedWines: 4,
            }}
          />
        </ThemeProvider>,
      );

      expect(screen.getByText('Puntaje Global')).toBeInTheDocument();
      expect(screen.getByText('4.7')).toBeInTheDocument();
      expect(screen.getByText('/ 5.0')).toBeInTheDocument();
      expect(screen.getByText('23 reseñas de la comunidad')).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Calificación 4.7 de 5' })).toBeInTheDocument();
    });

    it('muestra "Aún sin valoración" y "N reseñas registradas" cuando averageRating es null con menos de 5 reseñas', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <RatingsGaugeCard
            summary={{
              averageRating: null,
              totalReviews: 3,
              reviewsLast30Days: 3,
              reviewedWines: 1,
            }}
          />
        </ThemeProvider>,
      );

      expect(screen.getByText('Aún sin valoración')).toBeInTheDocument();
      expect(screen.getByText('3 reseñas registradas')).toBeInTheDocument();
      expect(screen.queryByText('/ 5.0')).not.toBeInTheDocument();
    });

    it('muestra "Aguardando primeras catas" cuando no hay reseñas', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <RatingsGaugeCard
            summary={{
              averageRating: null,
              totalReviews: 0,
              reviewsLast30Days: 0,
              reviewedWines: 0,
            }}
          />
        </ThemeProvider>,
      );

      expect(screen.getByText('Aún sin valoración')).toBeInTheDocument();
      expect(screen.getByText('Aguardando primeras catas')).toBeInTheDocument();
    });
  });

  describe('ReviewsTrendCard', () => {
    it('muestra la cantidad de los últimos 30 días, leyenda y sparkline cuando hay semanas activas', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <ReviewsTrendCard
            reviewsLast30Days={11}
            reviewsByWeek={[
              { weekStart: '2026-11-30', count: 4 },
              { weekStart: '2026-12-07', count: 7 },
            ]}
          />
        </ThemeProvider>,
      );

      expect(screen.getByText('Tendencia reciente')).toBeInTheDocument();
      expect(screen.getByText('11')).toBeInTheDocument();
      expect(screen.getByText('reseñas en los últimos 30 días')).toBeInTheDocument();
      expect(screen.getByText('Últimas 12 semanas')).toBeInTheDocument();
      expect(
        screen.queryByText('Sin reseñas registradas en las últimas 12 semanas'),
      ).not.toBeInTheDocument();
    });

    it('muestra estado vacío cuando todas las semanas tienen cero reseñas', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <ReviewsTrendCard
            reviewsLast30Days={0}
            reviewsByWeek={[
              { weekStart: '2026-11-30', count: 0 },
              { weekStart: '2026-12-07', count: 0 },
            ]}
          />
        </ThemeProvider>,
      );

      expect(screen.getByText('0')).toBeInTheDocument();
      expect(screen.getByText('Sin reseñas registradas en las últimas 12 semanas')).toBeInTheDocument();
    });
  });

  describe('RatingsDistributionCard', () => {
    it('muestra los conteos visibles y respeta el orden 5★ a 1★ incluyendo ceros', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <RatingsDistributionCard
            distribution={[
              { stars: 1, count: 0 },
              { stars: 3, count: 2 },
              { stars: 5, count: 9 },
              { stars: 4, count: 4 },
              { stars: 2, count: 0 },
            ]}
          />
        </ThemeProvider>,
      );

      expect(screen.getByText('Distribución de estrellas')).toBeInTheDocument();
      expect(screen.getByText('15 total')).toBeInTheDocument();
      expect(screen.getByText('5★: 9 · 4★: 4 · 3★: 2 · 2★: 0 · 1★: 0')).toBeInTheDocument();
    });

    it('muestra estado vacío cuando todas las estrellas tienen cero reseñas', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <RatingsDistributionCard
            distribution={[
              { stars: 5, count: 0 },
              { stars: 4, count: 0 },
              { stars: 3, count: 0 },
              { stars: 2, count: 0 },
              { stars: 1, count: 0 },
            ]}
          />
        </ThemeProvider>,
      );

      expect(screen.getByText('0 total')).toBeInTheDocument();
      expect(
        screen.getByText('Todavía no hay calificaciones registradas para mostrar la distribución.'),
      ).toBeInTheDocument();
    });
  });

  it('consulta prefers-reduced-motion y renderiza las tarjetas con animaciones desactivadas sin errores', () => {
    const matchMediaMock = mockMatchMedia(true);

    render(
      <ThemeProvider theme={ayvinoTheme}>
        <RatingsGaugeCard
          summary={{ averageRating: 4.5, totalReviews: 10, reviewsLast30Days: 4, reviewedWines: 2 }}
        />
        <ReviewsTrendCard
          reviewsLast30Days={4}
          reviewsByWeek={[{ weekStart: '2026-12-07', count: 4 }]}
        />
        <RatingsDistributionCard
          distribution={[
            { stars: 5, count: 6 },
            { stars: 4, count: 4 },
            { stars: 3, count: 0 },
            { stars: 2, count: 0 },
            { stars: 1, count: 0 },
          ]}
        />
      </ThemeProvider>,
    );

    expect(matchMediaMock).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('10 total')).toBeInTheDocument();
  });
});
