import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import DashboardPage from '@/pages/DashboardPage';
import * as catalogApi from '@/features/dashboard/api/catalogApi';
import type { CatalogWineItemDto } from '@/types/wine';

vi.mock('@/features/auth', () => ({
  useAuth: () => ({
    user: { id: 1, username: 'Catador', role: 'User', email: 'catador@ayvino.com' },
    isAuthenticated: true,
    logout: vi.fn(),
  }),
}));

vi.mock('@/features/dashboard/hooks/useFavorites', () => ({
  useFavorites: () => ({
    favoriteWineIds: new Set<number>(),
    toggleFavorite: vi.fn(),
  }),
}));

vi.mock('@/features/dashboard/hooks/useCellarStock', () => ({
  useCellarStock: () => ({
    stockByWineId: {},
    refreshStock: vi.fn(),
  }),
}));

vi.mock('@/services/apiClient', () => ({
  apiClient: {
    get: vi.fn().mockResolvedValue({ data: [] }),
    post: vi.fn(),
  },
  default: {
    get: vi.fn().mockResolvedValue({ data: [] }),
    post: vi.fn(),
  },
}));

function makeCatalogWine(id: number, overrides?: Partial<CatalogWineItemDto>): CatalogWineItemDto {
  return {
    id,
    name: `Vino Prueba ${id}`,
    wineryId: 10,
    wineryName: 'Bodega Los Andes',
    wineType: 'Red',
    varietal: 'Malbec',
    vintage: 2021,
    averageRating: 4.2,
    reviewCount: 5,
    sourceType: 'Official',
    ...overrides,
  };
}

describe('DashboardPage — Paginación de 16 vinos, filtro menor puntaje y bodegas interactivas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    vi.spyOn(catalogApi, 'getCatalogFeed').mockResolvedValue({
      seed: 'seed-test',
      pageNumber: 1,
      pageSize: 4,
      totalWineries: 0,
      hasMore: false,
      blocks: [],
    });
  });

  it('pagina los resultados de búsqueda de a 16 vinos (4 filas x 4 columnas)', async () => {
    const wines20 = Array.from({ length: 20 }, (_, i) => makeCatalogWine(i + 1));
    vi.spyOn(catalogApi, 'searchCatalogWines').mockResolvedValue(wines20);

    render(
      <MemoryRouter initialEntries={['/dashboard?q=Prueba']}>
        <Routes>
          <Route element={<Outlet context={{ setStockCount: vi.fn(), refreshStock: vi.fn() }} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const grid = await screen.findByTestId('search-results-grid');
    expect(grid.querySelectorAll('li')).toHaveLength(16);
    expect(screen.getByText(/Mostrando/i)).toBeInTheDocument();

    const page2Btn = screen.getByRole('button', { name: 'Go to page 2' });
    fireEvent.click(page2Btn);

    await waitFor(() => {
      const updatedGrid = screen.getByTestId('search-results-grid');
      expect(updatedGrid.querySelectorAll('li')).toHaveLength(4);
    });
  });

  it('muestra únicamente la sugerencia de bodega interactiva con enlace y omite píldoras no interactivas', async () => {
    vi.spyOn(catalogApi, 'searchCatalogWines').mockResolvedValue([
      makeCatalogWine(1, { wineryId: 77, wineryName: 'Bodega Norton' }),
      makeCatalogWine(2, { wineryId: null, wineryName: 'Norton Comunitario', sourceType: 'Community' }),
    ]);

    render(
      <MemoryRouter initialEntries={['/dashboard?q=Norton']}>
        <Routes>
          <Route element={<Outlet context={{ setStockCount: vi.fn(), refreshStock: vi.fn() }} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const strip = await screen.findByTestId('matched-wineries-strip');
    expect(strip).toHaveTextContent('Bodega Norton');
    expect(strip).not.toHaveTextContent('Norton Comunitario');
    expect(strip).not.toHaveTextContent(/etiqueta/i);
    expect(screen.getByRole('link', { name: /Ver bodega/i })).toHaveAttribute('href', '/bodegas/77');
  });

  it('permite filtrar por "Menor puntaje (≤ 2.0 ★)" enviando maxRating=2 al catálogo', async () => {
    const searchSpy = vi.spyOn(catalogApi, 'searchCatalogWines').mockResolvedValue([
      makeCatalogWine(99, { name: 'Vino Flojo', averageRating: 1.5 }),
    ]);

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route element={<Outlet context={{ setStockCount: vi.fn(), refreshStock: vi.fn() }} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const ratingChip = await screen.findByRole('button', { name: /Puntaje/i });
    fireEvent.click(ratingChip);

    const lowRatingItem = await screen.findByText(/Menor puntaje \(≤ 2\.0 ★\)/i);
    fireEvent.click(lowRatingItem);

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith(
        expect.objectContaining({ maxRating: 2 }),
        expect.any(AbortSignal),
      );
      expect(screen.getByText('Vino Flojo')).toBeInTheDocument();
    });
  });
});
