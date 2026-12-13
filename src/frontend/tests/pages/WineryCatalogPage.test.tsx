import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import WineryCatalogPage from '@/pages/WineryCatalogPage';
import * as wineryModule from '@/features/winery';
import type {
  UseMyWineryReturn,
  WineryCatalogContextValue,
  WineryCatalogResponseDto,
} from '@/features/winery';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('@/features/winery', async (importOriginal) => {
  const actual = await importOriginal<typeof wineryModule>();
  return {
    ...actual,
    useWinery: vi.fn(),
    useWineryCatalog: vi.fn(),
  };
});

describe('WineryCatalogPage', () => {
  const mockWinery = {
    id: 10,
    name: 'Bodega Bianchi',
    locationId: 1,
    status: 'Approved' as const,
    registerDate: '2026-01-01',
    description: null,
    foundationYear: null,
    website: null,
    userId: 1,
  };

  const mockUseWinery: UseMyWineryReturn = {
    winery: mockWinery,
    isLoading: false,
    error: null,
    isNotFound: false,
    isPending: false,
    isApproved: true,
    isRejected: false,
    reload: vi.fn().mockResolvedValue(undefined),
    updateLocalWinery: vi.fn(),
  };

  const mockCatalog: WineryCatalogResponseDto = {
    wineryId: 10,
    wineryStatus: 'Approved',
    totals: {
      labels: 2,
      vintages: 3,
      vintagesApproved: 2,
      vintagesPending: 1,
      vintagesRejected: 0,
      labelsIncomplete: 1,
    },
    hasMore: false,
    wines: [
      {
        id: 101,
        name: 'Enzo Bianchi Gran Corte',
        description: 'Ícono de San Rafael',
        wineType: 'Red',
        sourceType: 'Official',
        averageRating: 4.8,
        reviewCount: 50,
        missingData: [],
        isComplete: true,
        vintages: [
          {
            id: 201,
            year: 2020,
            approvalStatus: 'Approved',
            averageRating: 4.8,
            reviewCount: 30,
            registerDate: '2026-01-01',
            missingData: [],
            grapes: [{ grapeId: 1, grapeName: 'Malbec', percentage: 70 }],
          },
          {
            id: 202,
            year: 2018,
            approvalStatus: 'Approved',
            averageRating: 4.7,
            reviewCount: 20,
            registerDate: '2026-01-01',
            missingData: [],
            grapes: [{ grapeId: 2, grapeName: 'Cabernet Sauvignon', percentage: 30 }],
          },
        ],
      },
      {
        id: 102,
        name: 'Famiglia Bianchi Torrontés',
        description: 'Aromático y floral',
        wineType: 'White',
        sourceType: 'Official',
        averageRating: 4.3,
        reviewCount: 20,
        missingData: ['image', 'oak'],
        isComplete: false,
        vintages: [
          {
            id: 203,
            year: 2022,
            approvalStatus: 'Pending',
            averageRating: 4.3,
            reviewCount: 20,
            registerDate: '2026-01-01',
            missingData: ['image', 'oak'],
            grapes: [{ grapeId: 3, grapeName: 'Torrontés', percentage: 100 }],
          },
        ],
      },
    ],
  };

  const mockUseCatalog: WineryCatalogContextValue = {
    catalog: mockCatalog,
    isLoading: false,
    error: null,
    reload: vi.fn().mockResolvedValue(undefined),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(wineryModule.useWinery).mockReturnValue(mockUseWinery);
    vi.mocked(wineryModule.useWineryCatalog).mockReturnValue(mockUseCatalog);
  });

  it('renders catalogue title, ribbon totals, DashboardWineCard hacia /bodega/vinos/:id y sin toggle grilla/lista ni acciones bloqueadas', () => {
    render(
      <MemoryRouter>
        <WineryCatalogPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1, name: /Mi catálogo/i })).toBeInTheDocument();
    expect(screen.getAllByTestId('dashboard-card-image-container')).toHaveLength(2);
    const approvedLink = screen.getByRole('link', { name: /Enzo Bianchi Gran Corte/i });
    const pendingLink = screen.getByRole('link', { name: /Famiglia Bianchi Torrontés/i });
    expect(approvedLink).toHaveAttribute('href', '/bodega/vinos/101');
    expect(pendingLink).toHaveAttribute('href', '/bodega/vinos/102');

    // Solo el vino con añada pendiente muestra estado; el aprobado no
    expect(within(approvedLink).queryByTestId('dashboard-card-status-chips')).not.toBeInTheDocument();
    expect(screen.queryByText(/^\d+\s+publicadas?$/i)).not.toBeInTheDocument();
    expect(within(pendingLink).getByText('1 en revisión')).toBeInTheDocument();

    // No existen toggle grilla/lista, "Ficha técnica", "Agregar añada", favorito ni "Añadir a Cava"
    expect(screen.queryByRole('group', { name: /alternar vista/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /vista en cuadrícula/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /vista en lista/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Ficha técnica/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Agregar añada/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /favoritos/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /añadir a cava/i })).not.toBeInTheDocument();
  });

  it('allows real-time filtering by search text', () => {
    render(
      <MemoryRouter>
        <WineryCatalogPage />
      </MemoryRouter>
    );

    const searchInput = screen.getByPlaceholderText(/Buscar etiqueta por nombre/i);
    fireEvent.change(searchInput, { target: { value: 'Enzo' } });

    expect(screen.getByText('Enzo Bianchi Gran Corte')).toBeInTheDocument();
    expect(screen.queryByText('Famiglia Bianchi Torrontés')).not.toBeInTheDocument();
  });

  it('filters by wine type and allows resetting filters', () => {
    render(
      <MemoryRouter>
        <WineryCatalogPage />
      </MemoryRouter>
    );

    const typeSelect = screen.getByLabelText(/Filtrar por tipo/i);
    fireEvent.change(typeSelect, { target: { value: 'White' } });

    expect(screen.getByText('Famiglia Bianchi Torrontés')).toBeInTheDocument();
    expect(screen.queryByText('Enzo Bianchi Gran Corte')).not.toBeInTheDocument();

    // Reset filters button
    const resetButton = screen.getByRole('button', { name: /Restablecer/i });
    fireEvent.click(resetButton);

    expect(screen.getByText('Enzo Bianchi Gran Corte')).toBeInTheDocument();
    expect(screen.getByText('Famiglia Bianchi Torrontés')).toBeInTheDocument();
  });

  it('displays pending banner when winery is pending', () => {
    vi.mocked(wineryModule.useWinery).mockReturnValue({
      ...mockUseWinery,
      isPending: true,
      winery: { ...mockWinery, status: 'Pending' },
    });
    vi.mocked(wineryModule.useWineryCatalog).mockReturnValue({
      ...mockUseCatalog,
      catalog: { ...mockCatalog, wineryStatus: 'Pending' },
    });

    render(
      <MemoryRouter>
        <WineryCatalogPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Tu bodega está en revisión/i)).toBeInTheDocument();
  });

  it('no muestra el boton redundante de ver como lo ven los usuarios', () => {
    render(
      <MemoryRouter>
        <WineryCatalogPage />
      </MemoryRouter>
    );

    expect(screen.queryByRole('link', { name: /Ver cómo lo ven los usuarios/i })).not.toBeInTheDocument();
  });

  it('shows empty filter state when no wines match criteria', () => {
    render(
      <MemoryRouter>
        <WineryCatalogPage />
      </MemoryRouter>
    );

    const searchInput = screen.getByPlaceholderText(/Buscar etiqueta por nombre/i);
    fireEvent.change(searchInput, { target: { value: 'TextoInexistente' } });

    expect(screen.getByText('No se encontraron etiquetas')).toBeInTheDocument();
  });

  it('navigates to /bodega/vinos/nuevo on button click', () => {
    render(
      <MemoryRouter>
        <WineryCatalogPage />
      </MemoryRouter>
    );

    const newWineBtn = screen.getByRole('button', { name: /Nueva etiqueta/i });
    fireEvent.click(newWineBtn);

    expect(mockNavigate).toHaveBeenCalledWith('/bodega/vinos/nuevo');
  });

  it('redirects to /bodega/vinos/nuevo when ?action=new is in the URL', () => {
    render(
      <MemoryRouter initialEntries={['/bodega/vinos?action=new']}>
        <WineryCatalogPage />
      </MemoryRouter>
    );

    expect(mockNavigate).toHaveBeenCalledWith('/bodega/vinos/nuevo', { replace: true });
  });

  it('lee filtros y página inicial desde ?tipo=Red&pagina=2 en la URL', () => {
    const manyRedWines = Array.from({ length: 14 }, (_, idx) => ({
      ...mockCatalog.wines[0],
      id: 400 + idx,
      wineType: 'Red',
      name: `Malbec ${String(idx + 1).padStart(2, '0')}`,
    }));
    const mixedWines = [
      ...manyRedWines,
      {
        ...mockCatalog.wines[1],
        id: 500,
        wineType: 'White',
        name: 'Blanco Fuera de Filtro',
      },
    ];

    vi.mocked(wineryModule.useWineryCatalog).mockReturnValue({
      ...mockUseCatalog,
      catalog: {
        ...mockCatalog,
        wines: mixedWines,
      },
    });

    render(
      <MemoryRouter initialEntries={['/bodega/vinos?tipo=Red&pagina=2']}>
        <WineryCatalogPage />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/Filtrar por tipo/i)).toHaveValue('Red');
    expect(screen.getByText('Página 2 de 2 (14 etiquetas)')).toBeInTheDocument();
    expect(screen.getByText('Malbec 13')).toBeInTheDocument();
    expect(screen.queryByText('Blanco Fuera de Filtro')).not.toBeInTheDocument();
  });

  it('actualiza la URL al cambiar filtros sin valores por defecto y vuelve a página 1', () => {
    const manyWines = Array.from({ length: 14 }, (_, idx) => ({
      ...mockCatalog.wines[0],
      id: 600 + idx,
      wineType: idx === 13 ? 'White' : 'Red',
      name: `Etiqueta ${String(idx + 1).padStart(2, '0')}`,
    }));

    vi.mocked(wineryModule.useWineryCatalog).mockReturnValue({
      ...mockUseCatalog,
      catalog: {
        ...mockCatalog,
        wines: manyWines,
      },
    });

    let currentSearch = '';
    function SearchSpy() {
      const location = useLocation();
      currentSearch = location.search;
      return null;
    }

    render(
      <MemoryRouter initialEntries={['/bodega/vinos?pagina=2']}>
        <SearchSpy />
        <WineryCatalogPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Página 2 de 2 (14 etiquetas)')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Filtrar por tipo/i), {
      target: { value: 'White' },
    });

    expect(currentSearch).toBe('?tipo=White');
    expect(screen.getByText('Etiqueta 14')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Restablecer/i }));
    expect(currentSearch).toBe('');
  });

  it('ignora parámetros inválidos en la URL aplicando valores por defecto sin error', () => {
    render(
      <MemoryRouter initialEntries={['/bodega/vinos?tipo=Inexistente&uva=UvaFalsa&anio=abc&estado=NoValido&orden=raro&pagina=xyz']}>
        <WineryCatalogPage />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/Filtrar por tipo/i)).toHaveValue('All');
    expect(screen.getByLabelText(/Filtrar por uva/i)).toHaveValue('All');
    expect(screen.getByLabelText(/Filtrar por año/i)).toHaveValue('All');
    expect(screen.getByLabelText(/Filtrar por estado de añada/i)).toHaveValue('All');
    expect(screen.getByLabelText(/Ordenar etiquetas/i)).toHaveValue('name_asc');
    expect(screen.getByText('Enzo Bianchi Gran Corte')).toBeInTheDocument();
  });

  it('soporta ordenamiento y paginación de 12 etiquetas por página', () => {
    const manyWines = Array.from({ length: 14 }, (_, idx) => ({
      ...mockCatalog.wines[0],
      id: 300 + idx,
      name: `Vino ${String(idx + 1).padStart(2, '0')}`,
    }));

    vi.mocked(wineryModule.useWineryCatalog).mockReturnValue({
      ...mockUseCatalog,
      catalog: {
        ...mockCatalog,
        wines: manyWines,
      },
    });

    render(
      <MemoryRouter>
        <WineryCatalogPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Página 1 de 2 (14 etiquetas)')).toBeInTheDocument();
    expect(screen.getByText('Vino 01')).toBeInTheDocument();
    expect(screen.queryByText('Vino 13')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /página siguiente/i }));
    expect(screen.getByText('Página 2 de 2 (14 etiquetas)')).toBeInTheDocument();
    expect(screen.getByText('Vino 13')).toBeInTheDocument();
    expect(screen.getByText('Vino 14')).toBeInTheDocument();

    // Cambiar orden a Z-A vuelve a página 1
    fireEvent.change(screen.getByLabelText(/Ordenar etiquetas/i), {
      target: { value: 'name_desc' },
    });
    expect(screen.getByText('Página 1 de 2 (14 etiquetas)')).toBeInTheDocument();
    expect(screen.getByText('Vino 14')).toBeInTheDocument();
  });

  it('aplica ?datos=incompletos al montar sin valor por defecto y soporta cambio desde la toolbar', () => {
    const manyWines = Array.from({ length: 14 }, (_, idx) => ({
      ...mockCatalog.wines[0],
      id: 700 + idx,
      name: `Etiqueta ${String(idx + 1).padStart(2, '0')}`,
      isComplete: idx !== 13,
      missingData: idx === 13 ? ['description'] : [],
    }));

    vi.mocked(wineryModule.useWineryCatalog).mockReturnValue({
      ...mockUseCatalog,
      catalog: {
        ...mockCatalog,
        totals: { ...mockCatalog.totals, labels: 14, labelsIncomplete: 1 },
        wines: manyWines,
      },
    });

    let currentSearch = '';
    function SearchSpy() {
      const location = useLocation();
      currentSearch = location.search;
      return null;
    }

    // 1. Al montar en página 2 y cambiar Datos -> Con datos pendientes, resetea a página 1 y actualiza URL
    render(
      <MemoryRouter initialEntries={['/bodega/vinos?pagina=2']}>
        <SearchSpy />
        <WineryCatalogPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Página 2 de 2 (14 etiquetas)')).toBeInTheDocument();
    const dataSelect = screen.getByLabelText('Filtrar por completitud de datos');
    expect(dataSelect).toHaveValue('All');

    fireEvent.change(dataSelect, { target: { value: 'Incomplete' } });
    expect(currentSearch).toBe('?datos=incompletos');
    expect(screen.getByText('Etiqueta 14')).toBeInTheDocument();
    expect(screen.queryByText('Etiqueta 01')).not.toBeInTheDocument();

    // 2. Volver a Todos quita el parámetro de la URL
    fireEvent.change(dataSelect, { target: { value: 'All' } });
    expect(currentSearch).toBe('');
    expect(screen.getByText('Etiqueta 01')).toBeInTheDocument();
  });

  it('al montar con ?datos=incompletos filtra inmediatamente e ignora valores inválidos de datos', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/bodega/vinos?datos=incompletos']}>
        <WineryCatalogPage />
      </MemoryRouter>
    );

    expect(screen.getByLabelText('Filtrar por completitud de datos')).toHaveValue('Incomplete');
    expect(screen.getByText('Famiglia Bianchi Torrontés')).toBeInTheDocument();
    expect(screen.queryByText('Enzo Bianchi Gran Corte')).not.toBeInTheDocument();
    unmount();

    render(
      <MemoryRouter initialEntries={['/bodega/vinos?datos=valor_invalido']}>
        <WineryCatalogPage />
      </MemoryRouter>
    );
    expect(screen.getByLabelText('Filtrar por completitud de datos')).toHaveValue('All');
    expect(screen.getByText('Enzo Bianchi Gran Corte')).toBeInTheDocument();
    expect(screen.getByText('Famiglia Bianchi Torrontés')).toBeInTheDocument();
  });

  it('muestra estado vacío positivo cuando datos=incompletos está activo sin resultados y todos están completos', () => {
    vi.mocked(wineryModule.useWineryCatalog).mockReturnValue({
      ...mockUseCatalog,
      catalog: {
        ...mockCatalog,
        totals: { ...mockCatalog.totals, labelsIncomplete: 0 },
        wines: [mockCatalog.wines[0]],
      },
    });

    let currentSearch = '';
    function SearchSpy() {
      const location = useLocation();
      currentSearch = location.search;
      return null;
    }

    render(
      <MemoryRouter initialEntries={['/bodega/vinos?datos=incompletos']}>
        <SearchSpy />
        <WineryCatalogPage />
      </MemoryRouter>
    );

    expect(
      screen.getByText('Todos tus vinos tienen sus datos completos.')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Quitar filtro/i }));
    expect(currentSearch).toBe('');
    expect(screen.getByText('Enzo Bianchi Gran Corte')).toBeInTheDocument();
  });

  it('muestra estado vacío estándar si datos=incompletos coincide con otro filtro sin resultados', () => {
    render(
      <MemoryRouter initialEntries={['/bodega/vinos?datos=incompletos&tipo=Red']}>
        <WineryCatalogPage />
      </MemoryRouter>
    );

    expect(screen.getByText('No se encontraron etiquetas')).toBeInTheDocument();
    expect(
      screen.queryByText('Todos tus vinos tienen sus datos completos.')
    ).not.toBeInTheDocument();
  });
});
