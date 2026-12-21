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

  it('renders the compact operational bar without "Accesos Rápidos" and does not query claim candidates when not approved', () => {
    render(
      <MemoryRouter>
        <WineryQuickActions wineryId={5} isApproved={false} />
      </MemoryRouter>
    );

    expect(screen.queryByText('Accesos Rápidos')).not.toBeInTheDocument();
    expect(screen.getByText('Reclamar vinos comunitarios')).toBeInTheDocument();
    expect(wineryApi.getClaimCandidates).not.toHaveBeenCalled();

    const claimLink = screen.getByRole('link', { name: /Reclamar vinos comunitarios/i });
    expect(claimLink).toHaveAttribute('href', '/bodega/reclamar');
  });

  it('queries claim candidates when approved and displays discrete count when > 0', async () => {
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

    await waitFor(() => {
      expect(wineryApi.getClaimCandidates).toHaveBeenCalledWith(42);
    });

    const claimLink = await screen.findByRole('link', {
      name: 'Reclamar vinos comunitarios, 3 para revisar',
    });
    expect(claimLink).toHaveAttribute('href', '/bodega/reclamar');
    expect(claimLink).toHaveTextContent('Revisar →');
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('hides pending wines indicator when incompleteCount is 0 or omitted', () => {
    const { rerender } = render(
      <MemoryRouter>
        <WineryQuickActions wineryId={42} isApproved={true} />
      </MemoryRouter>
    );

    expect(screen.queryByText(/datos pendientes/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Completar/i)).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <WineryQuickActions wineryId={42} isApproved={true} incompleteCount={0} />
      </MemoryRouter>
    );

    expect(screen.queryByText(/datos pendientes/i)).not.toBeInTheDocument();
  });

  it('shows discrete pending wines indicator and "Completar →" link when incompleteCount > 0', () => {
    const { rerender } = render(
      <MemoryRouter>
        <WineryQuickActions wineryId={42} isApproved={true} incompleteCount={4} />
      </MemoryRouter>
    );

    const pendingLink = screen.getByRole('link', {
      name: 'Vinos con datos pendientes, 4 para completar',
    });
    expect(pendingLink).toHaveAttribute('href', '/bodega/vinos?datos=incompletos');
    expect(pendingLink).toHaveTextContent('Completar →');
    expect(screen.getByText('4 vinos con datos pendientes')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <WineryQuickActions wineryId={42} isApproved={true} incompleteCount={1} />
      </MemoryRouter>
    );

    expect(screen.getByText(/vino con datos pendientes/)).toBeInTheDocument();
  });
});
