import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes, createMemoryRouter, RouterProvider } from 'react-router-dom';
import WineryNewWinePage from '@/pages/WineryNewWinePage';
import * as wineryModule from '@/features/winery';
import * as wineApi from '@/features/winery/api/wineApi';
import * as pairingsApi from '@/features/winery/api/wineryWinePairingsApi';
import * as grapeApi from '@/features/winery/api/grapeApi';
import * as imageApi from '@/features/winery/api/imageApi';
import type { UseMyWineryReturn, WineryResponseDto } from '@/features/winery';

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

vi.mock('@/features/winery/api/wineApi', () => ({
  createWine: vi.fn(),
  updateWine: vi.fn(),
  getWineVintages: vi.fn(),
  createWineVintage: vi.fn(),
  updateWineVintage: vi.fn(),
}));

vi.mock('@/features/winery/api/wineryApi', () => ({
  getWineryById: vi.fn(),
}));

vi.mock('@/features/winery/api/wineryWinePairingsApi', () => ({
  getWinePairings: vi.fn(),
  getPairingsCatalog: vi.fn(),
  addWinePairing: vi.fn(),
  removeWinePairing: vi.fn(),
}));

vi.mock('@/features/winery/api/grapeApi', () => ({
  getGrapes: vi.fn(),
}));

vi.mock('@/features/winery/api/imageApi', () => ({
  uploadVintageImage: vi.fn(),
  deleteVintageImage: vi.fn(),
}));

