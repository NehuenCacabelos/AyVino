import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WineryNavbar from '@/features/winery/components/WineryNavbar';
import type { WineryResponseDto } from '@/features/winery/types';

const mockLogout = vi.fn().mockResolvedValue(undefined);
const mockNavigate = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('@/features/auth', () => ({
  useAuth: () => ({
    user: {
      username: 'don_alberto',
      email: 'alberto@bodegaelterruno.com',
      role: 'Winery',
    },
    logout: mockLogout,
  }),
}));

let currentWinery: WineryResponseDto = {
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

vi.mock('@/features/winery/context/WineryContext', () => ({
  useWinery: () => ({
    winery: currentWinery,
    reload: vi.fn(),
    isLoading: false,
    error: null,
    isNotFound: false,
  }),
}));

describe('WineryNavbar Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentWinery = {
      ...currentWinery,
      status: 'Approved',
    };
  });

  const renderComponent = (initialEntries = ['/bodega/dashboard']) =>
    render(
      <MemoryRouter initialEntries={initialEntries}>
        <WineryNavbar />
      </MemoryRouter>
    );

  it('renderiza la marca AyVino. y los 3 enlaces institucionales, sin "Reclamar vinos", "Maridaje" ni "Oficial" con estado Approved', () => {
    renderComponent();

    expect(screen.getByText('AyVino')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^inicio$/i })).toHaveAttribute(
      'href',
      '/bodega/dashboard'
    );
    expect(screen.getByRole('link', { name: /^mi catálogo$/i })).toHaveAttribute(
      'href',
      '/bodega/vinos'
    );
    expect(screen.getByRole('link', { name: /^mi perfil$/i })).toHaveAttribute(
      'href',
      '/bodega/perfil'
    );
    expect(screen.queryByRole('link', { name: /^reclamar vinos$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^maridaje$/i })).not.toBeInTheDocument();

    // En estado Approved, el badge de escritorio ya no debe mostrar "Oficial"
    expect(screen.queryByText('Oficial')).not.toBeInTheDocument();
  });

  it('muestra el badge "En revisión" en desktop cuando la bodega está en estado Pending con tooltip explicativo al hacer hover', async () => {
    currentWinery = { ...currentWinery, status: 'Pending' };
    renderComponent();

    const badge = screen.getByText('En revisión');
    expect(badge).toBeInTheDocument();
    expect(screen.queryByText('Oficial')).not.toBeInTheDocument();

    fireEvent.mouseOver(badge);
    expect(
      await screen.findByText(/Podés editar tu perfil y preparar etiquetas; se publicarán al aprobarse la cuenta\./i)
    ).toBeInTheDocument();
  });

  it('muestra el badge "Rechazada" en desktop cuando la bodega está en estado Rejected', () => {
    currentWinery = { ...currentWinery, status: 'Rejected' };
    renderComponent();

    expect(screen.getByText('Rechazada')).toBeInTheDocument();
    expect(screen.queryByText('Oficial')).not.toBeInTheDocument();
  });

  it('abre el menú desplegable MUI de bodega al hacer clic en el logo, muestra cabecera a /bodega/perfil, estado Aprobada y sin Ver perfil público', async () => {
    renderComponent();

    const menuTrigger = screen.getByRole('button', { name: /abrir menú de bodega/i });
    fireEvent.click(menuTrigger);

    const menu = await screen.findByRole('menu');
    expect(menu).toBeInTheDocument();

    const headerItem = screen.getByRole('menuitem', { name: /bodega el terruño/i });
    expect(headerItem).toHaveAttribute('href', '/bodega/perfil');
    expect(screen.getByText('Aprobada')).toBeInTheDocument();
    expect(screen.getByText('alberto@bodegaelterruno.com')).toBeInTheDocument();

    expect(screen.getByRole('menuitem', { name: /configuración de bodega/i })).toHaveAttribute(
      'href',
      '/bodega/configuracion'
    );
    expect(screen.getByRole('menuitem', { name: /cerrar sesión/i })).toBeInTheDocument();

    // No debe existir "Ver perfil público" ni opciones de usuario
    expect(screen.queryByText(/ver perfil público/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Explorar como usuario')).not.toBeInTheDocument();
  });

  it('muestra el chip "En revisión" en Pending y "Rechazada" en Rejected dentro del desplegable', async () => {
    const { rerender } = render(
      <MemoryRouter initialEntries={['/bodega/dashboard']}>
        <WineryNavbar />
      </MemoryRouter>
    );

    currentWinery = { ...currentWinery, status: 'Pending' };
    rerender(
      <MemoryRouter initialEntries={['/bodega/dashboard']}>
        <WineryNavbar />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /abrir menú de bodega/i }));
    const pendingMenu = await screen.findByRole('menu');
    expect(pendingMenu).toHaveTextContent('En revisión');

    fireEvent.keyDown(pendingMenu, { key: 'Escape' });

    currentWinery = { ...currentWinery, status: 'Rejected' };
    rerender(
      <MemoryRouter initialEntries={['/bodega/dashboard']}>
        <WineryNavbar />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /abrir menú de bodega/i }));
    const rejectedMenu = await screen.findByRole('menu');
    expect(rejectedMenu).toHaveTextContent('Rechazada');
  });

  it('el menú móvil no contiene "Explorar catálogo", "Explorar como usuario", "Ver perfil público", "Reclamar vinos" ni "Maridaje"', async () => {
    renderComponent();

    const mobileToggle = screen.getByRole('button', { name: /abrir navegación móvil/i });
    fireEvent.click(mobileToggle);

    await waitFor(() => {
      expect(screen.getByText('don_alberto · Winery')).toBeInTheDocument();
    });

    expect(screen.queryByText('Explorar catálogo')).not.toBeInTheDocument();
    expect(screen.queryByText('Explorar como usuario')).not.toBeInTheDocument();
    expect(screen.queryByText(/ver perfil público/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^reclamar vinos$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^maridaje$/i })).not.toBeInTheDocument();
  });

  it('ejecuta el cierre de sesión al hacer clic en Cerrar sesión y navega a "/"', async () => {
    renderComponent();

    const menuTrigger = screen.getByRole('button', { name: /abrir menú de bodega/i });
    fireEvent.click(menuTrigger);

    const logoutBtn = await screen.findByRole('menuitem', { name: /cerrar sesión/i });
    fireEvent.click(logoutBtn);

    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
    });
  });

  it('resuelve logoImageId en el botón desplegable y menú cuando logoUrl no está presente', async () => {
    currentWinery = {
      ...currentWinery,
      logoUrl: null,
      logoImageId: 'abc-logo-123',
    };

    renderComponent();

    const triggerImg = screen.getByRole('img', { name: /Logo oficial de Bodega El Terruño/i });
    expect(triggerImg).toHaveAttribute('src', '/api/images/abc-logo-123?variant=logo');
    expect(triggerImg.parentElement?.className).toContain('bg-white');
  });
});
