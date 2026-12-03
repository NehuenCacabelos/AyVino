import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import PairingModeSelector from '@/features/pairings/components/PairingModeSelector';
import { ayvinoTheme } from '@/theme/ayvinoTheme';

describe('PairingModeSelector (MUI)', () => {
  it('renderiza las opciones de vino y comida ocupando el ancho completo', () => {
    render(
      <ThemeProvider theme={ayvinoTheme}>
        <PairingModeSelector currentMode="wine" onModeChange={vi.fn()} />
      </ThemeProvider>
    );

    const group = screen.getByRole('group', {
      name: /Selector de punto de partida para el maridaje/i,
    });
    expect(group).toBeInTheDocument();
    expect(group).toHaveClass('MuiToggleButtonGroup-fullWidth');

    const wineBtn = screen.getByRole('button', { name: /¿Qué vas a tomar\?/i });
    const foodBtn = screen.getByRole('button', { name: /¿Qué vas a comer\?/i });

    expect(wineBtn).toHaveAttribute('aria-pressed', 'true');
    expect(foodBtn).toHaveAttribute('aria-pressed', 'false');
  });

  it('cambia al modo food al hacer clic en "¿Qué vas a comer?" y no emite null al re-clicar el activo', () => {
    const onModeChange = vi.fn();
    render(
      <ThemeProvider theme={ayvinoTheme}>
        <PairingModeSelector currentMode="wine" onModeChange={onModeChange} />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /¿Qué vas a tomar\?/i }));
    expect(onModeChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /¿Qué vas a comer\?/i }));
    expect(onModeChange).toHaveBeenCalledTimes(1);
    expect(onModeChange).toHaveBeenCalledWith('food');
  });
});
