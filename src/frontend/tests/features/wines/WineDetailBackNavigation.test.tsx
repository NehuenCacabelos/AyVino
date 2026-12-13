import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WineDetailView from '@/features/wines/components/WineDetailView';
import { getEditorialWine } from '@/features/wines/data/editorialWines';
import * as wineApi from '@/features/winery/api/wineApi';
import * as pairingsApi from '@/features/winery/api/wineryWinePairingsApi';
import * as grapeApi from '@/features/winery/api/grapeApi';

let mockLocationKey = 'entry-1';
const mockNavigate = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useLocation: () => ({
      ...actual.useLocation(),
      key: mockLocationKey,
    }),
  };
});

let mockRole: 'Winery' | 'User' = 'Winery';

vi.mock('@/features/auth', () => ({
  useAuth: () => ({
    user: { id: 1, username: 'donpedro', role: mockRole },
  }),
}));

vi.mock('@/features/winery', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useWinery: () => ({
      winery: { id: 10, name: 'Bodega Test', status: 'Approved', locationId: 1, userId: 1 },
      isLoading: false,
      error: null,
      isNotFound: false,
      isPending: false,
      isApproved: true,
      isRejected: false,
      reload: vi.fn(),
      updateLocalWinery: vi.fn(),
    }),
    useOptionalWinery: () => ({
      winery: { id: 10, name: 'Bodega Test', status: 'Approved', locationId: 1, userId: 1 },
    }),
  };
});

vi.mock('@/features/winery/api/wineApi', () => ({
  createWine: vi.fn(),
  updateWine: vi.fn(),
  getWineVintages: vi.fn().mockResolvedValue([]),
  createWineVintage: vi.fn(),
  updateWineVintage: vi.fn(),
  deleteWine: vi.fn(),
  deleteWineVintage: vi.fn(),
}));

vi.mock('@/features/winery/api/wineryWinePairingsApi', () => ({
  getWinePairings: vi.fn().mockResolvedValue([]),
  getPairingsCatalog: vi.fn().mockResolvedValue([]),
  addWinePairing: vi.fn().mockResolvedValue(undefined),
  removeWinePairing: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/features/winery/api/grapeApi', () => ({
  getGrapes: vi.fn().mockResolvedValue([
    { id: 1, name: 'Malbec', colorType: 'Red' },
  ]),
}));

vi.mock('@/features/wines/api/sensoryApi', () => ({
  previewSensoryProfile: vi.fn().mockResolvedValue({
    body: 4,
    tannins: 3.5,
    acidity: 3,
    fruit: 4,
    oak: null,
    persistence: null,
  }),
  upsertSensoryProfile: vi.fn().mockResolvedValue(undefined),
}));

