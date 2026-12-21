import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import DashboardPage from '@/pages/DashboardPage';
import DashboardNavbar from '@/features/dashboard/components/DashboardNavbar';
import * as catalogApi from '@/features/dashboard/api/catalogApi';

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
    user: { id: 1, username: 'Nehuen Sommelier', email: 'nehuen@ayvino.com', role: 'User' },
    isAuthenticated: true,
    logout: vi.fn(),
  }),
}));

vi.mock('@/features/users/api/userWinesApi', () => ({
  getMyUserWinesApi: vi.fn().mockResolvedValue([]),
  setWineFavoriteApi: vi.fn().mockResolvedValue(undefined),
  removeWineFavoriteApi: vi.fn().mockResolvedValue(undefined),
}));

function DashboardOutletHarness() {
  return (
    <Routes>
      <Route
        element={
          <Outlet
            context={{
              stockCount: 6,
              setStockCount: vi.fn(),
              refreshStock: vi.fn().mockResolvedValue(undefined),
            }}
          />
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
      </Route>
    </Routes>
  );
}

describe('Dashboard Hero MUI Collapse, TextField Minimalista y FilterChips Persistentes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockClient.get.mockResolvedValue({ data: [] });
    vi.spyOn(catalogApi, 'getCatalogFeed').mockResolvedValue({
      seed: 'test-seed',
      pageNumber: 1,
      pageSize: 4,
      totalWineries: 1,
      hasMore: false,
      blocks: [
        {
          key: 'winery-id-100',
          wineryId: 100,
          name: 'Catena Zapata',
          region: 'Mendoza, Argentina',
          logoImageId: null,
          isCommunity: false,
          totalWines: 2,
          wines: [
            {
              id: 1,
              wineryId: 100,
              wineryName: 'Catena Zapata',
              name: 'Angélica Zapata Malbec',
              wineType: 'Red',
              grapeName: 'Malbec',
              regionName: 'Mendoza, Argentina',
              defaultVintageYear: 2020,
              ratingAverage: 4.8,
              ratingsCount: 20,
            },
            {
              id: 2,
              wineryId: 100,
              wineryName: 'Catena Zapata',
              name: 'Catena Alta Chardonnay',
              wineType: 'White',
              grapeName: 'Chardonnay',
              regionName: 'Mendoza, Argentina',
              defaultVintageYear: 2022,
              ratingAverage: 4.6,
              ratingsCount: 12,
            },
          ],
        },
      ],
    });
    vi.spyOn(catalogApi, 'searchCatalogWines').mockResolvedValue([
      {
        id: 1,
        wineryId: 100,
        wineryName: 'Catena Zapata',
        name: 'Angélica Zapata Malbec',
        wineType: 'Red',
        grapeName: 'Malbec',
        regionName: 'Mendoza, Argentina',
        defaultVintageYear: 2020,
        ratingAverage: 4.8,
        ratingsCount: 20,
      },
      {
        id: 2,
        wineryId: 100,
        wineryName: 'Catena Zapata',
        name: 'Catena Alta Chardonnay',
        wineType: 'White',
        grapeName: 'Chardonnay',
        regionName: 'Mendoza, Argentina',
        defaultVintageYear: 2022,
        ratingAverage: 4.6,
        ratingsCount: 12,
      },
    ]);
  });

  it('elimina el encabezado "Explorá por Bodegas", ubica FilterChips dentro del bloque sticky y colapsa solo el Hero al buscar o filtrar sin scrollIntoView', async () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const scrollIntoViewMock = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <DashboardOutletHarness />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Angélica Zapata Malbec')).toBeInTheDocument();

    // No existe el encabezado redundante de #catalogo ni en reposo ni en búsqueda
    expect(screen.queryByText('Explorá por Bodegas')).not.toBeInTheDocument();
    expect(screen.queryByText(/CATÁLOGO EXCLUSIVO/i)).not.toBeInTheDocument();

    const heroCollapse = screen.getByTestId('hero-intro-collapse');
    const stickyBar = screen.getByTestId('sticky-search-bar');
    expect(heroCollapse).toHaveAttribute('data-collapsed', 'false');

    // TextField y FilterChips conviven dentro del mismo bloque sticky
    const input = within(stickyBar).getByPlaceholderText('Buscar por vino, bodega, cepa, región o año...');
    const chipsGroup = within(stickyBar).getByRole('group', { name: /filtros rápidos del catálogo/i });
    expect(input).toHaveAttribute('autocomplete', 'off');
    expect(chipsGroup).toBeInTheDocument();

    // Escribir en el TextField MUI -> colapsa el Hero sin scrollIntoView ni popover
    fireEvent.change(input, { target: { value: 'Catena' } });

    expect(heroCollapse).toHaveAttribute('data-collapsed', 'true');
    expect(scrollToSpy).not.toHaveBeenCalled();
    expect(scrollIntoViewMock).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    // Combinar búsqueda + chip rápido (Blancos) dentro del mismo bloque sticky
    fireEvent.click(within(chipsGroup).getByRole('button', { name: 'Blancos' }));
    expect(await screen.findByText('Catena Alta Chardonnay')).toBeInTheDocument();
    expect(screen.queryByText('Angélica Zapata Malbec')).not.toBeInTheDocument();

    // Limpiar búsqueda pero con chip Blancos activo -> Hero sigue colapsado
    fireEvent.click(within(stickyBar).getByRole('button', { name: /limpiar búsqueda/i }));
    expect(heroCollapse).toHaveAttribute('data-collapsed', 'true');

    // Volver al chip "Todos" -> devuelve el Hero expandido
    fireEvent.click(within(chipsGroup).getByRole('button', { name: 'Todos' }));
    expect(heroCollapse).toHaveAttribute('data-collapsed', 'false');

    scrollToSpy.mockRestore();
  });

  it('muestra vinos sueltos en grilla directa al filtrar y acceso rápido a bodega al buscar por nombre de bodega', async () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <DashboardOutletHarness />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Angélica Zapata Malbec')).toBeInTheDocument();

    // En reposo: agrupado por bodegas (sin search-results-grid)
    expect(screen.queryByTestId('search-results-grid')).not.toBeInTheDocument();

    // Filtrar por chip Malbec -> grilla directa de vinos sueltos sin franja de bodegas
    const chipsGroup = screen.getByRole('group', { name: /filtros rápidos del catálogo/i });
    fireEvent.click(within(chipsGroup).getByRole('button', { name: 'Malbec' }));

    expect(await screen.findByTestId('search-results-grid')).toBeInTheDocument();
    expect(screen.queryByTestId('matched-wineries-strip')).not.toBeInTheDocument();

    // Buscar por nombre de bodega "Catena" -> muestra franja con enlace a /bodegas/100 + grilla de vinos
    const input = screen.getByPlaceholderText('Buscar por vino, bodega, cepa, región o año...');
    fireEvent.change(input, { target: { value: 'Catena' } });

    const wineryStrip = await screen.findByTestId('matched-wineries-strip');
    expect(within(wineryStrip).getByRole('link', { name: /ver bodega/i })).toHaveAttribute(
      'href',
      '/bodegas/100',
    );
  });

  it('en /dashboard mantiene DashboardNavbar fijo y visible al scrollear hacia abajo', () => {
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb: FrameRequestCallback) => {
        cb(0);
        return 0;
      });

    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <DashboardNavbar stockCount={4} />
      </MemoryRouter>,
    );

    Object.defineProperty(window, 'scrollY', { value: 900, writable: true, configurable: true });
    fireEvent.scroll(window);

    const header = container.querySelector('header');
    expect(header).toHaveClass('translate-y-0');
    expect(header).not.toHaveClass('-translate-y-full');

    rafSpy.mockRestore();
  });
});
