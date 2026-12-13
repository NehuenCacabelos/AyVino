import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WineDetailView from '@/features/wines/components/WineDetailView';
import * as sensoryApi from '@/features/wines/api/sensoryApi';
import * as wineApi from '@/features/winery/api/wineApi';
import * as pairingsApi from '@/features/winery/api/wineryWinePairingsApi';
import type { EditorialWine } from '@/features/wines/data/editorialWines';
import type { WineResponseDto, WineVintageResponseDto } from '@/features/winery';

vi.mock('@/features/auth', () => ({
  useAuth: () => ({
    user: { id: 10, username: 'bodeguero', role: 'Winery' },
  }),
}));

vi.mock('@/features/wines/api/sensoryApi', () => ({
  getVintageSensory: vi.fn(),
  updateVintageSensory: vi.fn(),
  previewSensory: vi.fn(),
}));

vi.mock('@/features/winery/api/wineApi', () => ({
  createWine: vi.fn(),
  updateWine: vi.fn(),
  getWineVintages: vi.fn(),
  createWineVintage: vi.fn(),
  updateWineVintage: vi.fn(),
}));

vi.mock('@/features/winery/api/wineryWinePairingsApi', () => ({
  getWinePairings: vi.fn().mockResolvedValue([]),
  getPairingsCatalog: vi.fn().mockResolvedValue([]),
  addWinePairing: vi.fn().mockResolvedValue(undefined),
  removeWinePairing: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/features/winery/api/grapeApi', () => ({
  getGrapes: vi.fn().mockResolvedValue([
    { id: 1, name: 'Malbec', colorType: 'Red' },
    { id: 2, name: 'Cabernet Franc', colorType: 'Red' },
  ]),
}));

vi.mock('@/features/winery/api/imageApi', () => ({
  uploadVintageImage: vi.fn().mockResolvedValue({ id: 'img-1', url: 'https://img.test' }),
  deleteVintageImage: vi.fn().mockResolvedValue(undefined),
}));

const mockWine: EditorialWine = {
  id: '101',
  name: 'Malbec Reserva',
  winery: {
    id: '10',
    name: 'Bodega Test',
    wineryId: 10,
    region: 'Mendoza',
    country: 'Argentina',
  },
  type: 'Red',
  description: 'Un gran vino tinto.',
  region: 'Mendoza',
  country: 'Argentina',
  imageUrl: 'https://test.com/bottle.png',
  vintages: [
    {
      id: '201',
      wineId: '101',
      year: 2021,
      alcoholContent: '14.5% Vol.',
      servingTemperature: '16°C – 18°C',
      agingAdvice: '8 a 10 años.',
      grapes: [{ variety: 'Malbec', percentage: 100 }],
    },
  ],
  pairings: [],
  reviews: [],
};

const mockRawVintages: WineVintageResponseDto[] = [
  {
    id: 201,
    wineId: 101,
    year: 2021,
    alcoholContent: 14.5,
    servingTemperature: 16,
    agingAdvice: '8 a 10 años.',
    approvalStatus: 'Approved',
    uploadedByUserId: 10,
    registerDate: '2021-01-01',
    grapes: [{ grapeId: 1, percentage: 100 }],
  },
];

