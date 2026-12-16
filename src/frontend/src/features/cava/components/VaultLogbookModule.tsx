import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  Typography,
} from '@mui/material';
import { Link } from 'react-router-dom';
import type { TastingLogEntry } from '../types';

interface VaultLogbookModuleProps {
  entries: TastingLogEntry[];
  profileHistoryPath?: string;
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
}

/**
 * VaultLogbookModule Component
 * Sección limpia de Historial de Descorches sin doble encapsulado ni amarillos saturados,
 * compuesta con MUI y con navegación directa a la pestaña de historial en el perfil.
 */
export default function VaultLogbookModule({
  entries,
  profileHistoryPath = '/perfil?tab=historial',
}: VaultLogbookModuleProps) {
  const latest = entries[0];

  if (!latest) {
    return null;
  }

  return (
    <Box component="section" sx={{ pt: 1 }}>
      <Stack spacing={2.5}>
        {/* Encabezado limpio estilo "Tus botellas" */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            pb: 1.5,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
            <MenuBookIcon sx={{ fontSize: 20, color: '#d48a94' }} />
            <Box>
              <Typography
                variant="h2"
                sx={{
                  fontSize: { xs: '1.5rem', sm: '1.85rem' },
                  color: 'text.primary',
                  lineHeight: 1.15,
                }}
              >
                Historial de descorches
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Última reseña de cata registrada
              </Typography>
            </Box>
          </Stack>

          <Button
            component={Link}
            to={profileHistoryPath}
            variant="outlined"
            size="small"
            endIcon={<ArrowForwardIcon fontSize="small" />}
            sx={{
              borderRadius: '6px',
              borderColor: 'rgba(255, 255, 255, 0.22)',
              color: 'text.primary',
              fontSize: '0.8rem',
              px: 1.75,
              py: 0.75,
              '&:hover': {
                borderColor: 'rgba(212, 138, 148, 0.65)',
                bgcolor: 'rgba(114, 47, 55, 0.16)',
              },
            }}
          >
            Ver {entries.length} {entries.length === 1 ? 'nota registrada' : 'notas registradas'}
          </Button>
        </Stack>

        {/* Única tarjeta sutil para la última nota */}
        <Card
          sx={{
            bgcolor: '#121216',
            borderRadius: '8px',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <CardContent sx={{ p: { xs: 2.25, sm: 2.75 }, '&:last-child': { pb: { xs: 2.25, sm: 2.75 } } }}>
            <Stack spacing={1.5}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                sx={{
                  justifyContent: 'space-between',
                  alignItems: { xs: 'flex-start', sm: 'center' },
                  pb: 1.25,
                  borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                }}
              >
                <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                  <Typography variant="h4" sx={{ fontSize: '1.15rem', color: 'text.primary' }}>
                    {latest.wineName}
                  </Typography>
                  <Chip
                    size="small"
                    label={latest.criticScore}
                    sx={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: '0.6875rem',
                      fontWeight: 600,
                      bgcolor: 'rgba(114, 47, 55, 0.22)',
                      color: '#e5b8be',
                      border: '1px solid rgba(212, 138, 148, 0.25)',
                    }}
                  />
                </Stack>

                <Typography
                  sx={{
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: '0.6875rem',
                    color: 'text.secondary',
                  }}
                >
                  {latest.uncorkDate}
                </Typography>
              </Stack>

              <Typography
                variant="body2"
                sx={{
                  color: 'text.primary',
                  fontStyle: 'italic',
                  lineHeight: 1.65,
                  opacity: 0.9,
                }}
              >
                &ldquo;{latest.notes}&rdquo;
              </Typography>

              <Stack
                direction="row"
                spacing={1.25}
                sx={{
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: '0.6875rem',
                  color: 'text.secondary',
                  pt: 0.25,
                }}
              >
                <Box component="span">VISTA: {latest.sight}</Box>
                <Box component="span">·</Box>
                <Box component="span" sx={{ color: '#c9a96e' }}>
                  {latest.agingRemaining}
                </Box>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}
