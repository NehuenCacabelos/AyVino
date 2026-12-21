import { Link } from 'react-router-dom';
import { Box, Skeleton, Typography } from '@mui/material';

export interface WineryKpiRibbonProps {
  winesCount: number;
  vintagesCount: number;
  approvedVintagesCount: number;
  pendingVintagesCount: number;
  followersCount: number | null;
  averageRating: number | null;
  totalReviews: number;
  isWineryApproved: boolean;
  isLoading?: boolean;
}

const stripGridSx = {
  display: 'grid',
  gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
  borderTop: '1px solid rgba(255, 255, 255, 0.10)',
  borderBottom: '1px solid rgba(255, 255, 255, 0.10)',
  '& > *': {
    py: { xs: 1.5, md: 2 },
    px: { xs: 1.5, md: 2.5 },
    minWidth: 0,
  },
  '& > *:first-of-type': {
    pl: { md: 0 },
  },
  '& > *:last-of-type': {
    pr: { md: 0 },
  },
  '& > *:nth-of-type(n+2)': {
    borderLeft: { md: '1px solid rgba(255, 255, 255, 0.10)' },
  },
  '& > *:nth-of-type(even)': {
    borderLeft: { xs: '1px solid rgba(255, 255, 255, 0.10)' },
  },
  '& > *:nth-of-type(n+3)': {
    borderTop: { xs: '1px solid rgba(255, 255, 255, 0.10)', md: 'none' },
  },
} as const;

const linkCellSx = {
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  textDecoration: 'none',
  color: 'inherit',
  cursor: 'pointer',
  transition: 'background-color 150ms ease',
  '&:hover': {
    bgcolor: 'rgba(255, 255, 255, 0.03)',
  },
  '&:hover .kpi-label, &:hover .kpi-arrow': {
    color: 'text.primary',
  },
  '&:focus-visible': {
    outline: '2px solid #9f1239',
    outlineOffset: '-2px',
  },
} as const;

const staticCellSx = {
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  cursor: 'default',
} as const;

const labelRowSx = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 1,
} as const;

const labelSx = {
  display: 'block',
  fontSize: '0.625rem',
  letterSpacing: '0.2em',
  color: 'text.secondary',
  lineHeight: 1.3,
  transition: 'color 150ms ease',
} as const;

const arrowSx = {
  fontSize: '0.75rem',
  lineHeight: 1,
  color: 'rgba(255, 255, 255, 0.40)',
  transition: 'color 150ms ease',
} as const;

const valueSx = {
  fontFamily: '"EB Garamond", "Cormorant Garamond", "Fraunces", Georgia, serif',
  fontSize: { xs: '1.625rem', md: '1.875rem' },
  fontWeight: 600,
  lineHeight: 1.1,
  letterSpacing: '-0.02em',
  color: 'text.primary',
  mt: 0.75,
} as const;

const subtitleSx = {
  display: 'block',
  fontSize: '0.7rem',
  color: 'text.secondary',
  mt: 0.5,
  lineHeight: 1.3,
} as const;

/**
 * WineryKpiRibbon Component
 * Franja editorial horizontal con 4 métricas clave separadas por líneas divisorias finas.
 */