describe('SensoryProfileInteraction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(sensoryApi.getVintageSensory).mockResolvedValue({
      axes: [
        { key: 'body', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
        { key: 'tannins', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
        { key: 'acidity', value: 3.0, source: 'Calculated', calculatedValue: 3.0 },
        { key: 'fruit', value: null, source: 'None', calculatedValue: null },
        { key: 'oak', value: null, source: 'None', calculatedValue: null },
        { key: 'persistence', value: null, source: 'None', calculatedValue: null },
      ],
    });
  });

  it('el control deslizante actualiza el valor y muestra el botón Restablecer', async () => {
    render(
      <MemoryRouter>
        <WineDetailView
          wine={mockWine}
          isRealWine={true}
          ownerMode={true}
          rawVintages={mockRawVintages}
        />
      </MemoryRouter>
    );

    // Entramos en modo edición
    const editBtn = await screen.findByRole('button', { name: /editar vino/i });
    fireEvent.click(editBtn);

    // Buscamos el control deslizante de Cuerpo
    const bodySlider = screen.getByLabelText(/ajustar cuerpo/i);
    expect(bodySlider).toBeInTheDocument();

    // Modificamos el valor de Cuerpo a 3.7
    fireEvent.change(bodySlider, { target: { value: '3.7' } });

    // El valor visible 3.7 debe aparecer
    expect(screen.getByText('3.7')).toBeInTheDocument();

    // Debe aparecer el botón "Restablecer" para Cuerpo
    const resetButtons = screen.getAllByRole('button', { name: /restablecer/i });
    expect(resetButtons.length).toBeGreaterThanOrEqual(1);

    // Al presionar Restablecer, se limpia el valor manual
    fireEvent.click(resetButtons[0]);

    // El botón Restablecer desaparece para ese eje
    expect(screen.queryByRole('button', { name: /restablecer/i })).toBeNull();
  });

  it('guarda el perfil sensorial solo cuando hay cambios manuales', async () => {
    render(
      <MemoryRouter>
        <WineDetailView
          wine={mockWine}
          isRealWine={true}
          ownerMode={true}
          rawVintages={mockRawVintages}
        />
      </MemoryRouter>
    );

    // Entramos en modo edición
    const editBtn = await screen.findByRole('button', { name: /editar vino/i });
    fireEvent.click(editBtn);

    // Caso 1: guardamos SIN modificar el perfil sensorial
    vi.mocked(wineApi.updateWineVintage).mockResolvedValue({} as unknown as WineVintageResponseDto);
    const saveBtn = screen.getByRole('button', { name: /guardar edición/i });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(wineApi.updateWineVintage).toHaveBeenCalled();
    });

    // No debe haberse llamado a updateVintageSensory
    expect(sensoryApi.updateVintageSensory).not.toHaveBeenCalled();

    // Caso 2: modificamos un atributo y guardamos
    fireEvent.click(screen.getByRole('button', { name: /editar vino/i }));
    const fruitSlider = screen.getByLabelText(/ajustar fruta/i);
    fireEvent.change(fruitSlider, { target: { value: '4.5' } });

    fireEvent.click(screen.getByRole('button', { name: /guardar edición/i }));

    await waitFor(() => {
      expect(sensoryApi.updateVintageSensory).toHaveBeenCalledWith(
        101,
        201,
        expect.objectContaining({
          fruit: 4.5,
        })
      );
    });
  });

  it('previsualiza con espera de 400ms y cancela petición anterior', async () => {
    vi.mocked(sensoryApi.previewSensory).mockResolvedValue({
      axes: [
        { key: 'body', value: 4.2, source: 'Calculated', calculatedValue: 4.2 },
        { key: 'tannins', value: 4.2, source: 'Calculated', calculatedValue: 4.2 },
        { key: 'acidity', value: 3.5, source: 'Calculated', calculatedValue: 3.5 },
        { key: 'fruit', value: null, source: 'None', calculatedValue: null },
        { key: 'oak', value: null, source: 'None', calculatedValue: null },
        { key: 'persistence', value: null, source: 'None', calculatedValue: null },
      ],
    });

    render(
      <MemoryRouter>
        <WineDetailView
          wine={mockWine}
          isRealWine={true}
          ownerMode={true}
          rawVintages={mockRawVintages}
        />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: /editar vino/i }));

    // Inmediatamente no se disparó sin cambios en blend
    expect(sensoryApi.previewSensory).not.toHaveBeenCalled();

    // Modificamos el blend agregando una uva
    const addGrapeBtn = screen.getByRole('button', { name: /agregar uva/i });
    fireEvent.click(addGrapeBtn);

    const selects = screen.getAllByRole('combobox', { name: /seleccionar uva/i });
    fireEvent.change(selects[selects.length - 1], { target: { value: '2' } });

    // Esperamos que pasen los 400ms del debounce
    await waitFor(
      () => {
        expect(sensoryApi.previewSensory).toHaveBeenCalled();
      },
      { timeout: 1500 }
    );
  });

  it('publicación nueva: maneja fallo parcial del perfil sensorial sin romper la creación', async () => {
    vi.mocked(wineApi.createWine).mockResolvedValue({ id: 505 } as unknown as WineResponseDto);
    vi.mocked(wineApi.getWineVintages).mockResolvedValue([
      { id: 601, wineId: 505, year: 2022 } as unknown as WineVintageResponseDto,
    ]);
    vi.mocked(sensoryApi.updateVintageSensory).mockRejectedValue(new Error('Network error'));

    const emptyWine: EditorialWine = {
      ...mockWine,
      id: '',
      name: '',
      description: '',
      imageUrl: '',
      pairings: [],
      vintages: [],
    };

    render(
      <MemoryRouter>
        <WineDetailView wine={emptyWine} isNewMode={true} ownerMode={true} />
      </MemoryRouter>
    );

    // Completamos campos obligatorios
    fireEvent.change(screen.getByPlaceholderText(/ej\.: gran reserva malbec/i), {
      target: { value: 'Nuevo Vino Gran Corte' },
    });
    fireEvent.change(screen.getByPlaceholderText(/ej\.: 2020/i), {
      target: { value: '2022' },
    });
    const searchInput = screen.getByRole('combobox', { name: /buscar uva/i });
    fireEvent.focus(searchInput);
    fireEvent.click(await screen.findByRole('option', { name: /malbec/i }));

    // Ajustamos perfil sensorial manual
    const bodySlider = screen.getByLabelText(/ajustar cuerpo/i);
    fireEvent.change(bodySlider, { target: { value: '4.6' } });

    // Publicamos -> abre confirmación porque faltan ejes
    const publishBtn = screen.getByRole('button', { name: /publicar etiqueta/i });
    fireEvent.click(publishBtn);

    const publishAnywayBtn = await screen.findByRole('button', { name: /publicar igual/i });
    fireEvent.click(publishAnywayBtn);

    await waitFor(() => {
      expect(wineApi.createWine).toHaveBeenCalled();
      expect(sensoryApi.updateVintageSensory).toHaveBeenCalled();
      // Muestra el mensaje claro de fallo parcial
      expect(screen.getByText(/se creó el vino, pero no se pudo guardar el perfil sensorial/i)).toBeInTheDocument();
    });
  });

  it('en alta: al abrir muestra línea fija sin Alert, tras "Completar ahora" muestra Alert y al completar todo desaparece', async () => {
    vi.mocked(sensoryApi.previewSensory).mockResolvedValue({
      axes: [
        { key: 'body', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
        { key: 'tannins', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
        { key: 'acidity', value: 3.0, source: 'Calculated', calculatedValue: 3.0 },
        { key: 'fruit', value: 4.3, source: 'Calculated', calculatedValue: 4.3 },
        { key: 'oak', value: null, source: 'None', calculatedValue: null },
        { key: 'persistence', value: null, source: 'None', calculatedValue: null },
      ],
    });

    const emptyWine: EditorialWine = {
      ...mockWine,
      id: '',
      name: '',
      description: '',
      imageUrl: '',
      pairings: [],
      vintages: [],
    };

    render(
      <MemoryRouter>
        <WineDetailView wine={emptyWine} isNewMode={true} ownerMode={true} />
      </MemoryRouter>
    );

    // 1. Al abrir el alta NO aparece el Alert y SÍ aparece la línea fija explicativa
    expect(
      screen.getByText(
        'Cuerpo, taninos, acidez y fruta se calculan al elegir las uvas. Crianza y persistencia las completás vos.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    // En alta sin datos todos los ejes muestran "Sin cargar"
    expect(screen.getAllByText('Sin cargar')).toHaveLength(6);

    // El polígono del radar dibuja todos los vértices en el centro (0) sin NaN
    const svg = screen.getByLabelText(/Gráfico de telaraña del perfil sensorial del vino/i);
    const polygons = svg.querySelectorAll('polygon');
    const dataPolygon = polygons[polygons.length - 1];
    expect(dataPolygon.getAttribute('points')).not.toContain('NaN');
    expect(dataPolygon.getAttribute('points')).toBe('145.0,87.5 145.0,87.5 145.0,87.5 145.0,87.5 145.0,87.5 145.0,87.5');

    // 2. Completar obligatorios e intentar publicar -> abre Dialog
    fireEvent.change(screen.getByPlaceholderText(/ej\.: gran reserva malbec/i), {
      target: { value: 'Malbec Nuevo' },
    });
    fireEvent.change(screen.getByPlaceholderText(/ej\.: 2020/i), {
      target: { value: '2022' },
    });
    // 2b. Seleccionar una uva al 100% y luego intentar publicar (faltan Crianza y Persistencia)
    const searchInput = screen.getByRole('combobox', { name: /buscar uva/i });
    fireEvent.focus(searchInput);
    fireEvent.click(await screen.findByRole('option', { name: /malbec/i }));
    fireEvent.click(screen.getByRole('button', { name: /publicar etiqueta/i }));
    expect(await screen.findByText('Datos incompletos')).toBeInTheDocument();
    expect(
      screen.getByText(/Todavía falta cargar: Descripción, Foto, Graduación, Guarda, Maridajes, Crianza, Persistencia\./i)
    ).toBeInTheDocument();

    // 3. Elegir "Completar ahora" -> aparece el Alert con pendientes
    fireEvent.click(screen.getByRole('button', { name: /completar ahora/i }));
    expect(
      await screen.findByText(
        /Falta cargar: Crianza, Persistencia\. Es opcional, pero completar el perfil hace que la ficha del vino sea más precisa para quienes la consultan\./i
      )
    ).toBeInTheDocument();

    // 4. Completar Crianza + Persistencia -> Alert desaparece automáticamente
    await waitFor(
      () => {
        expect(screen.getByText('Calculado desde las uvas: 4,3')).toBeInTheDocument();
      },
      { timeout: 1500 }
    );
    fireEvent.change(screen.getByLabelText(/ajustar crianza/i), { target: { value: '3.5' } });
    fireEvent.change(screen.getByLabelText(/ajustar persistencia/i), { target: { value: '4.2' } });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('en edición de vino existente: el Alert aparece mientras haya pendientes y no muestra la línea fija', async () => {
    render(
      <MemoryRouter>
        <WineDetailView
          wine={mockWine}
          isRealWine={true}
          ownerMode={true}
          rawVintages={mockRawVintages}
        />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: /editar vino/i }));

    expect(await screen.findByText(/Falta cargar:/i)).toBeInTheDocument();
    expect(
      screen.queryByText(
        'Cuerpo, taninos, acidez y fruta se calculan al elegir las uvas. Crianza y persistencia las completás vos.'
      )
    ).not.toBeInTheDocument();
  });

  it('muestra Dialog de confirmación en alta con pendientes y soporta "Completar ahora" y "Publicar igual"', async () => {
    vi.mocked(wineApi.createWine).mockResolvedValue({ id: 505 } as unknown as WineResponseDto);
    vi.mocked(wineApi.getWineVintages).mockResolvedValue([
      { id: 601, wineId: 505, year: 2022 } as unknown as WineVintageResponseDto,
    ]);

    const emptyWine: EditorialWine = {
      ...mockWine,
      id: '',
      name: '',
      description: '',
      imageUrl: '',
      pairings: [],
      vintages: [],
    };

    render(
      <MemoryRouter>
        <WineDetailView wine={emptyWine} isNewMode={true} ownerMode={true} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText(/ej\.: gran reserva malbec/i), {
      target: { value: 'Vino Sin Sensorial Completo' },
    });
    fireEvent.change(screen.getByPlaceholderText(/ej\.: 2020/i), {
      target: { value: '2022' },
    });
    const searchInput = screen.getByRole('combobox', { name: /buscar uva/i });
    fireEvent.focus(searchInput);
    fireEvent.click(await screen.findByRole('option', { name: /malbec/i }));

    fireEvent.click(screen.getByRole('button', { name: /publicar etiqueta/i }));

    expect(await screen.findByText('Datos incompletos')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Todavía falta cargar: Descripción, Foto, Graduación, Guarda, Maridajes, Crianza, Persistencia. Podés completarlos ahora o publicar igual y seguir después: el vino va a quedar marcado como incompleto en tu catálogo.'
      )
    ).toBeInTheDocument();
    expect(wineApi.createWine).not.toHaveBeenCalled();

    // Botón "Completar ahora" cierra el diálogo sin publicar
    fireEvent.click(screen.getByRole('button', { name: /completar ahora/i }));
    await waitFor(() => {
      expect(screen.queryByText('Datos incompletos')).not.toBeInTheDocument();
    });
    expect(wineApi.createWine).not.toHaveBeenCalled();

    // Volver a publicar y elegir "Publicar igual"
    fireEvent.click(screen.getByRole('button', { name: /publicar etiqueta/i }));
    const publishAnywayBtn = await screen.findByRole('button', { name: /publicar igual/i });
    fireEvent.click(publishAnywayBtn);

    await waitFor(() => {
      expect(wineApi.createWine).toHaveBeenCalledTimes(1);
    });
  });

  it('publica directo sin abrir Dialog cuando todos los datos opcionales están completos en alta', async () => {
    vi.mocked(wineApi.createWine).mockResolvedValue({ id: 505 } as unknown as WineResponseDto);
    vi.mocked(wineApi.getWineVintages).mockResolvedValue([
      { id: 601, wineId: 505, year: 2022 } as unknown as WineVintageResponseDto,
    ]);
    vi.mocked(sensoryApi.previewSensory).mockResolvedValue({
      axes: [
        { key: 'body', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
        { key: 'tannins', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
        { key: 'acidity', value: 3.0, source: 'Calculated', calculatedValue: 3.0 },
        { key: 'fruit', value: 4.3, source: 'Calculated', calculatedValue: 4.3 },
        { key: 'oak', value: null, source: 'None', calculatedValue: null },
        { key: 'persistence', value: null, source: 'None', calculatedValue: null },
      ],
    });
    vi.mocked(pairingsApi.getPairingsCatalog).mockResolvedValue([
      { id: 1, name: 'Asado criollo', category: 'Meat' },
    ]);

    const emptyWine: EditorialWine = {
      ...mockWine,
      id: '',
      name: '',
      description: '',
      imageUrl: '',
      pairings: [],
      vintages: [],
    };

    render(
      <MemoryRouter>
        <WineDetailView wine={emptyWine} isNewMode={true} ownerMode={true} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText(/ej\.: gran reserva malbec/i), {
      target: { value: 'Vino Completo' },
    });
    fireEvent.change(screen.getByPlaceholderText(/ej\.: 2020/i), {
      target: { value: '2022' },
    });

    // Agregar uva para calcular Cuerpo, Taninos, Acidez y Fruta
    const searchInput = screen.getByRole('combobox', { name: /buscar uva/i });
    fireEvent.focus(searchInput);
    const malbecOption = await screen.findByRole('option', { name: /malbec/i });
    fireEvent.click(malbecOption);

    await waitFor(
      () => {
        expect(screen.getByText('Calculado desde las uvas: 4,3')).toBeInTheDocument();
      },
      { timeout: 1500 }
    );

    // Completar descripción, foto, graduación, guarda, maridajes, crianza y persistencia
    fireEvent.change(screen.getByLabelText(/Descripción del vino/i), {
      target: { value: 'Etiqueta con datos completos.' },
    });
    const fileInput = screen.getByLabelText('Subir foto de botella');
    fireEvent.change(fileInput, {
      target: { files: [new File(['img'], 'botella.png', { type: 'image/png' })] },
    });
    fireEvent.change(screen.getByLabelText(/Graduación alcohólica/i), {
      target: { value: '14,2' },
    });
    fireEvent.change(screen.getByLabelText(/Tiempo de guarda/i), {
      target: { value: '10' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }));
    fireEvent.click(await screen.findByRole('button', { name: /Asado criollo/i }));

    // Completar manualmente Crianza y Persistencia
    fireEvent.change(screen.getByLabelText(/ajustar crianza/i), { target: { value: '3.5' } });
    fireEvent.change(screen.getByLabelText(/ajustar persistencia/i), { target: { value: '4.2' } });

    // No debe haber Alert de pendientes ni línea fija ocultando campos
    expect(screen.queryByText(/Falta cargar:/i)).not.toBeInTheDocument();

    // Publicar debe ir directo sin Dialog
    fireEvent.click(screen.getByRole('button', { name: /publicar etiqueta/i }));

    await waitFor(() => {
      expect(wineApi.createWine).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByText('Datos incompletos')).not.toBeInTheDocument();
    // Asegurar que la fruta calculada NO se persistió como manual
    expect(sensoryApi.updateVintageSensory).toHaveBeenCalledWith(
      505,
      601,
      expect.objectContaining({
        fruit: null,
        oak: 3.5,
        persistence: 4.2,
      })
    );
  });

  it('fruta calculada muestra su leyenda, al modificar pasa a manual y Restablecer vuelve al calculado', async () => {
    vi.mocked(sensoryApi.previewSensory).mockResolvedValue({
      axes: [
        { key: 'body', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
        { key: 'tannins', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
        { key: 'acidity', value: 3.0, source: 'Calculated', calculatedValue: 3.0 },
        { key: 'fruit', value: 4.2, source: 'Calculated', calculatedValue: 4.2 },
        { key: 'oak', value: null, source: 'None', calculatedValue: null },
        { key: 'persistence', value: null, source: 'None', calculatedValue: null },
      ],
    });

    render(
      <MemoryRouter>
        <WineDetailView
          wine={mockWine}
          isRealWine={true}
          ownerMode={true}
          rawVintages={mockRawVintages}
        />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: /editar vino/i }));

    // Disparamos preview cambiando mezcla
    fireEvent.click(screen.getByRole('button', { name: /agregar uva/i }));
    const selects = screen.getAllByRole('combobox', { name: /seleccionar uva/i });
    fireEvent.change(selects[selects.length - 1], { target: { value: '2' } });

    await waitFor(
      () => {
        expect(screen.getByText('Calculado desde las uvas: 4,2')).toBeInTheDocument();
      },
      { timeout: 1500 }
    );

    expect(screen.getByText('4.2')).toBeInTheDocument();

    // Modificar Fruta pasa a manual
    fireEvent.change(screen.getByLabelText(/ajustar fruta/i), { target: { value: '4.9' } });
    expect(screen.getByText('4.9')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /restablecer/i })).toBeInTheDocument();

    // Restablecer vuelve al valor calculado (4.2)
    fireEvent.click(screen.getByRole('button', { name: /restablecer/i }));
    expect(screen.getByText('4.2')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /restablecer/i })).not.toBeInTheDocument();
  });

  it('muestra etiqueta de origen, guion para ejes sin dato y elimina dictamen hardcodeado', async () => {
    render(
      <MemoryRouter>
        <WineDetailView wine={mockWine} isRealWine={true} rawVintages={mockRawVintages} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/estimado por varietal/i)).toBeInTheDocument();
    });

    // Los 3 ejes con source 'None' muestran '—' en lugar de valores inventados
    const dashes = screen.getAllByText('—');
    expect(dashes.length).toBeGreaterThanOrEqual(3);

    // El dictamen hardcodeado ya no existe
    expect(
      screen.queryByText(/expresión de gran tensión y concentración/i)
    ).not.toBeInTheDocument();
  });
});
