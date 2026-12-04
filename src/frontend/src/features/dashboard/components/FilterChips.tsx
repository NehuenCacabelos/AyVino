import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import { QUICK_FILTER_CHIPS } from '../utils/filterState';

interface FilterChipsProps {
  activeChip?: string;
  onSelectChip?: (chip: string) => void;
}

/**
 * FilterChips Component (Material UI · Cava Nocturna)
 * Fila única de chips rápidos del catálogo compuesta directamente con <Chip> de MUI.
 * Componente 100% controlado: el estado reside en el contenedor padre.
 */
export default function FilterChips({
  activeChip = 'Todos',
  onSelectChip,
}: FilterChipsProps) {
  return (
    <Box
      sx={{
        width: '100%',
        overflowX: { xs: 'auto', md: 'visible' },
        py: 0.5,
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' },
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        role="group"
        aria-label="Filtros rápidos del catálogo"
        sx={{
          width: { xs: 'max-content', md: '100%' },
          mx: 'auto',
          alignItems: 'center',
          justifyContent: { xs: 'flex-start', md: 'center' },
          flexWrap: 'nowrap',
        }}
      >
        {QUICK_FILTER_CHIPS.map((chip, index) => {
          const isSelected = activeChip === chip;

          return (
            <Box
              key={chip}
              sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, flexShrink: 0 }}
            >
              {index === 5 && (
                <Divider
                  orientation="vertical"
                  flexItem
                  aria-hidden="true"
                  sx={{
                    height: 16,
                    alignSelf: 'center',
                    mx: 0.25,
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                  }}
                />
              )}

              <Chip
                label={chip}
                size="small"
                clickable
                variant="outlined"
                aria-pressed={isSelected}
                onClick={() => onSelectChip?.(chip)}
                sx={{
                  height: 32,
                  borderRadius: '9999px',
                  px: 0.75,
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  transition: 'all 160ms ease',
                  bgcolor: isSelected ? 'rgba(114, 47, 55, 0.36)' : 'rgba(20, 20, 23, 0.55)',
                  borderColor: isSelected
                    ? 'rgba(190, 18, 60, 0.55)'
                    : 'rgba(255, 255, 255, 0.09)',
                  color: isSelected ? '#fecdd3' : '#a3a3a3',
                  '&:hover': {
                    bgcolor: isSelected
                      ? 'rgba(114, 47, 55, 0.48)'
                      : 'rgba(255, 255, 255, 0.06)',
                    borderColor: isSelected
                      ? 'rgba(225, 29, 72, 0.65)'
                      : 'rgba(255, 255, 255, 0.18)',
                    color: isSelected ? '#ffe4e6' : '#e5e5e5',
                  },
                }}
              />
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}
