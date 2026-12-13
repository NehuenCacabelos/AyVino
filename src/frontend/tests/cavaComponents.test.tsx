import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { ayvinoTheme } from '../src/theme/ayvinoTheme';
import VaultHeader from '../src/features/cava/components/VaultHeader';
import VaultVitals from '../src/features/cava/components/VaultVitals';
import VaultTabs from '../src/features/cava/components/VaultTabs';
import VaultLogbookModule from '../src/features/cava/components/VaultLogbookModule';
import CavaUncorkDialog from '../src/features/cava/components/CavaUncorkDialog';
import DashboardWineCard from '../src/features/dashboard/components/DashboardWineCard';
import type { CellarVitals, CellarWine } from '../src/features/cava/types';
import type { DashboardWine } from '../src/types/wine';

const mockGetMyVintageReview = vi.fn();

vi.mock('../src/features/wines', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/features/wines')>();
  return {
    ...actual,
    getMyVintageReview: (...args: unknown[]) => mockGetMyVintageReview(...args),
  };
});

function renderWithTheme(ui: React.ReactElement) {
  return render(
    <ThemeProvider theme={ayvinoTheme}>
      <MemoryRouter>{ui}</MemoryRouter>
    </ThemeProvider>
  );
}

describe('Cava refactored components', () => {
  beforeEach(() => {
    mockGetMyVintageReview.mockReset();
  });

  it('VaultHeader renders dynamic user title and updated subtitle', () => {
    const onAdd = vi.fn();
    renderWithTheme(<VaultHeader userName="Nehuen" onAddBottle={onAdd} />);

    expect(screen.getByRole('heading', { name: /Cava personal de Nehuen/i })).toBeInTheDocument();
    expect(
      screen.getByText(/Aquí podrás llevar el registro de las botellas en tu poder/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ingresar Lote \/ Botella/i }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('VaultVitals renders Rosados, all varietal segments, and interactive oldest vintage card', () => {
    const onOldestClick = vi.fn();
    const vitals: CellarVitals = {
      totalBottles: 5,
      redsCount: 2,
      whitesCount: 2,
      roseCount: 1,
      sparklingCount: 0,
      othersCount: 0,
      optimalCount: 2,
      dominantVarietal: 'Malbec · Sauvignon Blanc',
      dominantVarietalPercentage: 40,
      undeclaredGrapeBottles: 0,
      varietalSegments: [
        { name: 'Malbec', percentage: 40, bottleCount: 2, wineType: 'Red', color: '#722F37', opacity: 1 },
        { name: 'Sauvignon Blanc', percentage: 40, bottleCount: 2, wineType: 'White', color: '#a3e635', opacity: 1 },
        { name: 'Pinot Noir', percentage: 20, bottleCount: 1, wineType: 'Rose', color: '#fb7185', opacity: 1 },
      ],
      oldestVintage: 2018,
      oldestVintageAgingYears: 8,
      oldestVintageWines: [
        { id: 'w-1', name: 'Catena Zapata' },
        { id: 'w-2', name: 'Rutini Reserva' },
      ],
    };

    renderWithTheme(<VaultVitals vitals={vitals} onOldestVintageClick={onOldestClick} />);

    expect(screen.getByText('2 Tintos')).toBeInTheDocument();
    expect(screen.getByText('2 Blancos')).toBeInTheDocument();
    expect(screen.getByText('1 Rosados')).toBeInTheDocument();
    expect(screen.getByText('Malbec 40%')).toBeInTheDocument();
    expect(screen.getByText('Sauvignon Blanc 40%')).toBeInTheDocument();
    expect(screen.getByText('Pinot Noir 20%')).toBeInTheDocument();
    expect(screen.getByText('Catena Zapata y Rutini Reserva')).toBeInTheDocument();

    const oldestBtn = screen.getByRole('button', { name: /Ir a la añada más antigua/i });
    fireEvent.click(oldestBtn);
    expect(onOldestClick).toHaveBeenCalledTimes(1);
  });

  it('DashboardWineCard in cava mode hides favorite heart, shows stock badge and Descorchar button', () => {
    const onUncork = vi.fn();
    const wine: DashboardWine = {
      id: '42',
      wineId: 42,
      wineVintageId: 101,
      name: 'Angelica Zapata Malbec',
      winery: 'Catena Zapata',
      region: 'Mendoza',
      varietal: 'Malbec',
      vintage: 2019,
      rating: 4.5,
      bottle: 'red-burgundy',
      units: 3,
    };

    renderWithTheme(
      <DashboardWineCard wine={wine} mode="cava" onUncork={onUncork} isHighlighted />
    );

    expect(screen.queryByLabelText(/favoritos/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('cava-stock-badge')).toHaveTextContent('3 botellas');

    const uncorkBtn = screen.getByRole('button', { name: /Descorchar/i });
    fireEvent.click(uncorkBtn);
    expect(onUncork).toHaveBeenCalledWith(wine);
  });

  it('VaultTabs renders MUI type filter chips and triggers clear filters', () => {
    const onTypeChange = vi.fn();
    const onClear = vi.fn();

    renderWithTheme(
      <VaultTabs
        totalCount={4}
        filteredCount={1}
        sortOption="default"
        onSortChange={vi.fn()}
        grapeFilter="all"
        onGrapeFilterChange={vi.fn()}
        vintageFilter="all"
        onVintageFilterChange={vi.fn()}
        typeFilter="Rose"
        onTypeFilterChange={onTypeChange}
        availableGrapes={['Malbec', 'Sauvignon Blanc']}
        availableVintages={[2022, 2019]}
        onClearFilters={onClear}
      />
    );

    expect(screen.getByText('1 de 4')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Blanco'));
    expect(onTypeChange).toHaveBeenCalledWith('White');

    fireEvent.click(screen.getByRole('button', { name: /Limpiar filtros/i }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('CavaUncorkDialog shows read-only existing review without allowing duplicate submission', async () => {
    mockGetMyVintageReview.mockResolvedValue({
      id: 77,
      wineVintageId: 101,
      userId: 1,
      userName: 'Nehuen',
      rating: 4.5,
      comment: 'Excelente estructura y taninos sedosos.',
      createdAt: '2026-10-01T00:00:00Z',
    });

    const onConfirm = vi.fn();
    const cellarWine: CellarWine = {
      id: 'api-item-101',
      wineId: 42,
      wineVintageId: 101,
      name: 'Rutini Malbec',
      winery: 'Rutini',
      region: 'Uco',
      varietal: 'Malbec',
      vintage: 2019,
      rating: 90,
      units: 2,
      location: '—',
      agingStatus: 'optimal',
      agingStatusLabel: 'Ventana Óptima',
      isJewel: false,
      bottle: 'red-burgundy',
    };

    renderWithTheme(
      <CavaUncorkDialog
        wine={cellarWine}
        userName="Nehuen"
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('existing-review-readonly')).toBeInTheDocument();
    });
    expect(screen.getByText('Excelente estructura y taninos sedosos.')).toBeInTheDocument();
    expect(screen.getByText('4,5')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Aumentar cantidad'));
    expect(screen.getByTestId('uncork-quantity-value')).toHaveTextContent('2');

    fireEvent.click(screen.getByRole('button', { name: /Confirmar descorche/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      expect.objectContaining({
        quantity: 2,
        rating: null,
        hasExistingReview: true,
      })
    );
  });

  it('CavaUncorkDialog allows editing an existing review when clicking Editar reseña', async () => {
    mockGetMyVintageReview.mockResolvedValue({
      id: 77,
      wineVintageId: 101,
      userId: 1,
      userName: 'Nehuen',
      rating: 4.5,
      comment: 'Comentario previo',
      createdAt: '2026-10-01T00:00:00Z',
    });

    const onConfirm = vi.fn();
    const cellarWine: CellarWine = {
      id: 'api-item-101',
      wineId: 42,
      wineVintageId: 101,
      name: 'Rutini Malbec',
      winery: 'Rutini',
      region: 'Uco',
      varietal: 'Malbec',
      vintage: 2019,
      rating: 90,
      units: 2,
      location: '—',
      agingStatus: 'optimal',
      agingStatusLabel: 'Ventana Óptima',
      isJewel: false,
      bottle: 'red-burgundy',
    };

    renderWithTheme(
      <CavaUncorkDialog
        wine={cellarWine}
        userName="Nehuen"
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Editar reseña/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Editar reseña/i }));

    const commentInput = screen.getByLabelText(/Notas de cata \/ comentario/i);
    fireEvent.change(commentInput, { target: { value: 'Comentario actualizado en cava' } });

    fireEvent.click(screen.getByRole('button', { name: /Confirmar descorche/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      expect.objectContaining({
        quantity: 1,
        rating: 4.5,
        tastingNotes: 'Comentario actualizado en cava',
        hasExistingReview: true,
        existingReviewId: 77,
        isEditingExistingReview: true,
      })
    );
  });

  it('VaultLogbookModule renders clean section with outlined link to profile history tab', () => {
    renderWithTheme(
      <VaultLogbookModule
        profileHistoryPath="/perfil/nehuen?tab=historial"
        entries={[
          {
            id: 'uncork-1',
            wineName: 'Malbec Rosé (2023)',
            criticScore: 'TU RESEÑA 4,0 ★',
            uncorkDate: 'DESCORCHADO EL 12 DE DICIEMBRE, 2026',
            notes: 'Fresco y frutado.',
            sight: 'Límpido y brillante',
            agingRemaining: 'Bodega Norton',
            ratingValue: 4,
          },
        ]}
      />
    );

    expect(screen.getByRole('heading', { name: /Historial de descorches/i })).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /Ver 1 nota registrada/i });
    expect(link).toHaveAttribute('href', '/perfil/nehuen?tab=historial');
  });
});
