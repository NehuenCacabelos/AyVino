import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  ShieldCheck,
  MapPin,
  Calendar,
  Globe,
  ExternalLink,
  Users,
  Star,
} from 'lucide-react';
import type { WineryPublicProfileResponseDto } from '../types';
import WineryBanner from './WineryBanner';
import WineryLogo from './WineryLogo';
import { cn } from '../../../lib/utils';

export interface WineryProfileHeaderProps {
  profile: WineryPublicProfileResponseDto;
  locationLabel: string;
  basePath: string;
  followersCount?: number;
  actions?: ReactNode;
  contained?: boolean;
}

/**
 * Cabecera compartida para la vidriera pública (/bodegas/:id) y el perfil del dueño (/bodega/perfil).
 * Incluye banner, logo circular superpuesto, metadatos, slot de acciones y pestañas de navegación.
 */
export default function WineryProfileHeader({
  profile,
  locationLabel,
  basePath,
  followersCount,
  actions,
  contained = false,
}: WineryProfileHeaderProps) {
  const effectiveFollowersCount = followersCount ?? profile.followersCount;

  const content = (
    <>
      {/* BANNER DINÁMICO Vitivinícola o Fotografía Oficial */}
      <WineryBanner
        wineryName={profile.name}
        bannerUrl={profile.bannerUrl}
        bannerImageId={profile.bannerImageId}
        heightClassName="h-44 sm:h-52 md:h-60 lg:h-64"
      />

      {/* CABECERA INSTITUCIONAL */}
      <header
        className={cn(
          'w-full bg-[#0b0b0e] pb-4',
          !contained && 'border-b border-white/5',
        )}
      >
        <div className={cn(!contained && 'max-w-7xl mx-auto', 'px-4 sm:px-6 lg:px-8')}>
          <div className="relative flex flex-col md:flex-row md:items-start justify-between gap-6 pt-0">
            {/* Bloque Izquierdo: Logo Circular Flotante + Nombre + Metadatos */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 sm:gap-6 flex-1 min-w-0">
              <div className="-mt-14 sm:-mt-16 md:-mt-20 relative z-20 shrink-0">
                <div
                  className={cn(
                    'w-28 h-28 sm:w-32 sm:h-32 md:w-36 md:h-36 rounded-full overflow-hidden ring-4 ring-[#0b0b0e] shadow-2xl border border-white/15 flex items-center justify-center p-2.5 sm:p-3 transition-transform',
                    profile.logoUrl || profile.logoImageId ? 'bg-white' : 'bg-[#17151a]',
                  )}
                >
                  <WineryLogo
                    src={profile.logoUrl}
                    logoImageId={profile.logoImageId}
                    name={profile.name}
                    size="lg"
                    objectFit="contain"
                    className="h-full w-full object-contain rounded-full bg-transparent border-0 shadow-none"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 sm:pt-3 text-center sm:text-left flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl font-medium tracking-tight text-white">
                    {profile.name}
                  </h1>
                  {profile.status === 'Approved' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-emerald-400 bg-emerald-950/40 border border-emerald-900/50 px-2.5 py-0.5 rounded-full font-medium">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Bodega oficial
                    </span>
                  )}
                </div>

                {/* Metadatos institucionales: Región, Año de fundación, Sitio Web */}
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-y-1.5 gap-x-4 text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-rose-400" />
                    <span>{locationLabel}</span>
                  </span>

                  {typeof profile.foundationYear === 'number' && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                      <span>Fundada en {profile.foundationYear}</span>
                    </span>
                  )}

                  {profile.website && (
                    <a
                      href={
                        /^https?:\/\//i.test(profile.website)
                          ? profile.website
                          : `https://${profile.website}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-zinc-300 hover:text-white underline decoration-white/30 hover:decoration-white transition-colors max-w-[220px] sm:max-w-[260px]"
                    >
                      <Globe className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <span className="truncate">
                        {profile.website.replace(/^https?:\/\//i, '')}
                      </span>
                      <ExternalLink className="w-3 h-3 text-zinc-500 shrink-0" />
                    </a>
                  )}
                </div>

                {/* Seguidores y Valoración */}
                <div className="flex items-center justify-center sm:justify-start gap-4 text-xs font-mono pt-1 text-zinc-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-zinc-400" />
                    <span>
                      <strong className="text-white font-semibold">{effectiveFollowersCount}</strong>{' '}
                      {effectiveFollowersCount === 1 ? 'seguidor' : 'seguidores'}
                    </span>
                  </span>

                  <span className="text-zinc-700">·</span>

                  <span className="inline-flex items-center gap-1.5">
                    {typeof profile.averageRating === 'number' ? (
                      <>
                        <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                        <span className="text-amber-300 font-semibold">
                          {profile.averageRating.toFixed(1)}
                        </span>
                        <span className="text-zinc-500">
                          ({profile.reviewCount} {profile.reviewCount === 1 ? 'reseña' : 'reseñas'})
                        </span>
                      </>
                    ) : (
                      <span className="text-zinc-500">
                        {profile.reviewCount > 0
                          ? `${profile.reviewCount} ${profile.reviewCount === 1 ? 'reseña' : 'reseñas'} · Aún sin valoración`
                          : 'Sin valoraciones'}
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Bloque Derecho: Slot de Acciones */}
            {actions && (
              <div className="flex items-center gap-2.5 pt-2 sm:pt-4 self-stretch sm:self-auto">
                {actions}
              </div>
            )}
          </div>

          {/* PESTAÑAS DE NAVEGACIÓN (NAVLINK) */}
          <nav
            aria-label="Pestañas de perfil de bodega"
            className="flex items-center gap-8 mt-8 border-t border-white/5 pt-1"
          >
            <NavLink
              to={basePath}
              end
              className={({ isActive }) =>
                cn(
                  'py-3 text-sm font-medium transition-colors relative cursor-pointer',
                  isActive
                    ? 'text-white border-b-2 border-rose-500'
                    : 'text-zinc-400 hover:text-zinc-200',
                )
              }
            >
              La bodega
            </NavLink>

            <NavLink
              to={`${basePath}/catalogo`}
              className={({ isActive }) =>
                cn(
                  'py-3 text-sm font-medium transition-colors relative cursor-pointer flex items-center gap-2',
                  isActive
                    ? 'text-white border-b-2 border-rose-500'
                    : 'text-zinc-400 hover:text-zinc-200',
                )
              }
            >
              <span>Catálogo</span>
              {profile.totals.labels > 0 && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-400">
                  {profile.totals.labels}
                </span>
              )}
            </NavLink>
          </nav>
        </div>
      </header>
    </>
  );

  if (contained) {
    return (
      <div className="rounded-2xl overflow-hidden border border-white/5 bg-[#0b0b0e] shadow-xl">
        {content}
      </div>
    );
  }

  return content;
}
