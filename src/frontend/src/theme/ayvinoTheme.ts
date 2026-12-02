import { createTheme } from '@mui/material/styles';

/**
 * Tema MUI oficial de AyVino ("Cava Nocturna & Revista Editorial").
 * Centraliza paleta cromática, tipografía y defaults de componentes en convivencia con Tailwind v4.
 */
export const ayvinoTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#722f37',
      light: '#9f1239',
      dark: '#4f131f',
      contrastText: '#f5f5f5',
    },
    secondary: {
      main: '#fbbf24',
      light: '#fde68a',
      dark: '#b48c36',
      contrastText: '#0d0d0f',
    },
    background: {
      default: '#0d0d0f',
      paper: '#141417',
    },
    text: {
      primary: '#e5e1e4',
      secondary: '#a18c8c',
    },
    error: {
      main: '#fb7185',
      dark: '#be123c',
    },
    warning: {
      main: '#fbbf24',
      dark: '#b45309',
    },
    success: {
      main: '#34d399',
      dark: '#15803d',
    },
    divider: 'rgba(255, 255, 255, 0.08)',
  },
  typography: {
    fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
    h1: {
      fontFamily: '"EB Garamond", "Cormorant Garamond", "Fraunces", Georgia, serif',
      fontWeight: 600,
      letterSpacing: '-0.02em',
    },
    h2: {
      fontFamily: '"EB Garamond", "Cormorant Garamond", "Fraunces", Georgia, serif',
      fontWeight: 600,
      letterSpacing: '-0.02em',
    },
    h3: {
      fontFamily: '"EB Garamond", "Cormorant Garamond", "Fraunces", Georgia, serif',
      fontWeight: 600,
      letterSpacing: '-0.015em',
    },
    h4: {
      fontFamily: '"EB Garamond", "Cormorant Garamond", "Fraunces", Georgia, serif',
      fontWeight: 600,
    },
    overline: {
      fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
      letterSpacing: '0.18em',
      fontSize: '0.6875rem',
      fontWeight: 500,
    },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid rgba(255, 255, 255, 0.08)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
        },
      },
    },
  },
});
