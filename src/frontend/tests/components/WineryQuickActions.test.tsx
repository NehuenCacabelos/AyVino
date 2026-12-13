import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WineryQuickActions from '@/features/winery/components/WineryQuickActions';
import * as wineryApi from '@/features/winery/api';

vi.mock('@/features/winery/api', async (importOriginal) => {
  const actual = await importOriginal<typeof wineryApi>();
  return {
    ...actual,
    getClaimCandidates: vi.fn().mockResolvedValue([]),
  };
});

describe('WineryQuickActions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(wineryApi.getClaimCandidates).mockResolvedValue([]);
  });

  it('renders operational quick actions and shows public profile as pending when winery is not approved without querying claim candidates', () => {
    render(
      <MemoryRouter>
        <WineryQuickActions wineryId={5} isApproved={false} />
      </MemoryRouter>
    );

    expect(screen.getByText('Accesos Rápidos')).toBeInTheDocument();
    expect(screen.getByText('Publicar etiqueta')).toBeInTheDocument();
    expect(screen.getByText('Reclamar vinos comunitarios')).toBeInTheDocument();
    // La card "Editar perfil de bodega" fue eliminada según spec 2.2
    expect(screen.queryByText('Editar perfil de bodega')).not.toBeInTheDocument();
    expect(screen.getByText('Perfil público (en revisión)')).toBeInTheDocument();
    expect(screen.getByText('Disponible al aprobar')).toBeInTheDocument();
    expect(wineryApi.getClaimCandidates).not.toHaveBeenCalled();
    expect(screen.queryByText(/para revisar/i)).not.toBeInTheDocument();

    // Must NOT contain explore catalog general button nor links to /catalogo
    expect(screen.queryByText('Explorar catálogo general')).not.toBeInTheDocument();

    const links = screen.getAllByRole('link');
    expect(links.some((l) => l.getAttribute('href') === '/bodega/vinos/nuevo')).toBe(true);
    expect(links.some((l) => l.getAttribute('href') === '/bodega/reclamar')).toBe(true);
    expect(links.some((l) => l.getAttribute('href') === '/catalogo')).toBe(false);
  });

  it('renders "Ver perfil público" pointing to /bodegas/:id when approved and keeps "Ingresar" with 0 candidates', async () => {
    render(
      <MemoryRouter>
        <WineryQuickActions wineryId={42} isApproved={true} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(wineryApi.getClaimCandidates).toHaveBeenCalledWith(42);
    });

    expect(screen.getByText('Ver perfil público')).toBeInTheDocument();
    expect(screen.queryByText(/para revisar/i)).not.toBeInTheDocument();
    expect(screen.getAllByText('Ingresar')).toHaveLength(3);
    const links = screen.getAllByRole('link');
    expect(links.some((l) => l.getAttribute('href') === '/bodegas/42')).toBe(true);
  });

  it('muestra badge y "{N} para revisar" con aria-label cuando hay candidatos para reclamar', async () => {
    vi.mocked(wineryApi.getClaimCandidates).mockResolvedValueOnce([
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ] as never);

    render(
      <MemoryRouter>
        <WineryQuickActions wineryId={42} isApproved={true} />
      </MemoryRouter>
    );

<<<<<<< HEAD
    const claimLink = await screen.findByRole('link', {
      name: 'Reclamar vinos comunitarios, 3 para revisar',
    });
    expect(claimLink).toHaveAttribute('href', '/bodega/reclamar');
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('3 para revisar')).toBeInTheDocument();
  });

  it('usa singular "1 para revisar" cuando hay un solo candidato', async () => {
    vi.mocked(wineryApi.getClaimCandidates).mockResolvedValueOnce([{ id: 1 }] as never);

    render(
      <MemoryRouter>
        <WineryQuickActions wineryId={42} isApproved={true} />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('link', {
        name: 'Reclamar vinos comunitarios, 1 para revisar',
      })
    ).toBeInTheDocument();
    expect(screen.getByText('1 para revisar')).toBeInTheDocument();
  });

  it('oculta la card "Vinos con datos pendientes" cuando incompleteCount es 0 o no se pasa', () => {
    const { container, rerender } = render(
      <MemoryRouter>
        <WineryQuickActions wineryId={42} isApproved={true} />
      </MemoryRouter>
    );

    expect(screen.queryByText('Vinos con datos pendientes')).not.toBeInTheDocument();
    expect(screen.queryByText(/para completar/i)).not.toBeInTheDocument();
    expect(container.querySelector('.grid')?.className).toContain('md:grid-cols-3');

    rerender(
      <MemoryRouter>
        <WineryQuickActions wineryId={42} isApproved={true} incompleteCount={0} />
      </MemoryRouter>
    );

    expect(screen.queryByText('Vinos con datos pendientes')).not.toBeInTheDocument();
    expect(container.querySelector('.grid')?.className).toContain('md:grid-cols-3');
  });

  it('muestra la 4ta card "Vinos con datos pendientes" con badge, enlace y "{n} para completar" cuando incompleteCount > 0', () => {
    const { container, rerender } = render(
      <MemoryRouter>
        <WineryQuickActions wineryId={42} isApproved={true} incompleteCount={4} />
      </MemoryRouter>
    );

    const pendingLink = screen.getByRole('link', {
      name: 'Vinos con datos pendientes, 4 para completar',
    });
    expect(pendingLink).toHaveAttribute('href', '/bodega/vinos?datos=incompletos');
    expect(screen.getByText('Vinos con datos pendientes')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('4 para completar')).toBeInTheDocument();

    const gridEl = container.querySelector('.grid');
    expect(gridEl?.className).toContain('md:grid-cols-2');
    expect(gridEl?.className).toContain('lg:grid-cols-4');

    rerender(
      <MemoryRouter>
        <WineryQuickActions wineryId={42} isApproved={true} incompleteCount={1} />
      </MemoryRouter>
    );
    expect(
      screen.getByRole('link', {
        name: 'Vinos con datos pendientes, 1 para completar',
      })
    ).toBeInTheDocument();
    expect(screen.getByText('1 para completar')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <WineryQuickActions wineryId={42} isApproved={true} incompleteCount={150} />
      </MemoryRouter>
    );
    expect(screen.getByText('99+')).toBeInTheDocument();
    expect(screen.getByText('150 para completar')).toBeInTheDocument();
  });

  it('does not render "Operaciones de Cava" and highlights only "Publicar etiqueta"', () => {
    render(
      <MemoryRouter>
        <WineryQuickActions wineryId={42} isApproved={true} />
      </MemoryRouter>
    );

    expect(screen.queryByText('Operaciones de Cava')).not.toBeInTheDocument();

    const publishLink = screen.getByRole('link', { name: /Publicar etiqueta/i });
    const claimLink = screen.getByRole('link', { name: /Reclamar vinos comunitarios/i });
    const profileLink = screen.getByRole('link', { name: /Ver perfil público/i });

    expect(publishLink).toHaveClass('bg-[#1a1114]', 'border-rose-900/40', 'hover:border-rose-700/50');
    expect(claimLink).toHaveClass('bg-[#121015]', 'border-white/10', 'hover:border-white/20');
    expect(claimLink).not.toHaveClass('bg-[#1a1114]', 'border-rose-900/40');
    expect(profileLink).toHaveClass('bg-[#121015]', 'border-white/10', 'hover:border-white/20');
    expect(profileLink).not.toHaveClass('bg-[#1a1114]', 'border-rose-900/40');
  });
});
