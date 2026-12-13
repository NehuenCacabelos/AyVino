import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import WineryCatalogToolbar from '@/features/winery/components/WineryCatalogToolbar';

describe('WineryCatalogToolbar', () => {
  it('renderiza el select Datos con opciones Todos y Con datos pendientes y dispara onDataStatusChange', () => {
    const onDataStatusChange = vi.fn();

    render(
      <WineryCatalogToolbar
        searchQuery=""
        onSearchChange={vi.fn()}
        wineType="All"
        onWineTypeChange={vi.fn()}
        grape="All"
        onGrapeChange={vi.fn()}
        year="All"
        onYearChange={vi.fn()}
        vintageStatus="All"
        onVintageStatusChange={vi.fn()}
        dataStatus="All"
        onDataStatusChange={onDataStatusChange}
        sortBy="name_asc"
        onSortByChange={vi.fn()}
        onResetFilters={vi.fn()}
        hasActiveFilters={false}
        availableGrapes={['Malbec']}
        availableYears={[2022]}
      />
    );

    const select = screen.getByLabelText('Filtrar por completitud de datos');
    expect(select).toHaveValue('All');
    expect(screen.getByRole('option', { name: 'Todos' })).toHaveValue('All');
    expect(screen.getByRole('option', { name: 'Con datos pendientes' })).toHaveValue('Incomplete');

    fireEvent.change(select, { target: { value: 'Incomplete' } });
    expect(onDataStatusChange).toHaveBeenCalledWith('Incomplete');
  });
});