describe('Bloque 6 - Botón "← Volver" y navegación con replace en alta', () => {
  const sampleWine = getEditorialWine('catena-zapata-malbec-argentino')!;

  const emptyNewWine = {
    id: 'new',
    slug: 'nuevo',
    name: '',
    type: '' as unknown as typeof sampleWine.type,
    description: '',
    wineryNameText: 'Bodega Test',
    winery: { id: '10', name: 'Bodega Test', region: 'Mendoza', foundedYear: 2000 },
    vintages: [],
    pairings: [],
    reviews: [],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockLocationKey = 'entry-1';
    mockRole = 'Winery';
    vi.mocked(pairingsApi.getPairingsCatalog).mockResolvedValue([]);
    vi.mocked(grapeApi.getGrapes).mockResolvedValue([{ id: 1, name: 'Malbec', colorType: 'Red' }]);
  });

  it('en ownerMode con historial previo (location.key !== "default") muestra "← Volver" y ejecuta navigate(-1)', () => {
    mockLocationKey = 'prev-route-key';

    render(
      <MemoryRouter>
        <WineDetailView wine={sampleWine} ownerMode={true} ownerBackTo="/bodega/vinos" />
      </MemoryRouter>
    );

    const backBtn = screen.getByRole('button', { name: '← Volver' });
    fireEvent.click(backBtn);

    expect(mockNavigate).toHaveBeenCalledWith(-1);
  });

  it('en ownerMode sin historial previo (location.key === "default") navega a ownerBackTo', () => {
    mockLocationKey = 'default';

    render(
      <MemoryRouter>
        <WineDetailView wine={sampleWine} ownerMode={true} ownerBackTo="/admin/vinos" />
      </MemoryRouter>
    );

    const backBtn = screen.getByRole('button', { name: '← Volver' });
    fireEvent.click(backBtn);

    expect(mockNavigate).toHaveBeenCalledWith('/admin/vinos');
  });

  it('en modo usuario (!ownerMode) conserva la rama original intacta con "← Volver"', () => {
    mockRole = 'User';

    render(
      <MemoryRouter>
        <WineDetailView wine={sampleWine} ownerMode={false} />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: '← Volver' })).toBeInTheDocument();
  });

  it('al publicar vino nuevo ejecuta navigate a /bodega/vinos/:id con { replace: true }', async () => {
    vi.mocked(wineApi.createWine).mockResolvedValue({
      id: 105,
      name: 'Gran Malbec Nuevo',
      wineType: 'Red',
      wineryId: 10,
      sourceType: 'Official',
      duplicateOfWineId: null,
      averageRating: null,
      reviewCount: 0,
      description: null,
      locationId: null,
      wineryNameText: null,
    });
    vi.mocked(wineApi.getWineVintages).mockResolvedValue([
      {
        id: 301,
        wineId: 105,
        year: 2022,
        approvalStatus: 'Pending',
        reviewCount: 0,
        registerDate: new Date(),
        grapes: [],
      },
    ]);

    render(
      <MemoryRouter>
        <WineDetailView wine={emptyNewWine} ownerMode={true} isNewMode={true} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('Ej.: Gran Reserva Malbec'), {
      target: { value: 'Gran Malbec Nuevo' },
    });
    fireEvent.change(screen.getByLabelText(/Seleccionar tipo de vino/i), {
      target: { value: 'Red' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej.: 2020'), {
      target: { value: '2022' },
    });
    const searchInput = screen.getByRole('combobox', { name: /Buscar uva/i });
    fireEvent.focus(searchInput);
    fireEvent.click(await screen.findByRole('option', { name: /Malbec/i }));

    fireEvent.click(screen.getByRole('button', { name: /Publicar etiqueta/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Publicar igual/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/bodega/vinos/105', { replace: true });
    });
  });

  it('al confirmar agregar cosecha a etiqueta existente tras 409 ejecuta navigate con { replace: true }', async () => {
    vi.mocked(wineApi.createWine).mockRejectedValue({
      response: {
        status: 409,
        data: {
          code: 'WINE_EXISTS_ADD_VINTAGE',
          existingWineId: 777,
          existingVintages: [{ year: 2020, mainGrapeId: 1, mainGrapeName: 'Malbec' }],
        },
      },
    });
    vi.mocked(wineApi.createWineVintage).mockResolvedValue({
      id: 401,
      wineId: 777,
      year: 2022,
      approvalStatus: 'Pending',
      reviewCount: 0,
      registerDate: new Date(),
      grapes: [],
    });

    render(
      <MemoryRouter>
        <WineDetailView wine={emptyNewWine} ownerMode={true} isNewMode={true} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('Ej.: Gran Reserva Malbec'), {
      target: { value: 'Gran Malbec Existente' },
    });
    fireEvent.change(screen.getByLabelText(/Seleccionar tipo de vino/i), {
      target: { value: 'Red' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej.: 2020'), {
      target: { value: '2022' },
    });
    const searchInput = screen.getByRole('combobox', { name: /Buscar uva/i });
    fireEvent.focus(searchInput);
    fireEvent.click(await screen.findByRole('option', { name: /Malbec/i }));

    fireEvent.click(screen.getByRole('button', { name: /Publicar etiqueta/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Publicar igual/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Agregar cosecha/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/bodega/vinos/777', { replace: true });
    });
  });
});
