import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import { useState } from 'react';

interface EditorialDishImageProps {
  src?: string;
  alt: string;
  badge?: string;
  badgeIcon?: ReactNode;
  height?: number | { xs?: number; sm?: number };
}

/**
 * EditorialDishImage Component
 * Contenedor fotográfico editorial en MUI con transición sobria a fondo oscuro mate.
 */
export function EditorialDishImage({
  src,
  alt,
  badge,
  badgeIcon,
  height = { xs: 156, sm: 176 },
}: EditorialDishImageProps) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const hasError = !src || failedSrc === src;
  const imageLoaded = Boolean(src) && loadedSrc === src;

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height,
        overflow: 'hidden',
        bgcolor: 'rgba(255, 255, 255, 0.02)',
        userSelect: 'none',
      }}
    >
      {(!imageLoaded || hasError) && (
        <Stack
          spacing={1}
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            bgcolor: '#121215',
            p: 2,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <RestaurantIcon sx={{ fontSize: 22, color: 'text.secondary', opacity: 0.6 }} />
          <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.75rem' }}>
            {hasError ? 'Fotografía de archivo' : 'Cargando imagen'}
          </Typography>
        </Stack>
      )}

      {src && !hasError && (
        <Box
          component="img"
          src={src}
          alt={alt}
          loading="lazy"
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
          sx={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center',
            opacity: imageLoaded ? 1 : 0,
            transition: 'opacity 300ms ease',
            display: 'block',
          }}
        />
      )}

      {/* Fundido sutil inferior hacia la superficie */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to top, #141417 0%, rgba(20, 20, 23, 0.15) 45%, transparent 100%)',
          pointerEvents: 'none',
        }}
      />

      {badge && (
        <Stack
          direction="row"
          spacing={0.75}
          sx={{
            position: 'absolute',
            top: 12,
            left: 12,
            px: 1.25,
            py: 0.4,
            borderRadius: 0.75,
            bgcolor: 'rgba(13, 13, 15, 0.82)',
            border: '1px solid',
            borderColor: 'divider',
            alignItems: 'center',
          }}
        >
          {badgeIcon}
          <Typography
            variant="caption"
            sx={{
              fontSize: '0.72rem',
              fontWeight: 500,
              color: '#ece8eb',
              lineHeight: 1.2,
            }}
          >
            {badge}
          </Typography>
        </Stack>
      )}
    </Box>
  );
}

export default EditorialDishImage;
