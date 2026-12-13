import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WineDetailView from '@/features/wines/components/WineDetailView';
import type { EditorialWine } from '@/features/wines/data/editorialWines';

vi.mock('@/features/auth', () => ({
  useAuth: () => ({
    user: { id: 1, username: 'donpedro', role: 'Winery' },
  }),
}));

const sampleWine: EditorialWine = {
  id: '1',
  slug: 'malbec-reserva',
  name: 'Malbec Reserva',
  type: 'Red',
  description: 'Vino de altura mendocino.',
  wineryNameText: 'Bodega Test',
  winery: {
    id: '10',
    name: 'Bodega Test',
    region: 'Luján de Cuyo, Mendoza',
    foundedYear: 1995,
  },
  vintages: [
    {
      id: 'v1',
      wineId: '1',
      year: 2021,
      alcoholContent: '14%',
      servingTemperature: '16°C',
      grapes: [{ variety: 'Malbec', percentage: 100 }],
      agingAdvice: 'Guardar en lugar fresco.',
    },
  ],
  pairings: [],
  reviews: [],
};

describe('WineDetailView embedded prop', () => {
  it('conserva min-h-screen, fondo #0a0a0c, pt-24, sm:pt-28 y py-8 cuando embedded no se pasa o es false', () => {
    const { container } = render(
      <MemoryRouter>
        <WineDetailView wine={sampleWine} />
      </MemoryRouter>
    );

    const mainEl = container.querySelector('main');
    expect(mainEl).not.toBeNull();
    expect(mainEl?.className).toContain('min-h-screen');
    expect(mainEl?.className).toContain('bg-[#0a0a0c]');
    expect(mainEl?.className).toContain('pt-24');
    expect(mainEl?.className).toContain('sm:pt-28');

    const innerContainer = mainEl?.firstElementChild;
    expect(innerContainer?.className).toContain('px-6');
    expect(innerContainer?.className).toContain('py-8');
  });

  it('quita min-h-screen, fondo, pt-24, sm:pt-28 y el padding vertical superior interno cuando embedded es true', () => {
    const { container } = render(
      <MemoryRouter>
        <WineDetailView wine={sampleWine} embedded={true} />
      </MemoryRouter>
    );

    const mainEl = container.querySelector('main');
    expect(mainEl).not.toBeNull();
    expect(mainEl?.className).not.toContain('min-h-screen');
    expect(mainEl?.className).not.toContain('bg-[#0a0a0c]');
    expect(mainEl?.className).not.toContain('pt-24');
    expect(mainEl?.className).not.toContain('sm:pt-28');
    expect(mainEl?.className).toContain('pb-20');

    const innerContainer = mainEl?.firstElementChild;
    expect(innerContainer?.className).toContain('px-6');
    expect(innerContainer?.className).toContain('pb-8');
    expect(innerContainer?.className).not.toContain('py-8');
    expect(innerContainer?.className).not.toContain('pt-');
  });

  it('muestra Calificación, Reseñas de la comunidad y Compartir ficha cuando isNewMode no está activo', () => {
    render(
      <MemoryRouter>
        <WineDetailView wine={sampleWine} />
      </MemoryRouter>
    );

    expect(screen.getByText('Calificación')).toBeInTheDocument();
    expect(screen.getByText('Reseñas de la comunidad')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Compartir ficha/i })).toBeInTheDocument();
  });
});
