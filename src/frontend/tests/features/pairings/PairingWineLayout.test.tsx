import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { ayvinoTheme } from '../../../src/theme/ayvinoTheme';
import PairingWineSelector from '../../../src/features/pairings/components/PairingWineSelector';
import PairingDossierView from '../../../src/features/pairings/components/PairingDossierView';
import { getAllWineVarieties } from '../../../src/data/pairingsData';

vi.mock('../../../src/features/pairings/hooks/usePairingRealWines', () => ({
  usePairingRealWines: () => ({
    realWines: [],
    isLoading: false,
    hasLoaded: true,
    error: null,
  }),
}));

function renderWithTheme(ui: React.ReactElement) {
  return render(
    <ThemeProvider theme={ayvinoTheme}>
      <MemoryRouter>{ui}</MemoryRouter>
    </ThemeProvider>
  );
}

describe('Pairings layout & grape selector', () => {
  it('PairingWineSelector renders only grape names without shortTag profile subtitles', () => {
    const malbec = getAllWineVarieties().find((w) => w.id === 'malbec');
    expect(malbec?.shortTag).toBeTruthy();

    renderWithTheme(
      <PairingWineSelector selectedWineId="malbec" onSelectWine={vi.fn()} />
    );

    expect(screen.getByText('Malbec')).toBeInTheDocument();
    if (malbec?.shortTag) {
      expect(screen.queryByText(malbec.shortTag)).not.toBeInTheDocument();
    }
  });

  it('PairingDossierView places Clave de maridaje before Qué comer con este vino and Tips de sommelier at the bottom', () => {
    const malbec = getAllWineVarieties().find((w) => w.id === 'malbec');
    expect(malbec).toBeDefined();

    renderWithTheme(
      <PairingDossierView
        mode="wine"
        wine={malbec}
        activeStyleId={malbec!.styles[0].styleId}
        onSelectStyle={vi.fn()}
        onSelectWine={vi.fn()}
        onSelectFood={vi.fn()}
      />
    );

    const tanninsLabel = screen.getByText('Taninos');
    const fundamentoHeading = screen.getByText(/Clave de maridaje · Por qué funciona/i);
    const foodHeading = screen.getByText(/Qué comer con este vino/i);
    const tipsHeading = screen.getByText(/Tips de sommelier/i);

    expect(
      tanninsLabel.compareDocumentPosition(fundamentoHeading) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      fundamentoHeading.compareDocumentPosition(foodHeading) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      foodHeading.compareDocumentPosition(tipsHeading) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });
});
