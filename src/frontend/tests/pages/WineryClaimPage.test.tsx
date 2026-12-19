import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WineryClaimPage from '@/pages/WineryClaimPage';
import * as wineryModule from '@/features/winery';
import * as grapeApi from '@/features/winery/api/grapeApi';
import type {
  WineResponseDto,
  WineVintageResponseDto,
  UseMyWineryReturn,
} from '@/features/winery';

vi.mock('@/features/winery', async (importOriginal) => {
  const actual = await importOriginal<typeof wineryModule>();
  return {
    ...actual,
    useWinery: vi.fn(),
    getClaimCandidates: vi.fn(),
    getClaimVintageCandidates: vi.fn(),
    claimWines: vi.fn(),
    changeWineVintageStatus: vi.fn(),
    getWineVintages: vi.fn(),
  };
});

vi.mock('@/features/winery/api/grapeApi', () => ({
  getGrapes: vi.fn(),
}));

describe('WineryClaimPage', () => {
  const mockApprovedWinery = {
    id: 10,
    name: 'Bodega Trapiche',
    locationId: 1,
    status: 'Approved' as const,
    registerDate: '2026-01-01',
    description: null,
    foundationYear: null,
    website: null,
    userId: 1,
  };

  const mockPendingWinery = {
    ...mockApprovedWinery,
    status: 'Pending' as const,
  };

  const createMockUseWinery = (
    winery: typeof mockApprovedWinery | typeof mockPendingWinery,
  ): UseMyWineryReturn => ({
    winery,
    isLoading: false,
    error: null,
    isNotFound: false,
    isPending: winery.status === 'Pending',
    isApproved: winery.status === 'Approved',
    isRejected: false,
    reload: vi.fn().mockResolvedValue(undefined),
    updateLocalWinery: vi.fn(),
  });

  const mockCandidates: WineResponseDto[] = [
    {
      id: 201,
      name: 'Trapiche Medalla Malbec',
      wineryId: null,
      wineryNameText: 'Trapiche',
      description: 'Cargado por usuario sommelier con crianza en roble francés',
      wineType: 'Red',
      locationId: 1,
      sourceType: 'Community',
      duplicateOfWineId: null,
      averageRating: 4.6,
      reviewCount: 15,
    },
    {
      id: 202,
      name: 'Trapiche Puro Malbec',
      wineryId: null,
      wineryNameText: 'Bodega Trapiche',
      description: 'Sin madera',
      wineType: 'Red',
      locationId: 1,
      sourceType: 'Community',
      duplicateOfWineId: null,
      averageRating: 4.2,
      reviewCount: 8,
    },
    {
      id: 203,
      name: 'Trapiche Chardonnay Ánfora',
      wineryId: null,
      wineryNameText: 'Bodega Trapiche',
      description: 'Blanco fresco de altura sin paso por barrica',
      wineType: 'White',
      locationId: 1,
      sourceType: 'Community',
      duplicateOfWineId: null,
      averageRating: null,
      reviewCount: 0,
    },
  ];

  const mockVintages201: WineVintageResponseDto[] = [
    {
      id: 301,
      wineId: 201,
      year: 2019,
      alcoholContent: 14.0,
      servingTemperature: 16,
      agingAdvice: null,
      imageId: null,
      imageUrl: null,
      approvalStatus: 'Approved',
      uploadedByUserId: 5,
      registerDate: '2025-01-01T00:00:00Z',
      averageRating: 4.5,
      reviewCount: 5,
      grapes: [{ grapeId: 1, percentage: 100 }],
    },
    {
      id: 302,
      wineId: 201,
      year: 2021,
      alcoholContent: 14.5,
      servingTemperature: 17,
      agingAdvice: null,
      imageId: 'img-2021',
      imageUrl: null,
      approvalStatus: 'Approved',
      uploadedByUserId: 5,
      registerDate: '2025-06-01T00:00:00Z',
      averageRating: 4.7,
      reviewCount: 10,
      grapes: [
        { grapeId: 1, percentage: 70 },
        { grapeId: 2, percentage: 30 },
      ],
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(grapeApi.getGrapes).mockResolvedValue([
      { id: 1, name: 'Malbec', colorType: 'Red' },
      { id: 2, name: 'Cabernet Franc', colorType: 'Red' },
    ]);
  });

  it('renders warning banner and disabled actions when winery is pending', () => {
    vi.mocked(wineryModule.useWinery).mockReturnValue(createMockUseWinery(mockPendingWinery));

    render(
      <MemoryRouter>
        <WineryClaimPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Función disponible al certificar tu cuenta')).toBeInTheDocument();
  });

  it('renders candidate bottles and handles selection and claim submission when approved', async () => {
    vi.mocked(wineryModule.useWinery).mockReturnValue(createMockUseWinery(mockApprovedWinery));
    vi.mocked(wineryModule.getClaimCandidates).mockResolvedValue(mockCandidates.slice(0, 2));
    vi.mocked(wineryModule.claimWines).mockResolvedValue([]);

    render(
      <MemoryRouter>
        <WineryClaimPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Trapiche Medalla Malbec')).toBeInTheDocument();
      expect(screen.getByText('Trapiche Puro Malbec')).toBeInTheDocument();
    });

    const selectAllBtn = screen.getByRole('button', { name: /Seleccionar todos/i });
    fireEvent.click(selectAllBtn);

    const claimBtn = screen.getByRole('button', { name: /Reclamar \(2\)/i });
    fireEvent.click(claimBtn);

    await waitFor(() => {
      expect(wineryModule.claimWines).toHaveBeenCalledWith(10, {
        wineIds: [201, 202],
      });
      expect(
        screen.getByText(/¡Excelente! Se certificaron 2 vinos para tu bodega/i),
      ).toBeInTheDocument();
    });
  });

  it('despliega el detalle pidiendo getWineVintages una sola vez aunque se abra y cierre dos veces, y no altera la selección', async () => {
    vi.mocked(wineryModule.useWinery).mockReturnValue(createMockUseWinery(mockApprovedWinery));
    vi.mocked(wineryModule.getClaimCandidates).mockResolvedValue(mockCandidates);
    vi.mocked(wineryModule.getWineVintages).mockResolvedValue(mockVintages201);

    render(
      <MemoryRouter>
        <WineryClaimPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Trapiche Medalla Malbec')).toBeInTheDocument();
    });

    const detailButtons = screen.getAllByRole('button', { name: /Ver detalle/i });
    const firstDetailBtn = detailButtons[0];
    expect(firstDetailBtn).toHaveAttribute('aria-expanded', 'false');

    // Abrir por primera vez
    fireEvent.click(firstDetailBtn);

    await waitFor(() => {
      expect(screen.getByText(/Malbec 70%/i)).toBeInTheDocument();
      expect(screen.getByText(/Cabernet Franc 30%/i)).toBeInTheDocument();
    });

    expect(wineryModule.getWineVintages).toHaveBeenCalledTimes(1);
    expect(wineryModule.getWineVintages).toHaveBeenCalledWith(201);
    expect(firstDetailBtn).toHaveAttribute('aria-expanded', 'true');

    // Imagen variante más chica (thumb)
    const img = screen.getByRole('img', { name: 'Trapiche Medalla Malbec' });
    expect(img.getAttribute('src')).toContain('/api/images/img-2021?variant=thumb');

    // Cosechas y link externo
    expect(screen.getByText('2021')).toBeInTheDocument();
    expect(screen.getByText(/14\.5% alc\./)).toBeInTheDocument();
    const fullLink = screen.getByRole('link', { name: /Ver ficha completa/i });
    expect(fullLink).toHaveAttribute('href', '/vinos/201');
    expect(fullLink).toHaveAttribute('target', '_blank');

    // Click dentro del panel desplegado NO cambia selección
    fireEvent.click(screen.getByText(/Descripción completa/i));
    expect(screen.getByText('0 seleccionados')).toBeInTheDocument();

    // Cerrar y volver a abrir -> NO repite getWineVintages
    fireEvent.click(firstDetailBtn);
    expect(firstDetailBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: /Ver ficha completa/i })).not.toBeInTheDocument();

    fireEvent.click(firstDetailBtn);
    expect(firstDetailBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/Malbec 70%/i)).toBeInTheDocument();
    expect(wineryModule.getWineVintages).toHaveBeenCalledTimes(1);
    expect(screen.getByText('0 seleccionados')).toBeInTheDocument();
  });

  it('mantiene un solo detalle abierto a la vez y muestra "Sin cosechas visibles" o "Reintentar" según corresponda', async () => {
    vi.mocked(wineryModule.useWinery).mockReturnValue(createMockUseWinery(mockApprovedWinery));
    vi.mocked(wineryModule.getClaimCandidates).mockResolvedValue(mockCandidates);
    vi.mocked(wineryModule.getWineVintages)
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(mockVintages201);

    render(
      <MemoryRouter>
        <WineryClaimPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Trapiche Medalla Malbec')).toBeInTheDocument();
    });

    const detailButtons = screen.getAllByRole('button', { name: /Ver detalle/i });

    // Abrir primero (sin cosechas visibles)
    fireEvent.click(detailButtons[0]);
    await waitFor(() => {
      expect(screen.getByText('Sin cosechas visibles')).toBeInTheDocument();
    });

    // Abrir segundo (cierra el primero y falla)
    fireEvent.click(detailButtons[1]);
    await waitFor(() => {
      expect(screen.getByText(/No pudimos cargar las cosechas/i)).toBeInTheDocument();
    });
    expect(detailButtons[0]).toHaveAttribute('aria-expanded', 'false');
    expect(detailButtons[1]).toHaveAttribute('aria-expanded', 'true');

    // Reintentar segundo -> éxito
    fireEvent.click(screen.getByRole('button', { name: /Reintentar/i }));
    await waitFor(() => {
      expect(screen.getByText(/Malbec 70%/i)).toBeInTheDocument();
    });
  });

  it('filtra por nombre (sin acentos ni mayúsculas), tipo y reseñas, y "Seleccionar todos" solo afecta a los filtrados manteniendo selección previa', async () => {
    vi.mocked(wineryModule.useWinery).mockReturnValue(createMockUseWinery(mockApprovedWinery));
    vi.mocked(wineryModule.getClaimCandidates).mockResolvedValue(mockCandidates);
    vi.mocked(wineryModule.claimWines).mockResolvedValue([]);

    render(
      <MemoryRouter>
        <WineryClaimPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Mostrando 3 de 3')).toBeInTheDocument();
    });

    expect(screen.queryByRole('button', { name: /Limpiar filtros/i })).not.toBeInTheDocument();

    // Seleccionar un vino blanco (id 203)
    fireEvent.click(screen.getByText('Trapiche Chardonnay Ánfora'));
    expect(screen.getByText('1 seleccionado')).toBeInTheDocument();

    // Filtrar por tipo Tinto -> oculta el blanco (203) pero conserva su selección
    const typeSelect = screen.getByLabelText('Tipo de vino');
    fireEvent.change(typeSelect, { target: { value: 'Red' } });

    expect(screen.getByText('Mostrando 2 de 3')).toBeInTheDocument();
    expect(screen.queryByText('Trapiche Chardonnay Ánfora')).not.toBeInTheDocument();
    expect(screen.getByText(/1 seleccionado/i)).toBeInTheDocument();
    expect(screen.getByText(/1 fuera del filtro/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Limpiar filtros/i })).toBeInTheDocument();

    // "Seleccionar todos" solo agrega los 2 tintos visibles -> total 3 seleccionados
    fireEvent.click(screen.getByRole('button', { name: /Seleccionar todos/i }));
    expect(screen.getByText('3 seleccionados')).toBeInTheDocument();

    // "Desmarcar todos" solo quita los 2 tintos visibles -> queda el blanco (1 fuera del filtro)
    fireEvent.click(screen.getByRole('button', { name: /Desmarcar todos/i }));
    expect(screen.getByText('1 seleccionado')).toBeInTheDocument();
    expect(screen.getByText(/1 fuera del filtro/i)).toBeInTheDocument();

    // Seleccionar también los tintos con búsqueda insensible a acentos/mayúsculas ("medalla")
    const searchInput = screen.getByLabelText('Buscar por nombre');
    fireEvent.change(searchInput, { target: { value: 'MEDÁLLA' } });
    expect(screen.getByText('Mostrando 1 de 3')).toBeInTheDocument();
    expect(screen.getByText('Trapiche Medalla Malbec')).toBeInTheDocument();
    expect(screen.queryByText('Trapiche Puro Malbec')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Seleccionar todos/i }));
    expect(screen.getByText('2 seleccionados')).toBeInTheDocument();

    // Limpiar filtros y filtrar por "Sin reseñas"
    fireEvent.click(screen.getByRole('button', { name: /Limpiar filtros/i }));
    expect(screen.getByText('Mostrando 3 de 3')).toBeInTheDocument();

    const reviewsSelect = screen.getByLabelText('Reseñas');
    fireEvent.change(reviewsSelect, { target: { value: 'without' } });
    expect(screen.getByText('Mostrando 1 de 3')).toBeInTheDocument();
    expect(screen.getByText('Trapiche Chardonnay Ánfora')).toBeInTheDocument();

    // Combinar con búsqueda que no coincide -> estado vacío propio de filtros
    fireEvent.change(searchInput, { target: { value: 'Inexistente' } });
    expect(screen.getByText('Ningún vino coincide con los filtros')).toBeInTheDocument();
    expect(
      screen.queryByText('No hay botellas pendientes de reclamo'),
    ).not.toBeInTheDocument();

    // Reclamar en lote envía los 2 ids seleccionados (203 y 201) aunque estén fuera del filtro actual
    const claimBtn = within(document.body).getByRole('button', { name: /Reclamar \(2\)/i });
    fireEvent.click(claimBtn);

    await waitFor(() => {
      expect(wineryModule.claimWines).toHaveBeenCalledWith(10, {
        wineIds: [203, 201],
      });
    });
  });

  it('muestra añadas comunitarias pendientes y permite aprobarlas o rechazarlas desde /bodega/reclamar', async () => {
    vi.mocked(wineryModule.useWinery).mockReturnValue(createMockUseWinery(mockApprovedWinery));
    vi.mocked(wineryModule.getClaimCandidates).mockResolvedValue([]);
    vi.mocked(wineryModule.getClaimVintageCandidates).mockResolvedValue([
      {
        vintageId: 501,
        wineId: 101,
        wineName: 'Trapiche Medalla',
        wineType: 'Red',
        wineryId: 10,
        wineryName: 'Bodega Trapiche',
        year: 2024,
        alcoholContent: null,
        imageId: null,
        approvalStatus: 'Pending',
        uploadedByUserId: 77,
        uploadedByUsername: 'juanperez',
        registerDate: '2026-12-19T12:00:00Z',
      },
      {
        vintageId: 502,
        wineId: 102,
        wineName: 'Trapiche Gran Medalla',
        wineType: 'Red',
        wineryId: 10,
        wineryName: 'Bodega Trapiche',
        year: 2025,
        alcoholContent: null,
        imageId: null,
        approvalStatus: 'Pending',
        uploadedByUserId: 78,
        uploadedByUsername: 'mariagomez',
        registerDate: '2026-12-19T13:00:00Z',
      },
    ]);
    vi.mocked(wineryModule.changeWineVintageStatus).mockResolvedValue({} as WineVintageResponseDto);

    render(
      <MemoryRouter>
        <WineryClaimPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Trapiche Medalla')).toBeInTheDocument();
    });
    expect(screen.getByText('Cosecha 2024')).toBeInTheDocument();
    expect(screen.getByText(/juanperez/i)).toBeInTheDocument();

    const approveButtons = screen.getAllByRole('button', { name: 'Aprobar' });
    fireEvent.click(approveButtons[0]);

    await waitFor(() => {
      expect(wineryModule.changeWineVintageStatus).toHaveBeenCalledWith(101, 501, 'Approved');
    });

    await waitFor(() => {
      expect(screen.queryByText('Trapiche Medalla')).not.toBeInTheDocument();
    });

    const rejectButtons = screen.getAllByRole('button', { name: 'Rechazar' });
    fireEvent.click(rejectButtons[0]);

    await waitFor(() => {
      expect(wineryModule.changeWineVintageStatus).toHaveBeenCalledWith(102, 502, 'Rejected');
    });
  });
});
