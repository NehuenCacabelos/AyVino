import { RouterProvider } from 'react-router-dom';
import { StyledEngineProvider, ThemeProvider } from '@mui/material/styles';
import { router } from './routes/AppRoutes';
import { ayvinoTheme } from './theme/ayvinoTheme';

/**
 * Entrada Principal de la Aplicación AyVino.
 * Configura el motor de estilos MUI en capa CSS (@layer mui) y la navegación mediante Data Routers.
 */
export default function App() {
  return (
    <StyledEngineProvider enableCssLayer>
      <ThemeProvider theme={ayvinoTheme}>
        <RouterProvider router={router} />
      </ThemeProvider>
    </StyledEngineProvider>
  );
}
