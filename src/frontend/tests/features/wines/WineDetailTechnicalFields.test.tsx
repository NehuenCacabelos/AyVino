import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import WineryNewWinePage from '@/pages/WineryNewWinePage';
import WineryWineDetailPage from '@/pages/WineryWineDetailPage';
import * as wineryModule from '@/features/winery';
import * as wineApi from '@/features/winery/api/wineApi';
import * as wineryApi from '@/features/winery/api/wineryApi';
import * as pairingsApi from '@/features/winery/api/wineryWinePairingsApi';
import * as grapeApi from '@/features/winery/api/grapeApi';
import * as reviewsApi from '@/features/wines/api/reviewsApi';
import type {
  UseMyWineryReturn,
  WineResponseDto,
  WineVintageResponseDto,
  WineryResponseDto,
} from '@/features/winery';

vi.mock('@/features/auth', () => ({
  useAuth: () => ({
    user: { id: 1, username: 'donpedro', role: 'Winery' },
  }),
}));

vi.mock('@/features/winery', async (importOriginal) => {
  const actual = await importOriginal<typeof wineryModule>();
  return {
    ...actual,
    useWinery: vi.fn(),
  };
});

vi.mock('@/features/winery/api/wineApi');
vi.mock('@/features/winery/api/wineryApi');
vi.mock('@/features/winery/api/wineryWinePairingsApi');
vi.mock('@/features/winery/api/grapeApi');
vi.mock('@/features/winery/api/imageApi');
vi.mock('@/features/wines/api/reviewsApi');

