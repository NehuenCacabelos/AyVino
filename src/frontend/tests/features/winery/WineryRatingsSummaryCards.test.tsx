import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import {
  RatingsGaugeCard,
  ActivityTrendCard,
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

describe('Fila 1 - Puntaje Global y Actividad (RatingsGaugeCard, ActivityTrendCard)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMatchMedia(false);
  });

  describe('RatingsGaugeCard', () => {
    it('muestra el promedio, "/ 5.0", estrellas Rating de solo lectura y "N reseñas" cuando hay valor', () => {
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
      expect(screen.getByText('23 reseñas')).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Calificación 4.7 de 5' })).toBeInTheDocument();
    });

    it('muestra "Aún sin valoración" y "N reseñas registradas" cuando averageRating es null', () => {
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

  describe('ActivityTrendCard', () => {
    it('muestra KPIs de actividad, comparativa de 4 semanas, cobertura de catálogo y LineChart', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <ActivityTrendCard
            reviewsLast30Days={7}
            totalReviews={10}
            reviewedWines={3}
            totalCatalogLabels={5}
            reviewsByWeek={[
              { weekStart: '2026-10-19', count: 0 },
              { weekStart: '2026-10-26', count: 1 },
              { weekStart: '2026-11-02', count: 0 },
              { weekStart: '2026-11-09', count: 0 },
              { weekStart: '2026-11-16', count: 1 },
              { weekStart: '2026-11-23', count: 2 },
              { weekStart: '2026-11-30', count: 1 },
              { weekStart: '2026-12-07', count: 3 },
            ]}
          />
        </ThemeProvider>,
      );

      expect(screen.getByText('Actividad')).toBeInTheDocument();
      expect(screen.getByText('7')).toBeInTheDocument();
      expect(screen.getByText('reseñas en los últimos 30 días')).toBeInTheDocument();
      expect(screen.getByText(/2 más esta semana que la semana anterior/)).toBeInTheDocument();
      expect(screen.getByText('10')).toBeInTheDocument();
      expect(screen.getByText('reseñas en total')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();
      expect(screen.getByText('de 5')).toBeInTheDocument();
      expect(screen.getByText('etiquetas con reseñas')).toBeInTheDocument();
      expect(screen.getByText('Reseñas por semana (últimas 8 semanas)')).toBeInTheDocument();
      expect(screen.getByText('19/10')).toBeInTheDocument();
      expect(screen.getByText('7/12')).toBeInTheDocument();
      expect(screen.queryByText('Sin historial semanal disponible')).not.toBeInTheDocument();
    });

    it('muestra fallback cuando reviewsByWeek viene vacío', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <ActivityTrendCard
            reviewsLast30Days={0}
            totalReviews={0}
            reviewedWines={0}
            reviewsByWeek={[]}
          />
        </ThemeProvider>,
      );

      expect(screen.getByText('Sin historial semanal disponible')).toBeInTheDocument();
    });
  });
});
