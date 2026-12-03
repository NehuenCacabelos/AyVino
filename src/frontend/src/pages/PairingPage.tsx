import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import { PairingInteractiveHub } from '../features/pairings';

/**
 * PairingPage Component (/maridaje)
 * Guía y selector interactivo bidireccional ("¿Qué vas a tomar?" vs "¿Qué vas a comer?").
 * Compuesta directamente con MUI sobre fondo base oscuro mate de ayvinoTheme.
 */
export default function PairingPage() {
  return (
    <Box
      component="main"
      sx={{
        minHeight: '100vh',
        bgcolor: 'background.default',
        color: 'text.primary',
        display: 'flex',
        flexDirection: 'column',
        pt: { xs: 14, sm: 16 },
        pb: 12,
      }}
    >
      <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3, lg: 4 } }}>
        <Box component="section" id="maridaje" aria-label="El Arte del Maridaje">
          <PairingInteractiveHub />
        </Box>
      </Container>
    </Box>
  );
}
