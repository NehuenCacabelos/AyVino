import type { ComponentType, MouseEvent } from 'react';
import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import WineBarIcon from '@mui/icons-material/WineBar';
import type { SvgIconProps } from '@mui/material/SvgIcon';
import type { PairingHubMode } from '../hooks/usePairingParams';

interface PairingModeSelectorProps {
  currentMode: PairingHubMode;
  onModeChange: (mode: PairingHubMode) => void;
}

interface ModeOption {
  id: PairingHubMode;
  label: string;
  shortLabel: string;
  Icon: ComponentType<SvgIconProps>;
}

const MODES: readonly ModeOption[] = [
  { id: 'wine', label: '¿Qué vas a tomar?', shortLabel: 'Tomar', Icon: WineBarIcon },
  { id: 'food', label: '¿Qué vas a comer?', shortLabel: 'Comer', Icon: RestaurantIcon },
];

/**
 * PairingModeSelector Component
 * Selector exclusivo de ancho completo compuesto directamente con MUI ToggleButtonGroup.
 * Estética sobria Cava Nocturna integrada a ayvinoTheme.
 */
export default function PairingModeSelector({
  currentMode,
  onModeChange,
}: PairingModeSelectorProps) {
  const handleModeChange = (
    _event: MouseEvent<HTMLElement>,
    nextMode: PairingHubMode | null
  ) => {
    if (nextMode !== null) {
      onModeChange(nextMode);
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      <ToggleButtonGroup
        exclusive
        fullWidth
        value={currentMode}
        onChange={handleModeChange}
        aria-label="Selector de punto de partida para el maridaje"
        sx={{
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1.5,
          p: 0.75,
          gap: 0.75,
          boxShadow: 'none',
          '& .MuiToggleButtonGroup-grouped': {
            borderRadius: 1,
            border: '1px solid transparent',
            m: 0,
          },
        }}
      >
        {MODES.map(({ id, label, shortLabel, Icon }) => {
          const isWine = id === 'wine';
          const selectedBg = isWine
            ? 'rgba(114, 47, 55, 0.26)'
            : 'rgba(180, 140, 54, 0.16)';
          const selectedHoverBg = isWine
            ? 'rgba(114, 47, 55, 0.34)'
            : 'rgba(180, 140, 54, 0.24)';
          const selectedBorder = isWine
            ? 'rgba(159, 18, 57, 0.38)'
            : 'rgba(180, 140, 54, 0.35)';
          const selectedColor = isWine ? '#ebd8db' : '#ece0c4';

          return (
            <ToggleButton
              key={id}
              value={id}
              id={`tab-${id}`}
              aria-controls="pairing-panel"
              disableRipple={false}
              sx={{
                py: 1.5,
                px: { xs: 2, sm: 3 },
                gap: 1.25,
                textTransform: 'none',
                color: 'text.secondary',
                bgcolor: 'transparent',
                boxShadow: 'none',
                transition: 'background-color 180ms ease, color 180ms ease, border-color 180ms ease',
                '&:hover': {
                  bgcolor: 'rgba(255, 255, 255, 0.04)',
                  color: 'text.primary',
                },
                '&.Mui-selected': {
                  bgcolor: selectedBg,
                  color: selectedColor,
                  borderColor: selectedBorder,
                  boxShadow: 'none',
                },
                '&.Mui-selected:hover': {
                  bgcolor: selectedHoverBg,
                },
              }}
            >
              <Icon
                sx={{
                  fontSize: 18,
                  opacity: currentMode === id ? 0.9 : 0.55,
                  flexShrink: 0,
                }}
              />
              <Typography
                component="span"
                variant="body1"
                sx={{
                  display: { xs: 'none', sm: 'inline' },
                  fontSize: '0.95rem',
                  fontWeight: 500,
                }}
              >
                {label}
              </Typography>
              <Typography
                component="span"
                variant="body2"
                sx={{
                  display: { xs: 'inline', sm: 'none' },
                  fontSize: '0.9rem',
                  fontWeight: 500,
                }}
              >
                {shortLabel}
              </Typography>
            </ToggleButton>
          );
        })}
      </ToggleButtonGroup>
    </Box>
  );
}
