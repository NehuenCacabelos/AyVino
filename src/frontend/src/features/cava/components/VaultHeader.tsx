import AddIcon from '@mui/icons-material/Add';
import { Box, Button, Stack, Typography } from '@mui/material';

interface VaultHeaderProps {
  userName?: string;
  onAddBottle: () => void;
}

/**
 * VaultHeader Component
 * Encabezado principal de la vista /cava compuesto con primitivos de MUI.
 */
export default function VaultHeader({ userName = 'Usuario', onAddBottle }: VaultHeaderProps) {
  return (
    <Box
      component="section"
      sx={{
        pt: { xs: 1, sm: 2 },
        pb: 3,
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        spacing={3}
        sx={{
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', lg: 'flex-end' },
        }}
      >
        <Box sx={{ maxWidth: 680 }}>
          <Typography
            variant="h1"
            sx={{
              fontSize: { xs: '1.875rem', sm: '2.35rem', lg: '2.85rem' },
              lineHeight: 1.15,
              color: 'text.primary',
              mb: 1,
            }}
          >
            Cava personal de {userName}
          </Typography>

          <Typography
            variant="body1"
            sx={{
              fontSize: { xs: '0.9rem', sm: '1rem' },
              color: 'text.secondary',
              lineHeight: 1.6,
              maxWidth: 580,
            }}
          >
            Aquí podrás llevar el registro de las botellas en tu poder, controlar tu stock y puntuarlas al descorchar.
          </Typography>
        </Box>

        <Button
          type="button"
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={onAddBottle}
          sx={{
            px: 2.5,
            py: 1.25,
            borderRadius: 2,
            fontWeight: 600,
            fontSize: { xs: '0.8rem', sm: '0.875rem' },
            border: '1px solid rgba(244, 63, 94, 0.3)',
            boxShadow: '0 0 24px rgba(114, 47, 55, 0.45)',
            '&:hover': {
              bgcolor: 'primary.dark',
              boxShadow: '0 0 32px rgba(114, 47, 55, 0.65)',
            },
          }}
        >
          Ingresar Lote / Botella
        </Button>
      </Stack>
    </Box>
  );
}
