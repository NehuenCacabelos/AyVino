import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import QuickActions from '@/features/dashboard/components/QuickActions';
import DashboardWineCard from '@/features/dashboard/components/DashboardWineCard';
import WineryBlock from '@/features/dashboard/components/WineryBlock';
import type { DashboardWine } from '@/types/wine';

describe('Bloque U2: QuickActions (MUI TextField minimalista) y enlaces de cards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza TextField de MUI con placeholder limpio, autoComplete="off", sin selectores ni popover', () => {
    render(
      <MemoryRouter>
        <QuickActions />
      </MemoryRouter>,
    );

    const input = screen.getByPlaceholderText('Buscar por vino, bodega, cepa, región o año...');
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('autocomplete', 'off');
    expect(screen.queryByPlaceholderText(/maridaje/i)).not.toBeInTheDocument();

    // Sin selectores de Varietal, Región ni Bodega en la barra del Hero
    expect(screen.queryByRole('button', { name: /varietal/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /región/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /bodega/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /limpiar búsqueda/i })).not.toBeInTheDocument();
  });

  it('emite onSearch en tiempo real, muestra botón Limpiar solo con texto y no abre ningún popover', () => {
    const onSearch = vi.fn();

    render(
      <MemoryRouter>
        <QuickActions onSearch={onSearch} />
      </MemoryRouter>,
    );

    const input = screen.getByPlaceholderText('Buscar por vino, bodega, cepa, región o año...');
    fireEvent.change(input, { target: { value: 'Catena' } });

    expect(onSearch).toHaveBeenCalledWith('Catena');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    const clearBtn = screen.getByRole('button', { name: /limpiar búsqueda/i });
    expect(clearBtn).toBeInTheDocument();

    fireEvent.click(clearBtn);
    expect(onSearch).toHaveBeenLastCalledWith('');
    expect(input).toHaveValue('');
    expect(screen.queryByRole('button', { name: /limpiar búsqueda/i })).not.toBeInTheDocument();
  });

  it('al enviar el formulario evita recarga y ejecuta onSubmit/onSearch con el texto actual', () => {
    const onSearch = vi.fn();
    const onSubmit = vi.fn();

    render(
      <MemoryRouter>
        <QuickActions onSearch={onSearch} onSubmit={onSubmit} />
      </MemoryRouter>,
    );

    const input = screen.getByPlaceholderText('Buscar por vino, bodega, cepa, región o año...');
    fireEvent.change(input, { target: { value: 'Malbec' } });
    fireEvent.submit(input.closest('form')!);

    expect(onSubmit).toHaveBeenCalledWith('Malbec');
    expect(onSearch).toHaveBeenLastCalledWith('Malbec');
  });

  it('enlaces de cards en DashboardWineCard y WineryBlock llevan a /vinos/{id} numérico', () => {
    const sampleWine: DashboardWine = {
      id: '88',
      name: 'Gran Enemigo Gualtallary',
      winery: 'El Enemigo',
      region: 'Gualtallary, Mendoza',
      varietal: 'Cabernet Franc',
      vintage: 2018,
      rating: 98,
      bottle: 'red-black',
    };

    const { unmount } = render(
      <MemoryRouter>
        <DashboardWineCard wine={sampleWine} />
      </MemoryRouter>,
    );

    const cardLink = screen.getByRole('link');
    expect(cardLink).toHaveAttribute('href', '/vinos/88');
    unmount();

    render(
      <MemoryRouter>
        <WineryBlock
          name="El Enemigo"
          region="Mendoza"
          initials="EE"
          total={1}
          wines={[sampleWine]}
        />
      </MemoryRouter>,
    );

    const wineLinks = screen.getAllByRole('link', { name: /gran enemigo gualtallary/i });
    expect(wineLinks[0]).toHaveAttribute('href', '/vinos/88');
  });
});