export default function WineryKpiRibbon({
  winesCount,
  vintagesCount,
  approvedVintagesCount,
  pendingVintagesCount,
  followersCount,
  averageRating,
  totalReviews,
  isWineryApproved,
  isLoading = false,
}: WineryKpiRibbonProps) {
  if (isLoading) {
    return (
      <Box sx={stripGridSx} aria-busy="true" aria-label="Cargando métricas de bodega">
        {[1, 2, 3, 4].map((i) => (
          <Box key={i}>
            <Skeleton variant="text" width={76} height={14} sx={{ bgcolor: 'rgba(255,255,255,0.06)' }} />
            <Skeleton variant="text" width={54} height={34} sx={{ bgcolor: 'rgba(255,255,255,0.10)', mt: 0.5 }} />
            <Skeleton variant="text" width={120} height={14} sx={{ bgcolor: 'rgba(255,255,255,0.05)' }} />
          </Box>
        ))}
      </Box>
    );
  }

  const followersContent = (
    <>
      <Box sx={labelRowSx}>
        <Typography component="span" variant="overline" className="kpi-label" sx={labelSx}>
          Seguidores
        </Typography>
        {isWineryApproved && (
          <Box component="span" className="kpi-arrow" aria-hidden="true" sx={arrowSx}>
            ↗
          </Box>
        )}
      </Box>
      {isWineryApproved ? (
        <Box>
          <Typography sx={valueSx}>{followersCount ?? 0}</Typography>
          <Typography component="span" variant="caption" sx={subtitleSx}>
            miembros siguiendo tu bodega
          </Typography>
        </Box>
      ) : (
        <Box>
          <Typography sx={{ ...valueSx, fontWeight: 300, color: 'text.secondary' }}>—</Typography>
          <Typography component="span" variant="caption" sx={{ ...subtitleSx, color: 'secondary.light', opacity: 0.8 }}>
            Disponible al aprobarse
          </Typography>
        </Box>
      )}
    </>
  );

  const ratingContent = (
    <>
      <Box sx={labelRowSx}>
        <Typography component="span" variant="overline" className="kpi-label" sx={labelSx}>
          Puntaje Global
        </Typography>
        {isWineryApproved && (
          <Box component="span" className="kpi-arrow" aria-hidden="true" sx={arrowSx}>
            ↗
          </Box>
        )}
      </Box>
      {averageRating && averageRating > 0 ? (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75, mt: 0.75 }}>
            <Typography sx={{ ...valueSx, mt: 0, color: 'secondary.light' }}>
              {averageRating.toFixed(1)}
            </Typography>
            <Typography
              component="span"
              sx={{
                fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                fontSize: '0.72rem',
                color: 'secondary.light',
                opacity: 0.65,
              }}
            >
              / 5.0
            </Typography>
          </Box>
          <Typography component="span" variant="caption" sx={subtitleSx}>
            {totalReviews} {totalReviews === 1 ? 'reseña' : 'reseñas'} de la comunidad
          </Typography>
        </Box>
      ) : (
        <Box>
          <Typography sx={{ ...valueSx, fontSize: { xs: '1.25rem', md: '1.4rem' }, fontWeight: 400, color: 'text.secondary' }}>
            Aún sin valoración
          </Typography>
          <Typography component="span" variant="caption" sx={subtitleSx}>
            {totalReviews > 0
              ? `${totalReviews} ${totalReviews === 1 ? 'reseña' : 'reseñas'} registradas`
              : 'Aguardando primeras catas'}
          </Typography>
        </Box>
      )}
    </>
  );

  return (
    <Box sx={stripGridSx}>
      {/* 1. Etiquetas Oficiales (interactiva) */}
      <Box
        component={Link}
        to="/bodega/vinos"
        aria-label="Ir a mi catálogo de etiquetas"
        sx={linkCellSx}
      >
        <Box sx={labelRowSx}>
          <Typography component="span" variant="overline" className="kpi-label" sx={labelSx}>
            Etiquetas
          </Typography>
          <Box component="span" className="kpi-arrow" aria-hidden="true" sx={arrowSx}>
            ↗
          </Box>
        </Box>
        <Box>
          <Typography sx={valueSx}>{winesCount}</Typography>
          <Typography component="span" variant="caption" sx={subtitleSx}>
            {winesCount === 1 ? 'etiqueta en catálogo' : 'etiquetas en catálogo'}
          </Typography>
        </Box>
      </Box>

      {/* 2. Cosechas y Añadas (estática) */}
      <Box sx={staticCellSx}>
        <Typography component="span" variant="overline" sx={labelSx}>
          Cosechas
        </Typography>
        <Box>
          <Typography sx={valueSx}>{vintagesCount}</Typography>
          <Typography component="span" variant="caption" sx={subtitleSx}>
            {pendingVintagesCount > 0
              ? `${approvedVintagesCount} activas · ${pendingVintagesCount} en revisión`
              : `${approvedVintagesCount} añadas activas`}
          </Typography>
        </Box>
      </Box>

      {/* 3. Seguidores */}
      {isWineryApproved ? (
        <Box
          component={Link}
          to="/bodega/seguidores"
          aria-label="Ver mis seguidores"
          sx={linkCellSx}
        >
          {followersContent}
        </Box>
      ) : (
        <Box sx={staticCellSx}>{followersContent}</Box>
      )}

      {/* 4. Calificación Promedio */}
      {isWineryApproved ? (
        <Box
          component={Link}
          to="/bodega/puntajes"
          aria-label="Ver análisis de puntajes"
          sx={linkCellSx}
        >
          {ratingContent}
        </Box>
      ) : (
        <Box sx={staticCellSx}>{ratingContent}</Box>
      )}
    </Box>
  );
}
