import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WineryBlock from '@/features/dashboard/components/WineryBlock';
import type { DashboardWine } from '@/types/wine';

const mockWines: DashboardWine[] = [
  {
    id: '101',
    wineryId: 42,
    wineryLogoImageId: 'logo-uuid-42',
    name: 'Gran Reserva Malbec',
    winery: 'Bodega Catena Zapata',
    region: 'Mendoza, Argentina',
    varietal: 'Malbec',
    vintage: '2020',
    rating: 4.8,
    bottle: 'bordeaux',
  },
];

describe('Bloque U8 - Dashboard Enlace al Catálogo de la Bodega', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('8.1 WineryBlock - Enlace al catálogo de la bodega', () => {
    it('con wineryId: lleva a /bodegas/{wineryId}/catalogo', () => {
      const { container } = render(
        <MemoryRouter>
          <WineryBlock
            wineryId={42}
            name="Bodega Catena Zapata"
            region="Mendoza, Argentina"
            initials="CZ"
            total={5}
            wines={mockWines}
          />
        </MemoryRouter>,
      );

      const header = container.querySelector('header');
      expect(header).toBeInTheDocument();

      const catalogLink = within(header!).getByRole('link', { name: /Ver catálogo completo \(5\)/i });
      expect(catalogLink).toBeInTheDocument();
      expect(catalogLink).toHaveAttribute('href', '/bodegas/42/catalogo');
    });

    it('sin wineryId: NO muestra el enlace "Ver catálogo completo"', () => {
      const { container } = render(
        <MemoryRouter>
          <WineryBlock
            name="Vino Comunitario Casero"
            region="Valle de Uco"
            initials="VC"
            total={1}
            wines={[
              {
                id: '999',
                name: 'Casero 2021',
                winery: 'Vino Comunitario Casero',
                region: 'Valle de Uco',
                varietal: 'Criolla',
                vintage: '2021',
                rating: 4.0,
                bottle: 'burgundy',
              },
            ]}
          />
        </MemoryRouter>,
      );

      const header = container.querySelector('header');
      expect(header).toBeInTheDocument();

      const catalogLink = within(header!).queryByRole('link', { name: /Ver catálogo completo/i });
      expect(catalogLink).toBeNull();
    });
  });
});
