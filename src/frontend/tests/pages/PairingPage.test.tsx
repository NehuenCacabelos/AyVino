import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import PairingPage from '@/pages/PairingPage';
import { ayvinoTheme } from '@/theme/ayvinoTheme';
import * as catalogApi from '@/features/dashboard/api/catalogApi';

vi.mock('@/features/dashboard/api/catalogApi', () => ({
  searchCatalogWines: vi.fn(),
}));

describe('PairingPage (/maridaje) — Rediseño MUI Editorial', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(catalogApi.searchCatalogWines).mockResolvedValue([]);
  });

  const renderPairingPage = (initialEntry = '/maridaje') =>
    render(
      <ThemeProvider theme={ayvinoTheme}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/maridaje" element={<PairingPage />} />
          </Routes>
        </MemoryRouter>
      </ThemeProvider>
    );

  it('renderiza la vista en modo vino sin Copa recomendada y priorizando armonizaciones antes del fundamento', () => {
    renderPairingPage();

    expect(
      screen.getByRole('heading', { level: 1, name: /El Arte del Maridaje/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Malbec' })
    ).toBeInTheDocument();

    expect(screen.queryByText(/Copa recomendada/i)).toBeNull();
    expect(screen.getByText(/Temperatura de servicio/i)).toBeInTheDocument();
    expect(screen.getByText('Acidez')).toBeInTheDocument();
    expect(screen.getByText(/Cuerpo \/ Densidad/i)).toBeInTheDocument();
    expect(screen.getByText('Taninos')).toBeInTheDocument();

    const harmoniesHeading = screen.getByRole('heading', {
      name: /Qué comer con este vino/i,
    });
    const cellarHeading = screen.getByRole('heading', {
      name: /Etiquetas de la Cava \(4\)/i,
    });
    const rationaleLabel = screen.getByText(/Clave de maridaje · Por qué funciona/i);
    const sommelierLabel = screen.getByText(/Tips de sommelier/i);

    expect(
      screen.queryByText(/Cuaderno Enogastronómico AyVino/i)
    ).toBeNull();
    expect(screen.queryByText(/En la práctica:/i)).toBeNull();
    expect(screen.queryByText(/Voz del Sommelier/i)).toBeNull();
    expect(screen.queryByText(/Sabor metálico/i)).toBeNull();
    expect(harmoniesHeading).toBeInTheDocument();
    expect(cellarHeading).toBeInTheDocument();
    expect(rationaleLabel).toBeInTheDocument();
    expect(sommelierLabel).toBeInTheDocument();
    expect(
      rationaleLabel.compareDocumentPosition(harmoniesHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      cellarHeading.compareDocumentPosition(sommelierLabel) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    expect(
      screen.getAllByText(
        /Va excelente con carnes asadas, comidas con salsa y platos bien jugosos/i
      ).length
    ).toBeGreaterThan(0);
    expect(screen.queryByText(/^Copa:/i)).toBeNull();
    expect(screen.queryByText(/Efecto:/i)).toBeNull();
    expect(screen.queryByText(/Textura:/i)).toBeNull();
    expect(screen.queryByText(/Reacción férrica/i)).toBeNull();

    expect(
      screen.getByText(/Combinaciones desaconsejadas/i)
    ).toBeInTheDocument();
    const bottleLinks = screen.getAllByRole('link');
    expect(bottleLinks).toHaveLength(4);
    expect(bottleLinks[0].getAttribute('href')).toMatch(/^\/vinos\//);
  });

  it('permite alternar entre estilos del varietal y cambiar al modo plato', () => {
    renderPairingPage();

    const alturaBtn = screen.getByRole('button', { name: /Perfil de Altura/i });
    fireEvent.click(alturaBtn);
    expect(alturaBtn).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getAllByText(/Ideal para cortes a la brasa con algo de grasa/i).length
    ).toBeGreaterThan(0);

    const pinotOption = screen.getByRole('option', { name: /Pinot Noir/i });
    fireEvent.click(pinotOption);
    expect(
      screen.getAllByText(/Ideal para pescados grasos como salmón o trucha/i).length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/Salmón rosado y trucha patagónica/i).length
    ).toBeGreaterThan(0);

    const foodModeBtn = screen.getByRole('button', { name: /¿Qué vas a comer\?/i });
    fireEvent.click(foodModeBtn);

    expect(
      screen.getByRole('tablist', { name: /Categorías gastronómicas/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('listbox', { name: /Selector de plato/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /^Asado$/i })
    ).toBeInTheDocument();
    expect(screen.queryByText(/Matrimonio/i)).toBeNull();
    expect(screen.queryByText(/porteña/i)).toBeNull();
    expect(screen.queryByText(/Categoría Gastronómica/i)).toBeNull();
    expect(screen.queryByText(/Plato Específico/i)).toBeNull();
    expect(screen.queryByText(/Catálogo real/i)).toBeNull();
    expect(screen.queryByText(/Temperatura de servicio/i)).toBeNull();
    expect(screen.queryByText(/Copa recomendada/i)).toBeNull();
    expect(screen.queryByText(/Por qué funciona esta combinación/i)).toBeNull();
    expect(screen.queryByText(/Voz del Sommelier/i)).toBeNull();
    expect(screen.getByText(/Con qué vinos va bien/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Vinos sugeridos para este plato/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Malbec Tradicional/i })
    ).toBeInTheDocument();
    const foodBottleLinks = screen.getAllByRole('link');
    expect(foodBottleLinks).toHaveLength(4);
    expect(foodBottleLinks[0].getAttribute('href')).toMatch(/^\/vinos\//);
  });

  it('usa las fotos de copa para rosados y naranjos en el selector de cepas', () => {
    renderPairingPage();

    const rosadosNaranjosTab = screen.getByRole('tab', {
      name: /Rosados & Naranjos/i,
    });
    fireEvent.click(rosadosNaranjosTab);

    const rosadoImg = screen.getByRole('img', { name: /Vinos Rosados/i });
    const naranjoImg = screen.getByRole('img', { name: /Vinos Naranjos/i });

    expect(rosadoImg.getAttribute('src')).toContain('copa-vino-rosado');
    expect(naranjoImg.getAttribute('src')).toContain('copa-vino-naranjo');
  });

  it('muestra etiquetas reales desde el catálogo cuando searchCatalogWines retorna resultados', async () => {
    vi.mocked(catalogApi.searchCatalogWines).mockResolvedValue([
      {
        id: 77,
        name: 'Finca Real Malbec',
        wineryName: 'Bodega Andina',
        regionName: 'Gualtallary',
        varietal: 'Malbec',
        vintage: 2021,
        sourceType: 'Official',
      },
      {
        id: 88,
        name: 'Otro Varietal Pinot Noir',
        wineryName: 'Bodega Sur',
        regionName: 'Patagonia',
        varietal: 'Pinot Noir',
        vintage: 2021,
        sourceType: 'Official',
      },
    ]);

    renderPairingPage('/maridaje?mode=wine&wine=malbec');

    expect(await screen.findByText('Finca Real Malbec')).toBeInTheDocument();
    expect(screen.queryByText('Otro Varietal Pinot Noir')).toBeNull();
    expect(screen.queryByText(/Catálogo real/i)).toBeNull();
    const link = screen.getByRole('link', { name: /Finca Real Malbec/i });
    expect(link).toHaveAttribute('href', '/vinos/77');
  });
});
