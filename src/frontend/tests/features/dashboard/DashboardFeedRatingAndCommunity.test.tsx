import { StrictMode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import DashboardPage, { resetDashboardFeedSession } from '@/pages/DashboardPage';
import QuickAddBottleModal from '@/features/cava/components/QuickAddBottleModal';
import * as catalogApi from '@/features/dashboard/api/catalogApi';
import * as grapesCache from '@/features/cava/api/grapesCatalogCache';

const { mockClient } = vi.hoisted(() => ({
  mockClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('@/services/apiClient', () => ({
  default: mockClient,
  apiClient: mockClient,
}));

vi.mock('@/features/auth', () => ({
  useAuth: () => ({
    user: { id: 1, username: 'Nehuen', email: 'nehuen@ayvino.com', role: 'User' },
    isAuthenticated: true,
    logout: vi.fn(),
  }),
}));

vi.mock('@/features/users/api/userWinesApi', () => ({
  getMyUserWinesApi: vi.fn().mockResolvedValue([]),
  setWineFavoriteApi: vi.fn().mockResolvedValue(undefined),
  removeWineFavoriteApi: vi.fn().mockResolvedValue(undefined),
}));

function DashboardHarness() {
  return (
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route
          element={
            <Outlet
              context={{
                stockCount: 4,
                setStockCount: vi.fn(),
                refreshStock: vi.fn().mockResolvedValue(undefined),
              }}
            />
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('Dashboard: Feed con seed estable, Comunidad, Puntaje y Alta Comunitaria', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetDashboardFeedSession();
    mockClient.get.mockResolvedValue({ data: [] });
    vi.spyOn(grapesCache, 'fetchGrapesCatalogOnce').mockResolvedValue([
      { id: 1, name: 'Malbec', wineType: 'Red' },
    ]);
  });

  it('mantiene el mismo seed en React.StrictMode, muestra el bloque Comunidad y carga página 2 sin repetir', async () => {
    const getFeedSpy = vi
      .spyOn(catalogApi, 'getCatalogFeed')
      .mockImplementation(async (params) => {
        if ((params.pageNumber ?? 1) === 1) {
          return {
            seed: params.seed || 's1',
            pageNumber: 1,
            pageSize: 4,
            totalWineries: 4,
            hasMore: true,
            blocks: [
              {
                key: 'winery-id-1',
                wineryId: 1,
                name: 'Bodega Aleatoria 1',
                region: 'Mendoza, Argentina',
                logoImageId: null,
                isCommunity: false,
                totalWines: 1,
                wines: [
                  {
                    id: 10,
                    wineryId: 1,
                    wineryName: 'Bodega Aleatoria 1',
                    name: 'Malbec Reserva',
                    wineType: 'Red',
                    grapeName: 'Malbec',
                    regionName: 'Mendoza, Argentina',
                    defaultVintageYear: 2021,
                    ratingAverage: 4.5,
                    ratingsCount: 8,
                  },
                ],
              },
              {
                key: 'community-wines',
                wineryId: null,
                name: 'Vinos de la Comunidad',
                region: 'Aportes de la comunidad',
                logoImageId: null,
                isCommunity: true,
                totalWines: 1,
                wines: [
                  {
                    id: 99,
                    wineryId: null,
                    wineryName: 'Finca Vecinal',
                    name: 'Vino Comunitario Aprobado',
                    wineType: 'Red',
                    grapeName: 'Malbec',
                    regionName: 'Salta, Argentina',
                    defaultVintageYear: 2022,
                    ratingAverage: 4.2,
                    ratingsCount: 3,
                    sourceType: 'Community',
                  },
                ],
              },
            ],
          };
        }

        return {
          seed: params.seed || 's1',
          pageNumber: 2,
          pageSize: 4,
          totalWineries: 4,
          hasMore: false,
          blocks: [
            {
              key: 'winery-id-2',
              wineryId: 2,
              name: 'Bodega Página 2',
              region: 'Patagonia, Argentina',
              logoImageId: null,
              isCommunity: false,
              totalWines: 1,
              wines: [
                {
                  id: 20,
                  wineryId: 2,
                  wineryName: 'Bodega Página 2',
                  name: 'Pinot Noir Austral',
                  wineType: 'Red',
                  grapeName: 'Pinot Noir',
                  regionName: 'Patagonia, Argentina',
                  defaultVintageYear: 2023,
                  ratingAverage: 4.7,
                  ratingsCount: 5,
                },
              ],
            },
          ],
        };
      });

    render(
      <StrictMode>
        <DashboardHarness />
      </StrictMode>,
    );

    expect(await screen.findByText('Bodega Aleatoria 1')).toBeInTheDocument();
    expect(screen.getByText('Vinos de la Comunidad')).toBeInTheDocument();

    const seedsUsed = new Set(getFeedSpy.mock.calls.map(([p]) => p?.seed));
    expect(seedsUsed.size).toBe(1);
    const callsAfterPage1 = getFeedSpy.mock.calls.length;

    const page2Btn = screen.getByRole('button', { name: /Go to page 2/i });
    fireEvent.click(page2Btn);
    expect(await screen.findByText('Bodega Página 2')).toBeInTheDocument();

    const seedsAfterPage2 = new Set(getFeedSpy.mock.calls.map(([p]) => p?.seed));
    expect(seedsAfterPage2.size).toBe(1);
    const callsAfterPage2 = getFeedSpy.mock.calls.length;
    expect(callsAfterPage2).toBe(callsAfterPage1 + 1);

    // Volver a página 1 usa caché en memoria sin disparar otro request
    const page1Btn = screen.getByRole('button', { name: /Go to page 1/i });
    fireEvent.click(page1Btn);
    expect(await screen.findByText('Bodega Aleatoria 1')).toBeInTheDocument();
    expect(getFeedSpy.mock.calls.length).toBe(callsAfterPage2);
  });

  it('filtra por puntaje ★ 4.5+ combinado y muestra CTA "Crear vino de comunidad" al final de resultados', async () => {
    vi.spyOn(catalogApi, 'getCatalogFeed').mockResolvedValue({
      seed: 's1',
      pageNumber: 1,
      pageSize: 4,
      totalWineries: 0,
      hasMore: false,
      blocks: [],
    });

    const searchSpy = vi.spyOn(catalogApi, 'searchCatalogWines').mockResolvedValue([
      {
        id: 1,
        wineryId: 10,
        wineryName: 'Bodega Alta',
        name: 'Gran Malbec 4.7',
        wineType: 'Red',
        grapeName: 'Malbec',
        regionName: 'Mendoza, Argentina',
        defaultVintageYear: 2021,
        ratingAverage: 4.7,
        ratingsCount: 10,
      },
      {
        id: 2,
        wineryId: 10,
        wineryName: 'Bodega Alta',
        name: 'Vino Base 3.8',
        wineType: 'Red',
        grapeName: 'Malbec',
        regionName: 'Mendoza, Argentina',
        defaultVintageYear: 2021,
        ratingAverage: 3.8,
        ratingsCount: 4,
      },
    ]);

    render(<DashboardHarness />);

    const searchInput = screen.getByPlaceholderText(/Buscar por vino, bodega, cepa/i);
    fireEvent.change(searchInput, { target: { value: 'Malbec' } });

    expect(await screen.findByText('Gran Malbec 4.7')).toBeInTheDocument();
    expect(screen.getByTestId('create-community-wine-cta')).toBeInTheDocument();

    const ratingChip = screen.getByRole('button', { name: /Filtrar por puntaje/i });
    fireEvent.click(ratingChip);
    fireEvent.click(await screen.findByRole('menuitem', { name: /4\.5\+/i }));

    await waitFor(() => {
      expect(searchSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ minRating: 4.5 }),
        expect.anything(),
      );
    });
    expect(screen.queryByText('Vino Base 3.8')).not.toBeInTheDocument();
  });

  it('QuickAddBottleModal elimina "Ubicación en Cava" y permite proponer vino solo a comunidad con POST /api/wines', async () => {
    const showToast = vi.fn();
    const onClose = vi.fn();
    mockClient.post.mockResolvedValueOnce({ data: { id: 555 } });

    render(
      <MemoryRouter>
        <QuickAddBottleModal
          isOpen
          initialName="Vino Vecinal"
          initialWine={null}
          showToast={showToast}
          onClose={onClose}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByLabelText(/Ubicación en Cava/i)).not.toBeInTheDocument();

    const wineryInput = screen.getByLabelText(/Bodega/i);
    fireEvent.change(wineryInput, { target: { value: 'Finca Propia' } });

    const saveToCellarCheckbox = screen.getByRole('checkbox', {
      name: /También guardar en mi cava/i,
    });
    expect(saveToCellarCheckbox).toBeChecked();
    fireEvent.click(saveToCellarCheckbox);
    expect(saveToCellarCheckbox).not.toBeChecked();

    fireEvent.click(screen.getByRole('button', { name: /Confirmar|Guardar|Añadir/i }));

    await waitFor(() => {
      expect(mockClient.post).toHaveBeenCalledWith(
        '/wines',
        expect.objectContaining({
          name: 'Vino Vecinal',
          wineryNameText: 'Finca Propia',
        }),
      );
    });

    expect(showToast).toHaveBeenCalledWith(
      '¡Gracias! Tu vino fue enviado a revisión para sumarse a la comunidad.',
    );
  });
});
