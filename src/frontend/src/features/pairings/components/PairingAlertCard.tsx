import type { MouseEvent } from 'react';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import type { EnrichedChemicalClash } from '../../../data/pairingsData';

interface PairingAlertCardProps {
  clash: EnrichedChemicalClash;
  onSelectWine?: (id: string, anchor?: string, fromLabel?: string) => void;
}

/**
 * PairingAlertCard Component
 * Nota editorial neutra sobre combinaciones que conviene evitar, con alternativa sugerida.
 */
export function PairingAlertCard({
  clash,
  onSelectWine,
}: PairingAlertCardProps) {
  const handleWineClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (clash.suggestedWineId && onSelectWine) {
      onSelectWine(clash.suggestedWineId, undefined, `Alerta: ${clash.target}`);
    }
  };

  const formattedReason = clash.reason
    ? clash.reason.charAt(0).toUpperCase() + clash.reason.slice(1)
    : '';

  return (
    <Stack
      spacing={1.15}
      sx={{
        p: { xs: 1.75, sm: 2.15 },
        borderRadius: 1.25,
        bgcolor: 'rgba(255, 255, 255, 0.015)',
        border: '1px solid',
        borderColor: 'divider',
        borderLeft: '2px solid rgba(114, 47, 55, 0.52)',
      }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
        <WarningAmberIcon sx={{ fontSize: 16, color: 'rgba(214, 180, 120, 0.72)', flexShrink: 0 }} />
        <Typography
          variant="h5"
          sx={{
            fontFamily: 'h1.fontFamily',
            fontSize: '1.125rem',
            fontWeight: 600,
            color: '#ece8eb',
          }}
        >
          {clash.target}
        </Typography>
      </Stack>

      <Typography variant="body2" sx={{ fontSize: '0.9375rem', color: '#b8afb3', lineHeight: 1.65 }}>
        {formattedReason}
      </Typography>

      {clash.suggestedWineLabel && (
        <Stack
          direction="row"
          useFlexGap
          sx={{
            pt: 1,
            borderTop: '1px solid',
            borderColor: 'divider',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
          }}
        >
          <Typography variant="caption" sx={{ color: '#9d9498', fontSize: '0.82rem' }}>
            Mejor probá con
          </Typography>
          {clash.suggestedWineId && onSelectWine ? (
            <Button
              size="small"
              variant="text"
              endIcon={<ArrowForwardIcon sx={{ fontSize: 15 }} />}
              onClick={handleWineClick}
              sx={{
                color: '#d8c29d',
                fontSize: '0.85rem',
                fontWeight: 500,
                px: 1,
                minHeight: 'auto',
                '&:hover': {
                  bgcolor: 'rgba(255, 255, 255, 0.04)',
                  color: '#ede0c4',
                },
              }}
            >
              {clash.suggestedWineLabel}
            </Button>
          ) : (
            <Typography variant="body2" sx={{ color: '#d8c29d', fontWeight: 500 }}>
              {clash.suggestedWineLabel}
            </Typography>
          )}
        </Stack>
      )}
    </Stack>
  );
}

export default PairingAlertCard;
