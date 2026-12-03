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
      spacing={1.25}
      sx={{
        p: { xs: 1.75, sm: 2.25 },
        borderRadius: 1.25,
        bgcolor: 'rgba(20, 20, 23, 0.65)',
        border: '1px solid rgba(255, 255, 255, 0.06)',
        borderLeft: '3px solid rgba(159, 18, 57, 0.62)',
      }}
    >
      <Stack
        direction="row"
        useFlexGap
        sx={{
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
          <WarningAmberIcon sx={{ fontSize: 17, color: 'rgba(251, 191, 36, 0.78)', flexShrink: 0 }} />
          <Typography
            variant="h5"
            sx={{
              fontFamily: 'h1.fontFamily',
              fontSize: '1.15rem',
              fontWeight: 600,
              color: '#f4f1f3',
            }}
          >
            {clash.target}
          </Typography>
        </Stack>

        <Typography
          variant="caption"
          sx={{
            fontSize: '0.78rem',
            fontWeight: 500,
            color: '#d8b4bc',
            bgcolor: 'rgba(114, 47, 55, 0.24)',
            border: '1px solid rgba(159, 18, 57, 0.28)',
            borderRadius: 1,
            px: 1,
            py: 0.25,
          }}
        >
          {clash.chemicalTitle}
        </Typography>
      </Stack>

      <Typography variant="body2" sx={{ fontSize: '0.9375rem', color: '#cfc8cc', lineHeight: 1.65 }}>
        {formattedReason}
      </Typography>

      {clash.suggestedWineLabel && (
        <Stack
          direction="row"
          useFlexGap
          sx={{
            pt: 1,
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
          }}
        >
          <Typography variant="caption" sx={{ color: '#a8a0a4', fontSize: '0.82rem' }}>
            Mejor probá con
          </Typography>
          {clash.suggestedWineId && onSelectWine ? (
            <Button
              size="small"
              variant="text"
              endIcon={<ArrowForwardIcon sx={{ fontSize: 15 }} />}
              onClick={handleWineClick}
              sx={{
                color: 'rgba(251, 191, 36, 0.92)',
                fontSize: '0.85rem',
                fontWeight: 600,
                px: 1,
                minHeight: 'auto',
                '&:hover': {
                  bgcolor: 'rgba(251, 191, 36, 0.08)',
                },
              }}
            >
              {clash.suggestedWineLabel}
            </Button>
          ) : (
            <Typography variant="body2" sx={{ color: 'rgba(251, 191, 36, 0.9)', fontWeight: 600 }}>
              {clash.suggestedWineLabel}
            </Typography>
          )}
        </Stack>
      )}
    </Stack>
  );
}

export default PairingAlertCard;
