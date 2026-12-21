import { useState, type MouseEvent } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import {
  QUICK_FILTER_CHIPS,
  RATING_FILTER_OPTIONS,
} from '../utils/filterState';

interface FilterChipsProps {
  activeChip?: string;
  onSelectChip?: (chip: string) => void;
  minRating?: number | null;
  maxRating?: number | null;
  onSelectMinRating?: (minRating: number | null) => void;
  onSelectRatingRange?: (minRating: number | null, maxRating: number | null) => void;
}

/**
 * FilterChips Component (Material UI · Cava Nocturna)
 * Fila única de chips rápidos del catálogo compuesta directamente con <Chip> de MUI,
 * más selector desplegable de Puntaje ★ combinable con el filtro activo.
 */
export default function FilterChips({
  activeChip = 'Todos',
  onSelectChip,
  minRating = null,
  maxRating = null,
  onSelectMinRating,
  onSelectRatingRange,
}: FilterChipsProps) {
  const [ratingAnchorEl, setRatingAnchorEl] = useState<HTMLElement | null>(null);
  const isRatingMenuOpen = Boolean(ratingAnchorEl);
  const isRatingActive = minRating !== null || maxRating !== null;

  const ratingLabel =
    minRating !== null
      ? `${minRating.toFixed(1)}+`
      : maxRating !== null
        ? `≤ ${maxRating.toFixed(1)}`
        : 'Puntaje';

  const handleOpenRatingMenu = (event: MouseEvent<HTMLElement>) => {
    setRatingAnchorEl(event.currentTarget);
  };

  const handleCloseRatingMenu = () => {
    setRatingAnchorEl(null);
  };

  const handlePickRating = (nextMin: number | null, nextMax: number | null) => {
    if (onSelectRatingRange) {
      onSelectRatingRange(nextMin, nextMax);
    } else {
      onSelectMinRating?.(nextMin);
    }
    handleCloseRatingMenu();
  };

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

        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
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

          <Chip
            icon={<StarRoundedIcon sx={{ fontSize: '15px !important', color: '#fbbf24 !important' }} />}
            deleteIcon={
              <KeyboardArrowDownRoundedIcon
                sx={{
                  fontSize: '16px !important',
                  color: isRatingActive ? '#fecdd3 !important' : '#a3a3a3 !important',
                }}
              />
            }
            onDelete={handleOpenRatingMenu}
            label={ratingLabel}
            size="small"
            clickable
            variant="outlined"
            aria-haspopup="menu"
            aria-expanded={isRatingMenuOpen}
            aria-label={`Filtrar por puntaje: ${ratingLabel}`}
            onClick={handleOpenRatingMenu}
            sx={{
              height: 32,
              borderRadius: '9999px',
              px: 0.5,
              fontSize: '0.72rem',
              fontWeight: 600,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              transition: 'all 160ms ease',
              bgcolor: isRatingActive ? 'rgba(114, 47, 55, 0.36)' : 'rgba(20, 20, 23, 0.55)',
              borderColor: isRatingActive
                ? 'rgba(190, 18, 60, 0.55)'
                : 'rgba(255, 255, 255, 0.09)',
              color: isRatingActive ? '#fecdd3' : '#a3a3a3',
              '&:hover': {
                bgcolor: isRatingActive
                  ? 'rgba(114, 47, 55, 0.48)'
                  : 'rgba(255, 255, 255, 0.06)',
                borderColor: isRatingActive
                  ? 'rgba(225, 29, 72, 0.65)'
                  : 'rgba(255, 255, 255, 0.18)',
                color: isRatingActive ? '#ffe4e6' : '#e5e5e5',
              },
            }}
          />

          <Menu
            anchorEl={ratingAnchorEl}
            open={isRatingMenuOpen}
            onClose={handleCloseRatingMenu}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            slotProps={{
              paper: {
                sx: {
                  mt: 1,
                  minWidth: 190,
                  bgcolor: '#16161a',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: 2.5,
                  color: '#e5e5e5',
                  boxShadow: '0 18px 38px -12px rgba(0, 0, 0, 0.8)',
                },
              },
            }}
          >
            {RATING_FILTER_OPTIONS.map((option) => {
              const selected = minRating === option.minRating && maxRating === option.maxRating;
              return (
                <MenuItem
                  key={option.label}
                  selected={selected}
                  onClick={() => handlePickRating(option.minRating, option.maxRating)}
                  sx={{
                    fontSize: '0.8rem',
                    py: 1,
                    '&.Mui-selected': {
                      bgcolor: 'rgba(114, 47, 55, 0.28)',
                      color: '#fecdd3',
                    },
                    '&.Mui-selected:hover': {
                      bgcolor: 'rgba(114, 47, 55, 0.4)',
                    },
                  }}
                >
                  <ListItemText
                    primary={option.label}
                    slotProps={{
                      primary: { sx: { fontSize: '0.8rem', fontWeight: selected ? 600 : 400 } },
                    }}
                  />
                  {selected && <CheckRoundedIcon sx={{ fontSize: 16, ml: 1.5, color: '#fecdd3' }} />}
                </MenuItem>
              );
            })}
          </Menu>
        </Box>
      </Stack>
    </Box>
  );
}