describe('Bloque 4 - Campos técnicos estructurados (Graduación, Servicio y Guarda)', () => {
  const mockMyWinery: WineryResponseDto = {
    id: 10,
    name: 'Bodega Bianchi',
    description: 'Tradición sanrafaelina.',
    locationId: 1,
    foundationYear: 1928,
    website: 'https://bodegasbianchi.com.ar',
    userId: 1,
    status: 'Approved',
    registerDate: new Date('2020-01-01'),
    location: { stateName: 'Mendoza', regionName: 'San Rafael' },
  };

  const mockUseWineryReturn: UseMyWineryReturn = {
    winery: mockMyWinery,
    isLoading: false,
    error: null,
    isNotFound: false,
    isPending: false,
    isApproved: true,
    isRejected: false,
    reload: vi.fn().mockResolvedValue(undefined),
    updateLocalWinery: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(wineryModule.useWinery).mockReturnValue(mockUseWineryReturn);
    vi.mocked(grapeApi.getGrapes).mockResolvedValue([
      { id: 1, name: 'Malbec', colorType: 'Red' },
    ]);
    vi.mocked(pairingsApi.getPairingsCatalog).mockResolvedValue([]);
    vi.mocked(pairingsApi.getWinePairings).mockResolvedValue([]);
    vi.mocked(wineryApi.getWineryById).mockResolvedValue(mockMyWinery);
    vi.mocked(reviewsApi.getWineReviews).mockResolvedValue([]);
    vi.mocked(wineApi.createWine).mockResolvedValue({
      id: 105,
      name: 'Vino Test',
      description: null,
      wineType: 'Red',
      locationId: 1,
      wineryId: 10,
      wineryNameText: 'Bodega Bianchi',
      sourceType: 'Official',
      duplicateOfWineId: null,
      averageRating: 0,
      reviewCount: 0,
    });
    vi.mocked(wineApi.getWineVintages).mockResolvedValue([]);
  });

  const renderNewWine = () =>
    render(
      <MemoryRouter initialEntries={['/bodega/vinos/nuevo']}>
        <Routes>
          <Route path="/bodega/vinos/nuevo" element={<WineryNewWinePage />} />
          <Route path="/bodega/vinos/:wineId" element={<div>Detalle Vino Creado</div>} />
        </Routes>
      </MemoryRouter>
    );

  it('sugiere temperatura al elegir tipo de vino y al editar pasa a override sin pisarse si cambia el tipo', () => {
    renderNewWine();

    const typeSelect = screen.getByLabelText(/Seleccionar tipo de vino/i);
    fireEvent.change(typeSelect, { target: { value: 'Red' } });

    const minInput = screen.getByLabelText(/Temperatura mínima de servicio/i);
    const maxInput = screen.getByLabelText(/Temperatura máxima de servicio/i);

    expect(minInput).toHaveValue('16');
    expect(maxInput).toHaveValue('18');
    expect(screen.getByText('Sugerido según el tipo de vino. Podés modificarlo.')).toBeInTheDocument();

    // Cambiar tipo sin editar actualiza sugerencia
    fireEvent.change(typeSelect, { target: { value: 'Sparkling' } });
    expect(minInput).toHaveValue('6');
    expect(maxInput).toHaveValue('8');

    // Editar pasa a override y oculta leyenda de sugerencia
    fireEvent.change(minInput, { target: { value: '7' } });
    expect(screen.queryByText('Sugerido según el tipo de vino. Podés modificarlo.')).not.toBeInTheDocument();

    // Cambiar tipo con override NO pisa el valor editado
    fireEvent.change(typeSelect, { target: { value: 'Red' } });
    expect(minInput).toHaveValue('7');
    expect(maxInput).toHaveValue('8');
  });

  it('muestra error cuando Máx < Mín y bloquea la publicación', async () => {
    renderNewWine();

    fireEvent.change(screen.getByPlaceholderText('Ej.: Gran Reserva Malbec'), {
      target: { value: 'Vino Inválido' },
    });
    fireEvent.change(screen.getByLabelText(/Seleccionar tipo de vino/i), {
      target: { value: 'Red' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej.: 2020'), {
      target: { value: '2022' },
    });

    const minInput = screen.getByLabelText(/Temperatura mínima de servicio/i);
    const maxInput = screen.getByLabelText(/Temperatura máxima de servicio/i);
    fireEvent.change(minInput, { target: { value: '18' } });
    fireEvent.change(maxInput, { target: { value: '14' } });

    expect(screen.getByText('Máx. no puede ser menor que Mín.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Publicar etiqueta/i }));

    await waitFor(() => {
      expect(wineApi.createWine).not.toHaveBeenCalled();
    });
  });

  it('arma guarda canónica "10 años" e incluye servingTemperatureMax en el payload', async () => {
    renderNewWine();

    fireEvent.change(screen.getByPlaceholderText('Ej.: Gran Reserva Malbec'), {
      target: { value: 'Malbec de Altura' },
    });
    fireEvent.change(screen.getByLabelText(/Seleccionar tipo de vino/i), {
      target: { value: 'Red' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej.: 2020'), {
      target: { value: '2022' },
    });
    const searchInput1 = screen.getByRole('combobox', { name: /Buscar uva/i });
    fireEvent.focus(searchInput1);
    fireEvent.click(await screen.findByRole('option', { name: /Malbec/i }));
    fireEvent.change(screen.getByLabelText(/Graduación alcohólica/i), {
      target: { value: '14,5' },
    });
    fireEvent.change(screen.getByLabelText(/Tiempo de guarda/i), {
      target: { value: '10' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Publicar etiqueta/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Publicar igual/i }));

    await waitFor(() => {
      expect(wineApi.createWine).toHaveBeenCalledWith(
        expect.objectContaining({
          firstVintage: expect.objectContaining({
            year: 2022,
            alcoholContent: 14.5,
            servingTemperature: 16,
            servingTemperatureMax: 18,
            agingAdvice: '10 años',
          }),
        })
      );
    });
  });

  it('arma guarda canónica "1 mes" y omite servingTemperatureMax cuando Máx queda vacío', async () => {
    renderNewWine();

    fireEvent.change(screen.getByPlaceholderText('Ej.: Gran Reserva Malbec'), {
      target: { value: 'Torrontés Joven' },
    });
    fireEvent.change(screen.getByLabelText(/Seleccionar tipo de vino/i), {
      target: { value: 'White' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej.: 2020'), {
      target: { value: '2025' },
    });
    const searchInput2 = screen.getByRole('combobox', { name: /Buscar uva/i });
    fireEvent.focus(searchInput2);
    fireEvent.click(await screen.findByRole('option', { name: /Malbec/i }));
    fireEvent.change(screen.getByLabelText(/Temperatura máxima de servicio/i), {
      target: { value: '' },
    });
    fireEvent.change(screen.getByLabelText(/Tiempo de guarda/i), {
      target: { value: '1' },
    });

    const unitSelect = screen.getByLabelText(/Unidad de guarda/i);
    fireEvent.mouseDown(unitSelect);
    const monthsOption = await screen.findByRole('option', { name: 'Meses' });
    fireEvent.click(monthsOption);

    fireEvent.click(screen.getByRole('button', { name: /Publicar etiqueta/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Publicar igual/i }));

    await waitFor(() => {
      expect(wineApi.createWine).toHaveBeenCalledWith(
        expect.objectContaining({
          firstVintage: expect.objectContaining({
            year: 2025,
            servingTemperature: 8,
            agingAdvice: '1 mes',
          }),
        })
      );
      const arg = vi.mocked(wineApi.createWine).mock.calls[0][0];
      expect(arg.firstVintage).not.toHaveProperty('servingTemperatureMax');
    });
  });

  it('en edición conserva texto libre anterior de guarda si no se carga valor nuevo', async () => {
    const ownerWine: WineResponseDto = {
      id: 101,
      wineryId: 10,
      wineryNameText: 'Bodega Bianchi',
      name: 'Enzo Bianchi',
      description: 'Vino ícono.',
      wineType: 'Red',
      locationId: 1,
      sourceType: 'Official',
      duplicateOfWineId: null,
      averageRating: 4.8,
      reviewCount: 10,
    };
    const ownerVintages: WineVintageResponseDto[] = [
      {
        id: 201,
        wineId: 101,
        year: 2020,
        alcoholContent: 14.5,
        servingTemperature: 16,
        servingTemperatureMax: 18,
        agingAdvice: 'Conservar en lugar oscuro hasta 2035.',
        imageId: null,
        approvalStatus: 'Approved',
        uploadedByUserId: 1,
        registerDate: '2026-01-10T10:00:00Z',
        averageRating: 4.8,
        reviewCount: 10,
        grapes: [],
      },
    ];
    vi.mocked(wineApi.getWineById).mockResolvedValue(ownerWine);
    vi.mocked(wineApi.getWineVintages).mockResolvedValue(ownerVintages);
    vi.mocked(wineApi.updateWineVintage).mockResolvedValue(ownerVintages[0]);

    render(
      <MemoryRouter initialEntries={['/bodega/vinos/101']}>
        <Routes>
          <Route path="/bodega/vinos/:wineId" element={<WineryWineDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    const editBtn = await screen.findByRole('button', { name: /Editar vino/i });
    fireEvent.click(editBtn);

    expect(
      await screen.findByText('Texto anterior: Conservar en lugar oscuro hasta 2035.')
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Tiempo de guarda/i)).toHaveValue('');

    fireEvent.click(screen.getByRole('button', { name: /Guardar edición/i }));

    await waitFor(() => {
      expect(wineApi.updateWineVintage).toHaveBeenCalledWith(
        101,
        201,
        expect.objectContaining({
          alcoholContent: 14.5,
          servingTemperature: 16,
          servingTemperatureMax: 18,
          agingAdvice: 'Conservar en lugar oscuro hasta 2035.',
        })
      );
    });
  });

  it('renderiza Graduación, Servicio y Guarda en la misma fila con sus anchos fijos definidos', () => {
    renderNewWine();

    const row = screen.getByTestId('technical-fields-row');
    expect(row).toBeInTheDocument();

    const alcoholInput = screen.getByLabelText(/Graduación alcohólica/i);
    const minInput = screen.getByLabelText(/Temperatura mínima de servicio/i);
    const maxInput = screen.getByLabelText(/Temperatura máxima de servicio/i);
    const agingAmountInput = screen.getByLabelText(/Tiempo de guarda/i);
    const agingUnitInput = screen.getByLabelText(/Unidad de guarda/i);

    expect(row).toContainElement(alcoholInput);
    expect(row).toContainElement(minInput);
    expect(row).toContainElement(maxInput);
    expect(row).toContainElement(agingAmountInput);
    expect(row).toContainElement(agingUnitInput);

    // Verificar anchos aplicados por MUI sx en JSDOM
    const alcoholFieldRoot = alcoholInput.closest('.MuiTextField-root') as HTMLElement;
    const minFieldRoot = minInput.closest('.MuiTextField-root') as HTMLElement;
    const maxFieldRoot = maxInput.closest('.MuiTextField-root') as HTMLElement;
    const agingFieldRoot = agingAmountInput.closest('.MuiTextField-root') as HTMLElement;
    const agingSelectRoot = agingUnitInput.closest('.MuiInputBase-root') as HTMLElement;

    expect(getComputedStyle(alcoholFieldRoot).width).toBe('110px');
    expect(getComputedStyle(minFieldRoot).width).toBe('80px');
    expect(getComputedStyle(maxFieldRoot).width).toBe('80px');
    expect(getComputedStyle(agingFieldRoot).width).toBe('80px');
    expect(getComputedStyle(agingSelectRoot).width).toBe('110px');
  });
});
