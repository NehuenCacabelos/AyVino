import { useState } from 'react';
import { getWineryInitials } from '../utils/wineryUtils';
import { cn } from '../../../lib/utils';
import { imageUrl } from '../../../lib/image';

export interface WineryLogoProps {
  src?: string | null;
  logoImageId?: string | null;
  name?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  alt?: string;
  objectFit?: 'cover' | 'contain';
  framed?: boolean;
}

const SIZE_CLASSES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-20 h-20 sm:w-24 sm:h-24 text-2xl sm:text-3xl',
};

const FRAMED_PADDING_CLASSES = {
  sm: 'p-1',
  md: 'p-1.5',
  lg: 'p-2',
  xl: 'p-2.5 sm:p-3',
};

/**
 * Componente WineryLogo
 * Renderiza el logo oficial de la bodega si está disponible,
 * o un monograma editorial circular con iniciales como respaldo sobrio.
 * Con `framed`, replica exactamente el marco circular de /bodega/perfil:
 * fondo blanco + padding + object-contain cuando hay imagen, y fondo #17151a para monograma.
 */
export default function WineryLogo({
  src,
  logoImageId,
  name,
  size = 'md',
  className = '',
  alt,
  objectFit = 'contain',
  framed = false,
}: WineryLogoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const effectiveSrc = logoImageId ? imageUrl(logoImageId, 'logo') : src;
  const hasValidLogo = Boolean(effectiveSrc && effectiveSrc.trim().length > 0 && failedSrc !== effectiveSrc);
  const initials = getWineryInitials(name);
  const sizeClass = SIZE_CLASSES[size];

  if (framed) {
    return (
      <div
        data-testid={hasValidLogo ? undefined : 'winery-monogram'}
        aria-label={hasValidLogo ? undefined : (alt ?? `Monograma de ${name || 'la bodega'}`)}
        className={cn(
          'rounded-full overflow-hidden border border-white/15 shadow-md shrink-0 flex items-center justify-center',
          hasValidLogo ? cn('bg-white', FRAMED_PADDING_CLASSES[size]) : 'bg-[#17151a]',
          sizeClass,
          className,
        )}
      >
        {hasValidLogo ? (
          <img
            src={effectiveSrc!.trim()}
            alt={alt ?? `Logo oficial de ${name || 'la bodega'}`}
            onError={() => setFailedSrc(effectiveSrc ?? null)}
            loading="lazy"
            decoding="async"
            className={cn(
              'h-full w-full rounded-full bg-transparent',
              objectFit === 'cover' ? 'object-cover' : 'object-contain',
            )}
          />
        ) : (
          <span className="font-serif text-amber-200/90 font-semibold tracking-wider select-none leading-none">
            {initials}
          </span>
        )}
      </div>
    );
  }

  if (hasValidLogo) {
    return (
      <img
        src={effectiveSrc!.trim()}
        alt={alt ?? `Logo oficial de ${name || 'la bodega'}`}
        onError={() => setFailedSrc(effectiveSrc ?? null)}
        loading="lazy"
        decoding="async"
        className={cn(
          'rounded-full border border-white/10 bg-zinc-950 shadow-md shrink-0',
          objectFit === 'cover' ? 'object-cover' : 'object-contain',
          sizeClass,
          className,
        )}
      />
    );
  }

  return (
    <div
      data-testid="winery-monogram"
      aria-label={alt ?? `Monograma de ${name || 'la bodega'}`}
      className={cn(
        'rounded-full border border-white/15 bg-gradient-to-br from-[#2a171d] via-[#1a1216] to-[#0e0c10] flex items-center justify-center font-serif text-amber-200/90 font-semibold tracking-wider select-none shadow-md shrink-0',
        sizeClass,
        className,
      )}
    >
      {initials}
    </div>
  );
}
