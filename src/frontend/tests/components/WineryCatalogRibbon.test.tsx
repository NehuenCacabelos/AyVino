import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import WineryCatalogRibbon from '@/features/winery/components/WineryCatalogRibbon';
import type { WineryCatalogTotalsDto } from '@/features/winery/types/catalog';

describe('WineryCatalogRibbon', () => {
  const totals: WineryCatalogTotalsDto = {
    labels: 12,
    vintages: 25,
    vintagesApproved: 18,
    vintagesPending: 5,
    vintagesRejected: 2,
    labelsIncomplete: 3,
  };

  it('cuando la bodega esta pendiente oculta la cuarta card y no muestra Borradores, Publicadas ni Rechazadas', () => {
    const { container } = render(
      <WineryCatalogRibbon totals={totals} isWineryPending={true} />
    );

    expect(screen.getByText('Etiquetas')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();

    expect(screen.getByText('Cosechas')).toBeInTheDocument();
    expect(screen.getByText('25')).toBeInTheDocument();

    expect(screen.getByText('En revisión')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();

    // No debe mostrar Publicadas, Añadas totales, Borradores ni Rechazadas
    expect(screen.queryByText('Publicadas')).not.toBeInTheDocument();
    expect(screen.queryByText('Añadas totales')).not.toBeInTheDocument();
    expect(screen.queryByText('Borradores')).not.toBeInTheDocument();
    expect(screen.queryByText('Rechazadas')).not.toBeInTheDocument();

    // La grilla debe reacomodarse a 3 columnas
    const gridEl = container.firstElementChild;
    expect(gridEl?.className).toContain('md:grid-cols-3');
  });

  it('cuando la bodega esta aprobada muestra 4 cards incluyendo Rechazadas', () => {
    const { container } = render(
      <WineryCatalogRibbon totals={totals} isWineryPending={false} />
    );

    expect(screen.getByText('Etiquetas')).toBeInTheDocument();
    expect(screen.getByText('Cosechas')).toBeInTheDocument();
    expect(screen.getByText('En revisión')).toBeInTheDocument();

    // No debe mostrar Publicadas ni Añadas totales
    expect(screen.queryByText('Publicadas')).not.toBeInTheDocument();
    expect(screen.queryByText('Añadas totales')).not.toBeInTheDocument();

    // Muestra la cuarta card de Rechazadas sin col-span-2
    expect(screen.getByText('Rechazadas')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.queryByText('Borradores')).not.toBeInTheDocument();

    // La grilla debe mantener 4 columnas en desktop
    const gridEl = container.firstElementChild;
    expect(gridEl?.className).toContain('lg:grid-cols-4');
  });
});