describe('Alta de Vino Nuevo en Plantilla (Paso 3)', () => {
  const mockMyWinery: WineryResponseDto = {
    id: 10,
    name: 'Bodega Catena Zapata',
    description: 'Bodega familiar pionera en Mendoza.',
    locationId: 1,
    foundationYear: 1902,
    website: 'https://catenazapata.com',
    userId: 1,
    status: 'Approved',
    registerDate: '2026-01-01',
    location: {
      stateName: 'Mendoza',
      regionName: 'Luján de Cuyo',
    },
  };

  const mockUseWineryReturn: UseMyWineryReturn = {
    winery: mockMyWinery,
    isLoading: false,
    error: null,
    isPending: false,
    isApproved: true,
    isRejected: false,
    isClaimedPending: false,
    reload: vi.fn(),
  };

  const mockGrapesCatalog = [
    { id: 1, name: 'Malbec', colorType: 'Red' },
    { id: 2, name: 'Cabernet Franc', colorType: 'Red' },
  ];

  const mockPairingsList = [
    { id: 1, name: 'Bife de chorizo', category: 'Meat' },
    { id: 2, name: 'Cordero braseado', category: 'Meat' },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(wineryModule.useWinery).mockReturnValue(mockUseWineryReturn);
    vi.mocked(grapeApi.getGrapes).mockResolvedValue(mockGrapesCatalog);
    vi.mocked(pairingsApi.getPairingsCatalog).mockResolvedValue(mockPairingsList);
    vi.mocked(pairingsApi.getWinePairings).mockResolvedValue([]);
    vi.mocked(wineApi.getWineVintages).mockResolvedValue([
      {
        id: 301,
        wineId: 105,
        year: 2021,
        alcoholContent: 14.5,
        servingTemperature: 16,
        agingAdvice: '10 a 15 años',
        imageId: null,
        approvalStatus: 'Approved',
        uploadedByUserId: 1,
        registerDate: new Date('2026-01-01'),
        averageRating: 0,
        reviewCount: 0,
        grapes: [],
      },
    ]);
    vi.mocked(wineApi.createWine).mockResolvedValue({
      id: 105,
      name: 'Gran Enemigo Gualtallary',
      slug: 'gran-enemigo-gualtallary',
      description: 'Vino ícono de montaña.',
      wineType: 'Red',
      locationId: 1,
      wineryId: 10,
      sourceType: 'Official',
      averageRating: 0,
      reviewCount: 0,
      registerDate: new Date('2026-01-01'),
      firstVintageId: 301,
    });
    vi.mocked(wineApi.createWineVintage).mockResolvedValue({
      id: 302,
      wineId: 105,
      year: 2021,
      alcoholContent: 14.5,
      servingTemperature: 16,
      agingAdvice: '10 a 15 años',
      imageId: null,
      approvalStatus: 'Approved',
      uploadedByUserId: 1,
      registerDate: new Date('2026-01-01'),
      averageRating: 0,
      reviewCount: 0,
      grapes: [],
    });
    vi.mocked(imageApi.uploadVintageImage).mockResolvedValue({ imageId: 'img-123' });
    vi.mocked(pairingsApi.addWinePairing).mockResolvedValue();
  });

  const renderComponent = () => {
    return render(
      <MemoryRouter initialEntries={['/bodega/vinos/nuevo']}>
        <Routes>
          <Route path="/bodega/vinos/nuevo" element={<WineryNewWinePage />} />
          <Route path="/bodega/vinos/:wineId" element={<div>Detalle Vino Creado</div>} />
          <Route path="/bodega/vinos" element={<div>Vista Catálogo</div>} />
        </Routes>
      </MemoryRouter>
    );
  };

  it('renderiza la plantilla vacía con los textos guía correspondientes y perfil sensorial en cero', async () => {
    renderComponent();

    // Nombre vacío con placeholder guía
    const nameInput = screen.getByPlaceholderText('Ej.: Gran Reserva Malbec');
    expect(nameInput).toBeInTheDocument();
    expect(nameInput).toHaveValue('');

    // Tipo con opción inicial 'Elegí un tipo'
    const typeSelect = screen.getByLabelText(/Seleccionar tipo de vino/i);
    expect(typeSelect).toHaveValue('');

    // Año de cosecha con placeholder 'Ej.: 2020'
    const yearInput = screen.getByPlaceholderText('Ej.: 2020');
    expect(yearInput).toBeInTheDocument();
    expect(yearInput).toHaveValue(null);

    // Controles técnicos estructurados vacíos en vino nuevo (sin valores inventados)
    const alcoholInput = screen.getByLabelText(/Graduación alcohólica/i);
    expect(alcoholInput).toHaveValue('');
    expect(alcoholInput).toHaveAttribute('placeholder', '14,5');

    const tempMinInput = screen.getByLabelText(/Temperatura mínima de servicio/i);
    const tempMaxInput = screen.getByLabelText(/Temperatura máxima de servicio/i);
    expect(tempMinInput).toHaveValue('');
    expect(tempMaxInput).toHaveValue('');

    const agingInput = screen.getByLabelText(/Tiempo de guarda/i);
    expect(agingInput).toHaveValue('');
    expect(agingInput).toHaveAttribute('placeholder', 'Ej.: 10');

    // Bloque "Añadas disponibles" y chip "Añada" NO se renderizan en el alta
    expect(screen.queryByText('Añadas disponibles')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sin año' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Añada' })).not.toBeInTheDocument();

    // Composición varietal vacía con texto guía
    expect(screen.getByText('Agregá la primera uva')).toBeInTheDocument();

    // Bodega en solo lectura
    expect(screen.getAllByText('Bodega Catena Zapata').length).toBeGreaterThanOrEqual(1);

    // Perfil sensorial sin datos iniciales muestra "Sin cargar" en los 6 ejes
    const unloadedLabels = screen.getAllByText('Sin cargar');
    expect(unloadedLabels).toHaveLength(6);

    // En modo alta no se renderizan elementos exclusivos de vinos ya publicados
    expect(screen.queryByText('Calificación')).not.toBeInTheDocument();
    expect(screen.queryByText('Reseñas de la comunidad')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Guardar en cava/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Escribir reseña/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Compartir ficha/i })).not.toBeInTheDocument();

    // Graduación, Servicio y Guarda sí se mantienen
    expect(screen.getByText('Graduación')).toBeInTheDocument();
    expect(screen.getByText('Servicio')).toBeInTheDocument();
    expect(screen.getByText('Guarda')).toBeInTheDocument();

    // Botón flotante 'Publicar etiqueta' visible e indicadores de campos obligatorios
    expect(screen.getByRole('button', { name: /Publicar etiqueta/i })).toBeInTheDocument();
    expect(screen.getByText('* Obligatorio')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Composición Varietal \*/i })).toBeInTheDocument();
  });

  it('valida campos obligatorios (incluyendo Uva) mostrando toast y resaltando campos sin deshabilitar el botón', async () => {
    renderComponent();

    const publishBtn = screen.getByRole('button', { name: /Publicar etiqueta/i });
    fireEvent.click(publishBtn);

    // Muestra toast con los 4 campos faltantes y resalta Composición Varietal
    await waitFor(() => {
      expect(
        screen.getByText(/Completá los campos obligatorios: Nombre del vino, Tipo de vino, Uva, Año de la primera cosecha/i)
      ).toBeInTheDocument();
    });
    expect(screen.getByTestId('grapes-section-editor').className).toContain('border-rose-500');

    expect(wineApi.createWine).not.toHaveBeenCalled();

    // Si completamos nombre, tipo y año pero sin uva, bloquea pidiendo Uva
    fireEvent.change(screen.getByPlaceholderText('Ej.: Gran Reserva Malbec'), {
      target: { value: 'Gran Enemigo' },
    });
    fireEvent.change(screen.getByLabelText(/Seleccionar tipo de vino/i), {
      target: { value: 'Red' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej.: 2020'), {
      target: { value: '2021' },
    });

    fireEvent.click(publishBtn);

    await waitFor(() => {
      expect(screen.getByText(/Completá los campos obligatorios: Uva\./i)).toBeInTheDocument();
    });
    expect(screen.getByTestId('grapes-section-editor').className).toContain('border-rose-500');

    // Al agregar una uva se limpia el error visual de la sección
    const grapeSearch = screen.getByRole('combobox', { name: /Buscar uva/i });
    fireEvent.focus(grapeSearch);
    fireEvent.click(await screen.findByRole('option', { name: /Malbec/i }));
    expect(screen.getByTestId('grapes-section-editor').className).not.toContain('border-rose-500');
  });

  it('bloquea publicación con año fuera de 1800-2100 (ej. 1700) y permite año 2021 con uva al 100%', async () => {
    renderComponent();

    fireEvent.change(screen.getByPlaceholderText('Ej.: Gran Reserva Malbec'), {
      target: { value: 'Vino Año 1700' },
    });
    fireEvent.change(screen.getByLabelText(/Seleccionar tipo de vino/i), {
      target: { value: 'Red' },
    });
    const yearInput = screen.getByPlaceholderText('Ej.: 2020');
    fireEvent.change(yearInput, { target: { value: '1700' } });

    const grapeSearch = screen.getByRole('combobox', { name: /Buscar uva/i });
    fireEvent.focus(grapeSearch);
    fireEvent.click(await screen.findByRole('option', { name: /Malbec/i }));

    fireEvent.click(screen.getByRole('button', { name: /Publicar etiqueta/i }));

    expect(await screen.findByText('El año debe estar entre 1800 y 2100.')).toBeInTheDocument();
    expect(wineApi.createWine).not.toHaveBeenCalled();

    // Con porcentaje != 100 también bloquea
    fireEvent.change(yearInput, { target: { value: '2021' } });
    fireEvent.change(screen.getByLabelText('Porcentaje de uva'), { target: { value: '60' } });
    fireEvent.click(screen.getByRole('button', { name: /Publicar etiqueta/i }));
    expect((await screen.findAllByText(/asegurate de que sumen 100%/i)).length).toBeGreaterThanOrEqual(1);
    expect(wineApi.createWine).not.toHaveBeenCalled();

    // Con 100% y año 2021 avanza hasta abrir el diálogo de confirmación (pasa validación)
    fireEvent.change(screen.getByLabelText('Porcentaje de uva'), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: /Publicar etiqueta/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Publicar igual/i }));

    await waitFor(() => {
      expect(wineApi.createWine).toHaveBeenCalledTimes(1);
    });
  });

  it('publica exitosamente ejecutando la secuencia completa (createWine -> uploadVintageImage -> addWinePairing -> navigate)', async () => {
    renderComponent();

    // 1. Completar campos obligatorios
    fireEvent.change(screen.getByPlaceholderText('Ej.: Gran Reserva Malbec'), {
      target: { value: 'Gran Enemigo Gualtallary' },
    });
    fireEvent.change(screen.getByLabelText(/Seleccionar tipo de vino/i), {
      target: { value: 'Red' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej.: 2020'), {
      target: { value: '2021' },
    });
    const grapeSearch = screen.getByRole('combobox', { name: /Buscar uva/i });
    fireEvent.focus(grapeSearch);
    fireEvent.click(await screen.findByRole('option', { name: /Malbec/i }));

    // 2. Agregar maridaje desde el catálogo
    const addPairingBtn = screen.getByRole('button', { name: 'Agregar' });
    fireEvent.click(addPairingBtn);

    expect(await screen.findByText('Catálogo de Maridajes')).toBeInTheDocument();
    const bifeBtn = screen.getByRole('button', { name: /Bife de chorizo/i });
    fireEvent.click(bifeBtn);

    // 3. Adjuntar foto de botella
    const fileInput = screen.getByLabelText('Subir foto de botella');
    const dummyFile = new File(['dummy-content'], 'botella.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [dummyFile] } });

    // 4. Clic en publicar y confirmar publicación con perfil sensorial pendiente
    const publishBtn = screen.getByRole('button', { name: /Publicar etiqueta/i });
    fireEvent.click(publishBtn);
    fireEvent.click(await screen.findByRole('button', { name: /Publicar igual/i }));

    // Verificaciones de orden y llamadas de API
    await waitFor(() => {
      expect(wineApi.createWine).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Gran Enemigo Gualtallary',
          wineType: 'Red',
          wineryId: 10,
          firstVintage: {
            year: 2021,
            servingTemperature: 16,
            servingTemperatureMax: 18,
            grapes: [{ grapeId: 1, percentage: 100 }],
          },
        })
      );
      const callArg = vi.mocked(wineApi.createWine).mock.calls[0][0];
      expect(callArg.firstVintage).not.toHaveProperty('alcoholContent');
      expect(callArg.firstVintage).not.toHaveProperty('agingAdvice');
    });

    await waitFor(() => {
      expect(imageApi.uploadVintageImage).toHaveBeenCalledWith(105, 301, dummyFile);
    });

    await waitFor(() => {
      expect(pairingsApi.addWinePairing).toHaveBeenCalledWith(105, 1);
    });

    // Navega a la vista de la etiqueta creada
    expect(await screen.findByText('Detalle Vino Creado')).toBeInTheDocument();
  });

  it('maneja fallas parciales de imagen navegando igual a la etiqueta creada con aviso contextual', async () => {
    vi.mocked(imageApi.uploadVintageImage).mockRejectedValue(new Error('Network error on image'));

    renderComponent();

    fireEvent.change(screen.getByPlaceholderText('Ej.: Gran Reserva Malbec'), {
      target: { value: 'Gran Enemigo Gualtallary' },
    });
    fireEvent.change(screen.getByLabelText(/Seleccionar tipo de vino/i), {
      target: { value: 'Red' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej.: 2020'), {
      target: { value: '2021' },
    });
    const grapeSearchImg = screen.getByRole('combobox', { name: /Buscar uva/i });
    fireEvent.focus(grapeSearchImg);
    fireEvent.click(await screen.findByRole('option', { name: /Malbec/i }));

    // Adjuntar foto que fallará
    const fileInput = screen.getByLabelText('Subir foto de botella');
    const dummyFile = new File(['dummy-content'], 'botella.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [dummyFile] } });

    const publishBtn = screen.getByRole('button', { name: /Publicar etiqueta/i });
    fireEvent.click(publishBtn);
    fireEvent.click(await screen.findByRole('button', { name: /Publicar igual/i }));

    // Navega igual al vino creado
    expect(await screen.findByText('Detalle Vino Creado')).toBeInTheDocument();
    expect(wineApi.createWine).toHaveBeenCalledTimes(1);
  });

  it('maneja 409 WINE_VINTAGE_DUPLICATE mostrando mensaje con enlace a la etiqueta existente', async () => {
    const errorDuplicate = {
      response: {
        status: 409,
        data: {
          code: 'WINE_VINTAGE_DUPLICATE',
          detail: 'Ya registraste este vino con la cosecha 2021.',
          existingWineId: 888,
        },
      },
    };
    vi.mocked(wineApi.createWine).mockRejectedValue(errorDuplicate);

    renderComponent();

    fireEvent.change(screen.getByPlaceholderText('Ej.: Gran Reserva Malbec'), {
      target: { value: 'Gran Enemigo Gualtallary' },
    });
    fireEvent.change(screen.getByLabelText(/Seleccionar tipo de vino/i), {
      target: { value: 'Red' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej.: 2020'), {
      target: { value: '2021' },
    });
    const grapeSearchDup = screen.getByRole('combobox', { name: /Buscar uva/i });
    fireEvent.focus(grapeSearchDup);
    fireEvent.click(await screen.findByRole('option', { name: /Malbec/i }));

    const publishBtn = screen.getByRole('button', { name: /Publicar etiqueta/i });
    fireEvent.click(publishBtn);
    fireEvent.click(await screen.findByRole('button', { name: /Publicar igual/i }));

    await waitFor(() => {
      expect(screen.getByText(/Ya registraste este vino con la cosecha 2021/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Ver etiqueta/i })).toHaveAttribute(
        'href',
        '/bodega/vinos/888'
      );
    });

    // Modo edición permanece activo en la misma página
    expect(screen.getByRole('button', { name: /Publicar etiqueta/i })).toBeInTheDocument();
  });

  it('maneja 409 WINE_EXISTS_ADD_VINTAGE abriendo diálogo para confirmar y agregar la cosecha', async () => {
    const errorExists = {
      response: {
        status: 409,
        data: {
          code: 'WINE_EXISTS_ADD_VINTAGE',
          detail: 'El vino ya existe pero no posee la cosecha.',
          existingWineId: 555,
        },
      },
    };
    vi.mocked(wineApi.createWine).mockRejectedValue(errorExists);

    renderComponent();

    fireEvent.change(screen.getByPlaceholderText('Ej.: Gran Reserva Malbec'), {
      target: { value: 'Gran Enemigo Gualtallary' },
    });
    fireEvent.change(screen.getByLabelText(/Seleccionar tipo de vino/i), {
      target: { value: 'Red' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej.: 2020'), {
      target: { value: '2021' },
    });
    const grapeSearchAdd = screen.getByRole('combobox', { name: /Buscar uva/i });
    fireEvent.focus(grapeSearchAdd);
    fireEvent.click(await screen.findByRole('option', { name: /Malbec/i }));

    const publishBtn = screen.getByRole('button', { name: /Publicar etiqueta/i });
    fireEvent.click(publishBtn);
    fireEvent.click(await screen.findByRole('button', { name: /Publicar igual/i }));

    // Diálogo modal aparece
    expect(
      await screen.findByText(/Ya tenés «Gran Enemigo Gualtallary» en tu catálogo. ¿Querés agregar la cosecha 2021 a ese vino\?/i)
    ).toBeInTheDocument();

    // Confirmar en el modal
    const confirmBtn = screen.getByRole('button', { name: /Agregar cosecha/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(wineApi.createWineVintage).toHaveBeenCalledWith(
        555,
        expect.objectContaining({
          year: 2021,
        })
      );
    });

    // Navega a la etiqueta existente
    expect(await screen.findByText('Detalle Vino Creado')).toBeInTheDocument();
  });

  it('previene doble envío mientras se procesa la publicación', async () => {
    let resolveCreate!: (value: wineApi.CreateWineResponseDto) => void;
    const delayedPromise = new Promise<wineApi.CreateWineResponseDto>((resolve) => {
      resolveCreate = resolve;
    });
    vi.mocked(wineApi.createWine).mockReturnValue(delayedPromise);

    renderComponent();

    fireEvent.change(screen.getByPlaceholderText('Ej.: Gran Reserva Malbec'), {
      target: { value: 'Gran Enemigo Gualtallary' },
    });
    fireEvent.change(screen.getByLabelText(/Seleccionar tipo de vino/i), {
      target: { value: 'Red' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej.: 2020'), {
      target: { value: '2021' },
    });
    const grapeSearchDouble = screen.getByRole('combobox', { name: /Buscar uva/i });
    fireEvent.focus(grapeSearchDouble);
    fireEvent.click(await screen.findByRole('option', { name: /Malbec/i }));

    const publishBtn = screen.getByRole('button', { name: /Publicar etiqueta/i });
    fireEvent.click(publishBtn);
    fireEvent.click(await screen.findByRole('button', { name: /Publicar igual/i }));

    // Botón entra en estado cargando
    expect(await screen.findByText(/Publicando etiqueta.../i)).toBeInTheDocument();

    // Segundo clic inmediato mientras está publicando
    fireEvent.click(publishBtn);

    // Solo se ejecutó una llamada a la API
    expect(wineApi.createWine).toHaveBeenCalledTimes(1);

    // Resolver promesa
    resolveCreate!({
      id: 105,
      name: 'Gran Enemigo Gualtallary',
      slug: 'gran-enemigo-gualtallary',
      description: '',
      wineType: 'Red',
      wineryId: 10,
    });
  });

  it('pide confirmación al intentar salir con cambios sin publicar', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

    const router = createMemoryRouter(
      [
        { path: '/bodega/vinos/nuevo', element: <WineryNewWinePage /> },
        { path: '/bodega/vinos', element: <div>Vista Catálogo</div> },
      ],
      { initialEntries: ['/bodega/vinos/nuevo'] }
    );
    render(<RouterProvider router={router} />);

    // Modificar un campo para marcar cambios pendientes
    const nameInput = screen.getByPlaceholderText('Ej.: Gran Reserva Malbec');
    fireEvent.change(nameInput, { target: { value: 'Borrador sin publicar' } });

    // Intentar navegar hacia atrás
    const backLink = screen.getByRole('button', { name: /← Volver/i });
    fireEvent.click(backLink);

    // Se solicita confirmación
    expect(confirmSpy).toHaveBeenCalled();
  });

  it('permite agregar la primera uva al 100% mediante el combobox de búsqueda', async () => {
    renderComponent();

    expect(screen.getByText('Agregá la primera uva')).toBeInTheDocument();

    const searchInput = screen.getByRole('combobox', { name: /Buscar uva/i });
    fireEvent.focus(searchInput);

    // Al abrir el combobox, las uvas del catálogo se despliegan en el listbox
    const malbecOption = await screen.findByRole('option', { name: /Malbec/i });
    expect(malbecOption).toBeInTheDocument();
    fireEvent.click(malbecOption);

    // La guía 'Agregá la primera uva' desaparece
    expect(screen.queryByText('Agregá la primera uva')).not.toBeInTheDocument();

    // Se crea la fila con 100%
    const percentageInput = screen.getByLabelText('Porcentaje de uva');
    expect(percentageInput).toHaveValue(100);

    // Total muestra 100%
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('ubica el botón "Publicar etiqueta" como último elemento después de "Descripción & Terruño"', () => {
    renderComponent();

    const descriptionHeading = screen.getByText('Descripción & Terruño');
    const publishButton = screen.getByRole('button', { name: /Publicar etiqueta/i });

    const position = descriptionHeading.compareDocumentPosition(publishButton);
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
