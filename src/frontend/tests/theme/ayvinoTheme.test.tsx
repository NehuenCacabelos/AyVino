import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { ayvinoTheme } from '@/theme/ayvinoTheme';

describe('ayvinoTheme', () => {
  it('define modo dark con la paleta Cava Nocturna y tipografía editorial', () => {
    expect(ayvinoTheme.palette.mode).toBe('dark');
    expect(ayvinoTheme.palette.primary.main).toBe('#722f37');
    expect(ayvinoTheme.palette.secondary.main).toBe('#fbbf24');
    expect(ayvinoTheme.palette.background.default).toBe('#0d0d0f');
    expect(ayvinoTheme.palette.background.paper).toBe('#141417');
    expect(ayvinoTheme.typography.fontFamily).toContain('Plus Jakarta Sans');
  });

  it('renderiza componentes MUI bajo ThemeProvider sin errores', () => {
    render(
      <ThemeProvider theme={ayvinoTheme}>
        <Typography variant="h1">El Arte del Maridaje</Typography>
        <Button variant="contained" color="primary">
          Explorar
        </Button>
      </ThemeProvider>
    );

    expect(screen.getByRole('heading', { name: 'El Arte del Maridaje' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Explorar' })).toBeInTheDocument();
  });
});
