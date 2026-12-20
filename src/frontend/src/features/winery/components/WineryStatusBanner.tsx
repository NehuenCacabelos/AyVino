import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { WineryStatus } from '../types';

export interface WineryStatusBannerProps {
  status: WineryStatus | string;
  wineryName?: string;
  className?: string;
}

/**
 * Banner informativo compacto del estado de moderación de la bodega.
 * Comunica de manera sobria y proporcionada los permisos vigentes según WineryAccessRules.
 */
export default function WineryStatusBanner({
  status,
  wineryName,
  className = '',
}: WineryStatusBannerProps) {
  if (status === 'Approved') {
    return null;
  }

  if (status === 'Pending') {
    return (
      <Alert
        role="status"
        aria-label="Estado de revisión de bodega"
        severity="warning"
        icon={<Clock className="h-4 w-4 text-amber-300" />}
        className={className}
        sx={{
          borderRadius: 3,
          border: '1px solid rgba(245, 158, 11, 0.28)',
          bgcolor: 'rgba(69, 26, 3, 0.35)',
          color: 'rgba(253, 230, 138, 0.92)',
          px: 2,
          py: 1,
          alignItems: 'center',
          '& .MuiAlert-icon': {
            mr: 1.5,
            py: 0,
            alignItems: 'center',
          },
          '& .MuiAlert-message': {
            py: 0.25,
          },
        }}
      >
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 1, rowGap: 0.25 }}>
          <Typography component="span" variant="body2" sx={{ fontWeight: 600, color: '#fde68a', fontSize: '0.8125rem' }}>
            {wineryName ? `"${wineryName}" en revisión editorial.` : 'Bodega en revisión editorial.'}
          </Typography>
          <Typography component="span" variant="caption" sx={{ color: 'rgba(253, 230, 138, 0.78)', fontSize: '0.78rem' }}>
            Podés editar tu perfil y preparar etiquetas; se publicarán al aprobarse la cuenta.
          </Typography>
        </Box>
      </Alert>
    );
  }

  if (status === 'Rejected') {
    return (
      <Alert
        role="alert"
        aria-label="Estado de rechazo de bodega"
        severity="error"
        icon={<AlertCircle className="h-4 w-4 text-rose-400" />}
        className={className}
        sx={{
          borderRadius: 3,
          border: '1px solid rgba(136, 19, 55, 0.6)',
          bgcolor: 'rgba(76, 5, 25, 0.35)',
          color: '#fda4af',
          px: 2,
          py: 1,
          alignItems: 'center',
          '& .MuiAlert-icon': {
            mr: 1.5,
            py: 0,
            alignItems: 'center',
          },
          '& .MuiAlert-message': {
            py: 0.25,
          },
        }}
      >
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 1, rowGap: 0.25 }}>
          <Typography component="span" variant="body2" sx={{ fontWeight: 600, color: '#fecdd3', fontSize: '0.8125rem' }}>
            Solicitud no aprobada.
          </Typography>
          <Typography component="span" variant="caption" sx={{ color: 'rgba(253, 164, 175, 0.85)', fontSize: '0.78rem' }}>
            Revisá tus datos institucionales y ubicación en configuración para solicitar una nueva revisión.
          </Typography>
        </Box>
      </Alert>
    );
  }

  return (
    <Alert
      severity="success"
      icon={<CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
      className={className}
      sx={{
        borderRadius: 2.5,
        border: '1px solid rgba(6, 78, 59, 0.45)',
        bgcolor: 'rgba(2, 44, 34, 0.3)',
        color: '#6ee7b7',
        px: 1.5,
        py: 0.5,
        fontSize: '0.75rem',
      }}
    >
      Bodega Oficial Verificada
    </Alert>
  );
}
