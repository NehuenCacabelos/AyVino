import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import QuickAddBottleModal from '@/features/cava/components/QuickAddBottleModal';
import apiClient from '@/services/apiClient';

vi.mock('@/services/apiClient', () => {
  const client = {
    get: vi.fn(),
    post: vi.fn(),
  };
  return {
    default: client,
    apiClient: client,
  };
});

vi.mock('@/features/cava/utils/grapesCatalogCache', () => ({
  getCachedGrapes: vi.fn().mockResolvedValue([
    { id: 1, name: 'Malbec' },
    { id: 2, name: 'Cabernet Sauvignon' },
  ]),
}));

describe('QuickAddBottleModal — Modal simplificado con calificación opcional', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] });
    vi.mocked(apiClient.post).mockResolvedValue({
      data: { cellarItemId: 1, wineId: 42, wineVintageId: 99 },
    });
  });

  it('cuando recibe initialWine, oculta campos redundantes del vino y permite elegir cantidad y calificar opcionalmente', async () => {
    const onAddBottleSpy = vi.fn().mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <QuickAddBottleModal
          isOpen={true}
          onClose={vi.fn()}
          onAddBottle={onAddBottleSpy}
          initialWine={{
            id: '42',
            name: 'Catena Zapata Malbec Argentino',
            winery: 'Bodega Catena Zapata',
            region: 'Mendoza, Argentina',
            varietal: 'Malbec',
            vintage: '2020',
            rating: 4.8,
            bottle: 'bordeaux',
          }}
        />
      </MemoryRouter>,
    );

    // Resumen visible, sin "Cambiar vino" ni campos redundantes del vino
    expect(screen.getByText('Catena Zapata Malbec Argentino')).toBeInTheDocument();
    expect(screen.getByText('Bodega Catena Zapata · Mendoza, Argentina')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Cambiar vino/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: /Nombre de la etiqueta/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Bodega productora/i)).not.toBeInTheDocument();

    // Cantidad + calificación opcional presentes
    const increaseBtn = screen.getByRole('button', { name: /Aumentar cantidad de botellas/i });
    fireEvent.click(increaseBtn);
    fireEvent.click(increaseBtn);

    const toggleReviewBtn = screen.getByRole('button', { name: /Calificar y comentar \(opcional\)/i });
    expect(screen.queryByLabelText(/Comentario de cata \(opcional\)/i)).not.toBeInTheDocument();
    fireEvent.click(toggleReviewBtn);

    const fourStars = screen.getByRole('radio', { name: '4 Stars' });
    fireEvent.click(fourStars);

    const commentInput = screen.getByLabelText(/Comentario de cata \(opcional\)/i);
    fireEvent.change(commentInput, { target: { value: 'Excelente estructura' } });

    const submitBtn = screen.getByRole('button', { name: /Guardar en mi cava/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/cellars/me/quick-add',
        expect.objectContaining({ matchedWineId: 42, quantity: 3 }),
      );
      expect(apiClient.post).toHaveBeenCalledWith('/reviews', {
        wineVintageId: 99,
        rating: 4,
        comment: 'Excelente estructura',
      });
      expect(onAddBottleSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          matchedWineId: 42,
          name: 'Catena Zapata Malbec Argentino',
          units: 3,
        }),
      );
    });
  });

  it('cuando NO recibe initialWine (flujo manual desde cava), mantiene el formulario completo y "Cambiar vino"', async () => {
    vi.mocked(apiClient.get).mockImplementation((url) => {
      if (url === '/wines/search') {
        return Promise.resolve({
          data: [
            {
              id: 42,
              name: 'Catena Zapata Malbec Argentino',
              wineryName: 'Bodega Catena Zapata',
              grapeName: 'Malbec',
              regionName: 'Mendoza, Argentina',
              wineType: 'Red',
            },
          ],
        });
      }
      return Promise.resolve({ data: [] });
    });

    render(
      <MemoryRouter>
        <QuickAddBottleModal isOpen={true} onClose={vi.fn()} onAddBottle={vi.fn()} />
      </MemoryRouter>,
    );

    const nameInput = screen.getByRole('combobox', { name: /Nombre de la etiqueta/i });
    fireEvent.change(nameInput, { target: { value: 'Catena' } });

    const option = await screen.findByRole('option', {
      name: /Catena Zapata Malbec Argentino/i,
    });
    fireEvent.click(option);

    expect(screen.getByRole('button', { name: /Cambiar vino/i })).toBeInTheDocument();
  });
});
