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
});
