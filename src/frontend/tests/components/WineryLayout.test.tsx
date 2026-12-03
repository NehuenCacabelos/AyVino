import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import WineryLayout from '@/features/winery/components/WineryLayout';
import * as useMyWineryHook from '@/features/winery/hooks/useMyWinery';
import type { WineryResponseDto } from '@/features/winery/types';

let mockRole = 'Winery';

vi.mock('@/features/auth', () => ({
  useAuth: () => ({
    user: {
      username: 'don_alberto',
      email: 'alberto@bodegaelterruno.com',
      role: mockRole,
    },
    logout: vi.fn(),
  }),
}));

const mockWinery: WineryResponseDto = {
  id: 42,
  name: 'Bodega El Terruño',
  description: 'Historia centenaria.',
  locationId: 10,
  foundationYear: 1910,
  website: 'https://elterruno.com.ar',
  userId: 5,
  status: 'Approved',
  registerDate: '2026-01-01',
  logoUrl: 'https://example.supabase.co/storage/v1/object/public/ayvino-media/wineries/logo42.png',
};

describe('WineryLayout Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRole = 'Winery';
  });

  it('muestra estado de carga mientras se sincronizan los datos de bodega', () => {
    vi.spyOn(useMyWineryHook, 'useMyWinery').mockReturnValue({
      winery: null,
      isLoading: true,
      error: null,
      isNotFound: false,
      reload: vi.fn(),
    });

    render(
      <MemoryRouter>
        <WineryLayout />
      </MemoryRouter>
    );

    expect(screen.getByText(/cargando panel de bodega/i)).toBeInTheDocument();
  });

  it('muestra estado 404 informativo cuando la cuenta no tiene bodega asociada', () => {
    vi.spyOn(useMyWineryHook, 'useMyWinery').mockReturnValue({
      winery: null,
      isLoading: false,
      error: null,
      isNotFound: true,
      reload: vi.fn(),
    });

    render(
      <MemoryRouter>
        <WineryLayout />
      </MemoryRouter>
    );

    expect(screen.getByText(/tu cuenta no tiene una bodega asociada/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /registrar mi bodega/i })).toHaveAttribute(
      'href',
      '/bodega/registro'
    );
  });

  it('muestra estado de error cuando falla el servidor y no hay bodega en memoria', () => {
    vi.spyOn(useMyWineryHook, 'useMyWinery').mockReturnValue({
      winery: null,
      isLoading: false,
      error: 'Error 500: Database connection failure',
      isNotFound: false,
      reload: vi.fn(),
    });

    render(
      <MemoryRouter>
        <WineryLayout />
      </MemoryRouter>
    );

    expect(screen.getByText(/no se pudo sincronizar el panel de bodega/i)).toBeInTheDocument();
  });

  it('renderiza el layout completo con WineryNavbar, Outlet hijo y footer editorial legal', () => {
    vi.spyOn(useMyWineryHook, 'useMyWinery').mockReturnValue({
      winery: mockWinery,
      isLoading: false,
      error: null,
      isNotFound: false,
      reload: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/bodega/dashboard']}>
        <Routes>
          <Route path="/bodega" element={<WineryLayout />}>
            <Route path="dashboard" element={<div>Contenido del Panel Hijo</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    // Contenido del hijo en el Outlet
    expect(screen.getByText('Contenido del Panel Hijo')).toBeInTheDocument();

    // Footer editorial institucional
    expect(
      screen.getByText(/beber con moderación · prohibida su venta a menores de 18 años/i)
    ).toBeInTheDocument();
  });

  it('redirige a /admin cuando el usuario tiene rol Admin y no tiene bodega', () => {
    mockRole = 'Admin';
    vi.spyOn(useMyWineryHook, 'useMyWinery').mockReturnValue({
      winery: null,
      isLoading: false,
      error: null,
      isNotFound: true,
      reload: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/bodega/dashboard']}>
        <Routes>
          <Route path="/bodega/dashboard" element={<WineryLayout />} />
          <Route path="/admin" element={<h1>Panel Admin Destino</h1>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Panel Admin Destino')).toBeInTheDocument();
    expect(screen.queryByText(/gestión y supervisión del ecosistema/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /registrar mi bodega/i })).not.toBeInTheDocument();
  });

  it('en /bodega/perfil renderiza el Outlet full-bleed sobre #0b0b0e sin envoltorio max-w-7xl ni pt-24', () => {
    vi.spyOn(useMyWineryHook, 'useMyWinery').mockReturnValue({
      winery: mockWinery,
      isLoading: false,
      error: null,
      isNotFound: false,
      reload: vi.fn(),
    });

    const { container } = render(
      <MemoryRouter initialEntries={['/bodega/perfil']}>
        <Routes>
          <Route path="/bodega" element={<WineryLayout />}>
            <Route path="perfil" element={<div data-testid="profile-child">Perfil Full-Bleed</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId('profile-child')).toBeInTheDocument();
    const rootShell = container.firstElementChild;
    expect(rootShell?.className).toContain('bg-[#0b0b0e]');

    const contentContainer = screen.getByTestId('profile-child').parentElement;
    expect(contentContainer?.className).toContain('pt-16');
    expect(contentContainer?.className).not.toContain('max-w-7xl');
    expect(contentContainer?.className).not.toContain('pt-24');
  });
});
