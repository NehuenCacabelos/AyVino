import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import WineryOwnerProfileLayout from '@/pages/WineryOwnerProfileLayout';
import WineryPublicOverviewPage from '@/pages/WineryPublicOverviewPage';
import WineryPublicCatalogPage from '@/pages/WineryPublicCatalogPage';
import { WineryNavbar } from '@/features/winery';
import type {
  WineryResponseDto,
  WineryPublicProfileResponseDto,
  WineryPublicCatalogResponseDto,
} from '@/features/winery/types';
import * as wineryApi from '@/features/winery/api';

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="mock-map-container">{children}</div>
  ),
  TileLayer: () => <div data-testid="mock-tile-layer" />,
  Marker: () => <div data-testid="mock-marker" />,
}));

vi.mock('@/features/auth', () => ({
  useAuth: () => ({
    user: { id: 5, username: 'bodega_terruno', role: 'Winery', email: 'hola@elterruno.com.ar' },
    isAuthenticated: true,
    logout: vi.fn(),
  }),
}));

let currentWineryStatus: 'Approved' | 'Pending' | 'Rejected' = 'Approved';

const mockWinery: WineryResponseDto = {
  id: 42,
  name: 'Bodega El Terruño',
  description: 'Historia noble de un viñedo familiar centenario en el corazón de Mendoza.',
  locationId: 10,
  foundationYear: 1910,
  website: 'https://elterruno.com.ar',
  userId: 5,
  status: 'Approved',
  registerDate: '2026-01-01',
  latitude: -33.1234,
  longitude: -68.5678,
  logoUrl: 'https://example.supabase.co/storage/v1/object/public/ayvino-media/wineries/logo42.png',
  location: {
    stateName: 'Mendoza',
    regionName: 'Luján de Cuyo',
  },
};

const samplePublicProfile: WineryPublicProfileResponseDto = {
  id: 42,
  name: 'Bodega El Terruño',
  description: 'Historia noble de un viñedo familiar centenario en el corazón de Mendoza.',
  foundationYear: 1910,
  website: 'https://elterruno.com.ar',
  status: 'Approved',
  registerDate: '2026-01-01',
  latitude: -33.1234,
  longitude: -68.5678,
  logoUrl: 'https://example.supabase.co/storage/v1/object/public/ayvino-media/wineries/logo42.png',
  location: {
    stateName: 'Mendoza',
    regionName: 'Luján de Cuyo',
  },
  followersCount: 37,
  isFollowedByMe: false,
  totals: { labels: 2, vintages: 4 },
  averageRating: 4.6,
  reviewCount: 15,
  isPreview: true,
  isOwner: true,
};

const sampleCatalogResponse: WineryPublicCatalogResponseDto = {
  items: [
    {
      id: 101,
      name: 'Gran Terruño Malbec',
      description: 'Cosecha de viñedos viejos.',
      wineType: 'Red',
      sourceType: 'Official',
      averageRating: 4.8,
      reviewCount: 14,
      vintages: [
        {
          id: 501,
          year: 2021,
          alcoholContent: 14.2,
          servingTemperature: 16,
          agingAdvice: '18 meses en roble',
          approvalStatus: 'Approved',
          averageRating: 4.8,
          reviewCount: 14,
          grapes: [{ grapeId: 1, grapeName: 'Malbec', percentage: 100 }],
        },
      ],
    },
  ],
  filters: {
    wineTypes: ['Red'],
    grapes: [{ id: 1, name: 'Malbec' }],
    years: [2021],
  },
  pageNumber: 1,
  pageSize: 12,
  totalCount: 1,
  totalPages: 1,
  hasPreviousPage: false,
  hasNextPage: false,
};

vi.mock('@/features/winery/context/WineryContext', () => ({
  useWinery: () => ({
    winery: {
      ...mockWinery,
      status: currentWineryStatus,
    },
    reload: vi.fn(),
    isLoading: false,
    error: null,
    isNotFound: false,
  }),
}));

vi.mock('@/features/winery/api', async (importOriginal) => {
  const actual = await importOriginal<typeof wineryApi>();
  return {
    ...actual,
    getWineryPublicProfile: vi.fn(),
    getWineryPublicCatalog: vi.fn(),
  };
});

