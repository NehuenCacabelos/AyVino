import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import WineDetailView from '@/features/wines/components/WineDetailView';
import type { EditorialWine } from '@/features/wines/data/editorialWines';
import * as wineApi from '@/features/winery/api/wineApi';

const mockReloadWineryCatalog = vi.fn(async () => {});

vi.mock('@/features/winery/api/wineApi', async (importOriginal) => {
  const actual = await importOriginal<typeof wineApi>();
  return {
    ...actual,
    detachWineVintage: vi.fn(),
  };
});

vi.mock('@/features/winery/context/WineryCatalogContext', () => ({
  useWineryCatalog: () => ({
    catalog: null,
    winery: null,
    isLoading: false,
    error: null,
    reload: mockReloadWineryCatalog,
  }),
}));

vi.mock('@/features/winery/context/WineryContext', () => ({
  useOptionalWinery: () => ({
    winery: { id: 10, userId: 50, name: 'Santa Julia', status: 'Approved' },
  }),
}));

vi.mock('@/features/auth', () => ({
  useAuth: () => ({
    user: { id: 50, username: 'santa_julia', role: 'Winery' },
  }),
}));

vi.mock('@/features/wines/hooks/useWineCatalogs', () => ({
  useWineCatalogs: () => ({
    grapesCatalog: [{ id: 1, name: 'Malbec' }],
    pairingsCatalog: [],
    error: null,
    retry: vi.fn(),
  }),
}));

vi.mock('@/features/wines/hooks/useVintageSensory', () => ({
  useVintageSensory: () => ({
    sensory: null,
    isLoading: false,
    error: null,
    updateLocal: vi.fn(),
  }),
}));

describe('Desvinculación de cosecha comunitaria/rechazada en WineDetailView', () => {
  const mockWine: EditorialWine = {
    id: '101',
    slug: 'santa-julia',
    name: 'Santa Julia',
    type: 'White',
    description: 'Blanco clásico.',
    wineryId: 10,
    wineryNameText: 'Santa Julia',
    winery: {
      id: '10',
      wineryId: 10,
      name: 'Santa Julia',
      region: 'Maipú, Mendoza',
      foundedYear: 1963,
    },
    reviews: [],
    pairings: [],
    vintages: [
      {
        id: '202',
        wineId: '101',
        year: 2022,
        imageId: null,
        imageUrl: null,
        alcoholContent: '14 % Vol.',
        servingTemperature: '16 °C',
        agingAdvice: '10 a 15 años',
        approvalStatus: 'Approved',
        uploadedByUserId: 50,
        grapes: [{ variety: 'Torrontés', percentage: 100 }],
      },
      {
        id: '201',
        wineId: '101',
        year: 2021,
        imageId: null,
        imageUrl: null,
        alcoholContent: '—',
        servingTemperature: '—',
        agingAdvice: '—',
        approvalStatus: 'Rejected',
        uploadedByUserId: 999,
        grapes: [],
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('permite a la bodega desvincular una cosecha rechazada de su vino oficial sin romper el historial del usuario', async () => {
    const mockOnReload = vi.fn(async () => {});
    vi.mocked(wineApi.detachWineVintage).mockResolvedValue({
      detachedWineId: 777,
      vintageId: 201,
      approvalStatus: 'Pending',
    });

    render(
      <MemoryRouter initialEntries={['/bodega/vinos/101']}>
        <Routes>
          <Route
            path="/bodega/vinos/101"
            element={
              <WineDetailView
                wine={mockWine}
                ownerMode
                isRealWine
                isNewMode={false}
                onReload={mockOnReload}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    // Seleccionar la añada 2021 Rechazada
    fireEvent.click(screen.getByRole('button', { name: /2021/i }));

    const detachBtn = await screen.findByRole('button', { name: /Desvincular de mi vino/i });
    fireEvent.click(detachBtn);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: /¿Desvincular cosecha de tu vino\?/i })).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Desvincular' }));

    await waitFor(() => {
      expect(wineApi.detachWineVintage).toHaveBeenCalledWith(101, 201);
    });
    expect(mockReloadWineryCatalog).toHaveBeenCalled();
    expect(mockOnReload).toHaveBeenCalled();
  });
});
