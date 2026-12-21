import { Link } from 'react-router-dom';
import { Box, Typography } from '@mui/material';
import { useClaimCandidatesCount } from '../hooks';

export interface WineryQuickActionsProps {
  wineryId?: number;
  isApproved?: boolean;
  incompleteCount?: number;
}

const barItemSx = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 2,
  px: 2,
  py: 1.75,
  borderRadius: '8px',
  bgcolor: 'rgba(255, 255, 255, 0.02)',
  border: '1px solid rgba(255, 255, 255, 0.10)',
  textDecoration: 'none',
  transition: 'background-color 150ms ease, border-color 150ms ease',
  '&:hover': {
    borderColor: 'rgba(255, 255, 255, 0.20)',
    bgcolor: 'rgba(255, 255, 255, 0.04)',
  },
  '&:hover .op-action': {
    color: '#ffffff',
  },
  '&:focus-visible': {
    outline: '2px solid #9f1239',
    outlineOffset: '2px',
  },
} as const;

const barTitleSx = {
  fontSize: '0.875rem',
  fontWeight: 500,
  color: 'rgba(255, 255, 255, 0.90)',
  lineHeight: 1.3,
} as const;

const barActionSx = {
  fontSize: '0.75rem',
  fontFamily: '"JetBrains Mono", ui-monospace, monospace',
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  color: 'rgba(255, 255, 255, 0.60)',
  whiteSpace: 'nowrap',
  flexShrink: 0,
  transition: 'color 150ms ease',
} as const;

/**
 * WineryQuickActions Component
 * Grilla de 2 columnas a ancho completo con barras operativas compactas
 * sobre "Etiquetas Registradas" (datos pendientes y reclamo de vinos comunitarios).
 */
export default function WineryQuickActions({
  wineryId,
  isApproved,
  incompleteCount,
}: WineryQuickActionsProps) {
  const canViewPublicProfile = Boolean(isApproved && wineryId);
  const { count: claimCount } = useClaimCandidatesCount(wineryId, canViewPublicProfile);
  const showIncomplete = typeof incompleteCount === 'number' && incompleteCount > 0;

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: '1fr',
          md: showIncomplete ? 'repeat(2, minmax(0, 1fr))' : '1fr',
        },
        gap: 1.5,
        width: '100%',
      }}
    >
      {showIncomplete && (
        <Box
          component={Link}
          to="/bodega/vinos?datos=incompletos"
          aria-label={`Vinos con datos pendientes, ${incompleteCount} para completar`}
          sx={barItemSx}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
            <Box
              component="span"
              aria-hidden="true"
              sx={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                bgcolor: 'secondary.main',
                flexShrink: 0,
              }}
            />
            <Typography component="span" sx={barTitleSx}>
              {incompleteCount}{' '}
              {incompleteCount === 1 ? 'vino con datos pendientes' : 'vinos con datos pendientes'}
            </Typography>
          </Box>
          <Typography component="span" className="op-action" sx={barActionSx}>
            Completar →
          </Typography>
        </Box>
      )}

      <Box
        component={Link}
        to="/bodega/reclamar"
        aria-label={
          claimCount > 0
            ? `Reclamar vinos comunitarios, ${claimCount} para revisar`
            : undefined
        }
        sx={barItemSx}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
          {claimCount > 0 && (
            <Box
              component="span"
              sx={{
                fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                fontSize: '0.7rem',
                fontWeight: 600,
                lineHeight: 1,
                color: 'secondary.light',
                px: 0.75,
                py: 0.375,
                border: '1px solid rgba(251, 191, 36, 0.35)',
                borderRadius: '4px',
                flexShrink: 0,
              }}
            >
              {claimCount}
            </Box>
          )}
          <Typography component="span" sx={barTitleSx}>
            Reclamar vinos comunitarios
          </Typography>
        </Box>
        <Typography component="span" className="op-action" sx={barActionSx}>
          {claimCount > 0 ? 'Revisar →' : 'Reclamar →'}
        </Typography>
      </Box>
    </Box>
  );
}