describe('WineryOwnerProfileLayout (/bodega/perfil)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentWineryStatus = 'Approved';
    vi.mocked(wineryApi.getWineryPublicProfile).mockResolvedValue(samplePublicProfile);
    vi.mocked(wineryApi.getWineryPublicCatalog).mockResolvedValue(sampleCatalogResponse);
  });

  const renderOwnerProfile = (initialEntries = ['/bodega/perfil']) =>
    render(
      <MemoryRouter initialEntries={initialEntries}>
        <WineryNavbar />
        <Routes>
          <Route path="/bodega/perfil" element={<WineryOwnerProfileLayout />}>
            <Route index element={<WineryPublicOverviewPage />} />
            <Route path="catalogo" element={<WineryPublicCatalogPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

  it('muestra "Editar configuración", sitio web como URL sin https:// y oculta acciones públicas y links externos redundantes', async () => {
    renderOwnerProfile();

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Bodega El Terruño' })).toBeInTheDocument();
    });

    const configBtn = screen.getByRole('link', { name: /editar configuración/i });
    expect(configBtn).toHaveAttribute('href', '/bodega/configuracion');

    // No deben existir acciones públicas ni textos del viejo overview
    expect(screen.queryByRole('button', { name: /seguir bodega/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/seguir bodega/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/ver cómo lo ven los usuarios/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/ver vidriera pública/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId('winery-preview-banner')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /copiar enlace/i })).not.toBeInTheDocument();

    // Sitio web se muestra como URL sin https:// y NO con texto "Sitio web"
    expect(screen.queryByText('Sitio web')).not.toBeInTheDocument();
    const websiteLinks = screen.getAllByRole('link', { name: /elterruno\.com\.ar/i });
    expect(websiteLinks.length).toBeGreaterThanOrEqual(1);
    websiteLinks.forEach((link) => {
      expect(link).toHaveAttribute('href', 'https://elterruno.com.ar');
      expect(link).toHaveAttribute('target', '_blank');
    });

    // Link "Ver catálogo" en la pestaña La bodega apunta a /bodega/perfil/catalogo
    const viewCatalogLink = screen.getByRole('link', { name: /ver catálogo/i });
    expect(viewCatalogLink).toHaveAttribute('href', '/bodega/perfil/catalogo');
    expect(screen.getByTestId('mock-map-container')).toBeInTheDocument();

    // Cabecera full-bleed (no encapsulada en card redondeada)
    const bannerEl = screen.getByTestId('winery-banner-theme');
    expect(bannerEl.parentElement?.className ?? '').not.toContain('rounded-2xl');
    const profileHeader = screen
      .getAllByRole('banner')
      .find((el) => el.className.includes('bg-[#0b0b0e]') && el.className.includes('border-b'));
    expect(profileHeader).toBeDefined();
    expect(profileHeader?.firstElementChild?.className).toContain('max-w-7xl');
  });

  it('navega entre las pestañas /bodega/perfil y /bodega/perfil/catalogo manteniendo activa "Mi perfil" en WineryNavbar', async () => {
    renderOwnerProfile(['/bodega/perfil']);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Bodega El Terruño' })).toBeInTheDocument();
    });

    const profileTabs = screen.getByRole('navigation', { name: /pestañas de perfil de bodega/i });
    const catalogTab = within(profileTabs).getByRole('link', { name: /catálogo/i });
    expect(catalogTab).toHaveAttribute('href', '/bodega/perfil/catalogo');

    fireEvent.click(catalogTab);

    await waitFor(() => {
      expect(wineryApi.getWineryPublicCatalog).toHaveBeenCalledWith(
        42,
        expect.any(Object),
        expect.anything(),
      );
      expect(screen.getByText('Gran Terruño Malbec')).toBeInTheDocument();
    });

    // La pestaña "Mi perfil" de WineryNavbar sigue activa en /bodega/perfil/catalogo
    const navbarProfileLink = screen
      .getAllByRole('link', { name: 'Mi perfil' })
      .find((el) => el.className.includes('bg-[#6e1a24]'));
    expect(navbarProfileLink).toBeDefined();

    // Volver a "La bodega" (/bodega/perfil)
    const overviewTab = within(profileTabs).getByRole('link', { name: 'La bodega' });
    expect(overviewTab).toHaveAttribute('href', '/bodega/perfil');
    fireEvent.click(overviewTab);

    await waitFor(() => {
      expect(screen.getByText('Semblanza institucional')).toBeInTheDocument();
    });
  });

  it('si el endpoint público devuelve 404 para bodega no aprobada muestra el estado con WineryStatusBanner', async () => {
    currentWineryStatus = 'Pending';
    vi.mocked(wineryApi.getWineryPublicProfile).mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 404 },
    });

    renderOwnerProfile();

    await waitFor(() => {
      expect(screen.getByRole('status', { name: /estado de revisión de bodega/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /editar configuración/i })).toHaveAttribute(
        'href',
        '/bodega/configuracion',
      );
    });
  });
});
