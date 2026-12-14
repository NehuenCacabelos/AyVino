import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import {
  RatedWinesRankingCard,
  LatestReviewsCard,
  CellarsRankingCard,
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

describe('Bloque 5/7 - Rankings, Últimas reseñas y Más elegidos en cavas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('RatedWinesRankingCard', () => {
    it('arranca en "Mejor puntuados" cuando topRated tiene datos, muestra la nota y enlaza a los vinos', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <MemoryRouter>
            <RatedWinesRankingCard
              topRated={[
                {
                  wineId: 101,
                  name: 'Gran Malbec Reserva',
                  wineType: 'Red',
                  year: 2021,
                  imageId: '11111111-2222-3333-4444-555555555555',
                  averageRating: 4.8,
                  reviewCount: 12,
                },
                {
                  wineId: 102,
                  name: 'Chardonnay de Altura',
                  wineType: 'White',
                  year: 2023,
                  imageId: null,
                  averageRating: 4.5,
                  reviewCount: 6,
                },
              ]}
              mostReviewed={[]}
            />
          </MemoryRouter>
        </ThemeProvider>,
      );

      expect(screen.getByRole('tab', { name: 'Mejor puntuados' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(screen.getByText('Solo vinos con al menos 5 reseñas')).toBeInTheDocument();
      expect(screen.getByText('Gran Malbec Reserva')).toBeInTheDocument();
      expect(screen.getByText('Tinto · 2021')).toBeInTheDocument();
      expect(screen.getByText('4.8')).toBeInTheDocument();
      expect(screen.getByText('12 reseñas')).toBeInTheDocument();

      const links = screen.getAllByRole('link');
      expect(links[0]).toHaveAttribute('href', '/bodega/vinos/101');
      expect(links[1]).toHaveAttribute('href', '/bodega/vinos/102');

      const img = screen.getByAltText('Gran Malbec Reserva');
      expect(img.tagName).toBe('IMG');
      expect(img.getAttribute('src')).toContain('/api/images/11111111-2222-3333-4444-555555555555');

      const fallbackIcon = screen.getByRole('img', { name: 'Chardonnay de Altura' });
      expect(fallbackIcon).toBeInTheDocument();
    });

    it('deriva la pestaña inicial a "Más reseñados" cuando topRated está vacío, muestra nota sin promedio y "promedio —"', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <MemoryRouter>
            <RatedWinesRankingCard
              topRated={[]}
              mostReviewed={[
                {
                  wineId: 205,
                  name: 'Rosado Experimental',
                  wineType: 'Rose',
                  year: 2024,
                  imageId: null,
                  averageRating: null,
                  reviewCount: 3,
                },
              ]}
            />
          </MemoryRouter>
        </ThemeProvider>,
      );

      expect(screen.getByRole('tab', { name: 'Más reseñados' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(
        screen.getByText('Ningún vino llegó a 5 reseñas, así que no hay promedio todavía.'),
      ).toBeInTheDocument();
      expect(screen.getByText('Rosado Experimental')).toBeInTheDocument();
      expect(screen.getByText('3 reseñas')).toBeInTheDocument();
      expect(screen.getByText('promedio —')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Rosado Experimental/i })).toHaveAttribute(
        'href',
        '/bodega/vinos/205',
      );

      fireEvent.click(screen.getByRole('tab', { name: 'Mejor puntuados' }));
      expect(
        screen.getByText('Todavía ningún vino alcanzó 5 reseñas. Mirá la pestaña Más reseñados.'),
      ).toBeInTheDocument();
    });

    it('muestra vacío en una sola línea en "Más reseñados" cuando ambas listas están vacías', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <MemoryRouter>
            <RatedWinesRankingCard topRated={[]} mostReviewed={[]} />
          </MemoryRouter>
        </ThemeProvider>,
      );

      expect(screen.getByText('Todavía ningún vino recibió reseñas.')).toBeInTheDocument();
    });
  });

  describe('LatestReviewsCard', () => {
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

    it('renderiza reseñas con y sin comentario, fecha relativa en español y enlace al vino', () => {
      const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

      render(
        <ThemeProvider theme={ayvinoTheme}>
          <MemoryRouter>
            <LatestReviewsCard
              latestReviews={[
                {
                  reviewId: 1,
                  userName: 'lucia_vino',
                  rating: 5.0,
                  comment: 'Excelente acidez y persistencia en boca.',
                  createdAt: threeDaysAgo,
                  wineId: 101,
                  wineName: 'Gran Malbec',
                  vintageYear: 2021,
                },
                {
                  reviewId: 2,
                  userName: 'marcos',
                  rating: 4.0,
                  comment: null,
                  createdAt: twoHoursAgo,
                  wineId: 102,
                  wineName: 'Torrontés Clásico',
                  vintageYear: null,
                },
              ]}
            />
          </MemoryRouter>
        </ThemeProvider>,
      );

      expect(screen.getByText('lucia_vino')).toBeInTheDocument();
      expect(screen.getByText('L')).toBeInTheDocument();
      expect(screen.getByText('Excelente acidez y persistencia en boca.')).toBeInTheDocument();
      expect(screen.getByText(/hace 3 días/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Gran Malbec · 2021' })).toHaveAttribute(
        'href',
        '/bodega/vinos/101',
      );

      expect(screen.getByText('marcos')).toBeInTheDocument();
      expect(screen.getByText('4.0')).toBeInTheDocument();
      expect(screen.getByText(/hace 2 horas/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Torrontés Clásico' })).toHaveAttribute(
        'href',
        '/bodega/vinos/102',
      );
      expect(screen.queryByText('Sin comentario')).not.toBeInTheDocument();
    });
  });

  describe('CellarsRankingCard', () => {
    it('muestra estado vacío cuando no hay vinos en cavas', () => {
      render(
        <ThemeProvider theme={ayvinoTheme}>
          <MemoryRouter>
            <CellarsRankingCard mostInCellars={[]} />
          </MemoryRouter>
        </ThemeProvider>,
      );

      expect(
        screen.getByText('Usuarios que tienen el vino en su cava. Solo se muestran totales.'),
      ).toBeInTheDocument();
      expect(
        screen.getByText('Todavía no hay vinos tuyos en cavas de usuarios.'),
      ).toBeInTheDocument();
    });

    it('muestra totales agregados sin exponer identidades de usuarios dueños de cavas', () => {
      const { container } = render(
        <ThemeProvider theme={ayvinoTheme}>
          <MemoryRouter>
            <CellarsRankingCard
              mostInCellars={[
                {
                  wineId: 101,
                  name: 'Malbec Reserva Edición Limitada 2021',
                  wineType: 'Red',
                  year: 2021,
                  imageId: null,
                  usersCount: 14,
                  bottlesCount: 31,
                },
              ]}
            />
          </MemoryRouter>
        </ThemeProvider>,
      );

      expect(
        screen.getByText('Usuarios que tienen el vino en su cava. Solo se muestran totales.'),
      ).toBeInTheDocument();
      const srSummary = screen.getByText('Malbec Reserva Edición Limitada 2021: 14 usuarios · 31 botellas');
      expect(srSummary).toHaveClass('sr-only');
      expect(container.textContent).not.toMatch(/userId|username|email/i);
    });
  });
});
