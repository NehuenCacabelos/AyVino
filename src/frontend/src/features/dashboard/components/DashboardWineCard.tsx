import { useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Plus, Star, Wine } from 'lucide-react';
import BottleVector from './BottleVector';
import type { DashboardWine } from '../../../types/wine';
import { normalizeWineSlug } from '../../wines';
import { apiClient } from '../../../services/apiClient';
import { resolveImageSrc } from '../../../lib/image';

export type WineStatusChipTone = 'emerald' | 'amber' | 'neutral' | 'rose';

export interface WineStatusChip {
  label: string;
  tone: WineStatusChipTone;
}

export interface DashboardWineCardProps {
  wine: DashboardWine;
  mode?: 'dashboard' | 'cava';
  onAddToCellar?: (wine: DashboardWine) => void;
  onUncork?: (wine: DashboardWine) => void;
  onToggleFavorite?: (wine: DashboardWine, isFav: boolean) => void;
  hideQuickActions?: boolean;
  to?: string;
  statusChips?: WineStatusChip[];
  isHighlighted?: boolean;
  dataWineId?: string;
}

const STATUS_CHIP_TONE_CLASSES: Record<WineStatusChipTone, string> = {
  emerald: 'bg-emerald-950/40 border-emerald-900/40 text-emerald-300',
  amber: 'bg-amber-950/40 border-amber-900/40 text-amber-300',
  neutral: 'bg-white/5 border-white/10 text-neutral-300',
  rose: 'bg-rose-950/40 border-rose-900/40 text-rose-300',
};

/**
 * DashboardWineCard Component
 * Card de vino con estética editorial mate (#131316), bordes esmerilados border-white/[0.07],
 * escenario de proporción 4:5 sobre fondo blanco (#fff) para entrega perfecta del CDN de Cloudinary,
 * rating con estrellas y acciones de cava.
 */
export default function DashboardWineCard({
  wine,
  mode = 'dashboard',
  onAddToCellar,
  onUncork,
  onToggleFavorite,
  hideQuickActions = false,
  to,
  statusChips,
  isHighlighted = false,
  dataWineId,
}: DashboardWineCardProps) {
  const [localFav, setLocalFav] = useState<boolean | null>(null);
  const [hasError, setHasError] = useState(false);

  const isFav = onToggleFavorite
    ? Boolean(wine.isFavorite)
    : localFav !== null
      ? localFav
      : Boolean(wine.isFavorite);
  const wineSlug = wine.id || normalizeWineSlug(wine.name);

  const handleToggleFav = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const nextState = !isFav;

    if (onToggleFavorite) {
      onToggleFavorite(wine, nextState);
    } else {
      setLocalFav(nextState);
      const wineId = Number(wine.id);
      if (!isNaN(wineId) && wineId > 0) {
        try {
          if (nextState) {
            await apiClient.put(`/wines/${wineId}/favorite`);
          } else {
            await apiClient.delete(`/wines/${wineId}/favorite`);
          }
        } catch {
          setLocalFav(isFav);
        }
      }
    }
  };

  const handleAction = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (mode === 'cava') {
      onUncork?.(wine);
    } else {
      onAddToCellar?.(wine);
    }
  };

  const stockCount = wine.units ?? 0;

  return (
    <li className="list-none h-full" data-wine-id={dataWineId}>
      <Link
        to={to ?? `/vinos/${wineSlug}`}
        className={`group relative flex flex-col h-full rounded-2xl bg-[#131316] border p-3 hover:border-amber-500/30 hover:bg-[#18181c] transition-all duration-300 overflow-hidden shadow-lg hover:shadow-2xl hover:-translate-y-0.5 select-none justify-between ${
          isHighlighted
            ? 'border-amber-400 ring-2 ring-amber-400/70 shadow-[0_0_32px_rgba(251,191,36,0.35)] bg-[#1c1914]'
            : 'border-white/[0.07]'
        }`}
      >
        {/* Botón de Favorito Flotante Esmerilado (oculto en modo cava) */}
        {!hideQuickActions && mode !== 'cava' && (
          <button
            type="button"
            aria-label={isFav ? `Quitar ${wine.name} de favoritos` : `Añadir ${wine.name} a favoritos`}
            onClick={handleToggleFav}
            className={`absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-[#1c1c22]/80 border border-white/[0.08] backdrop-blur-xl transition-all cursor-pointer ${
              isFav
                ? 'text-rose-400 bg-rose-950/60 border-rose-500/30'
                : 'text-neutral-400 hover:text-white hover:bg-[#1c1c22]'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-400' : ''}`} />
          </button>
        )}

        {/* Escenario blanco en proporción fija 4:5 para entrega uniforme */}
        <div className="relative mx-1 mt-1 mb-3 shrink-0">
          {mode === 'cava' && stockCount > 0 && (
            <span
              data-testid="cava-stock-badge"
              className="absolute right-2.5 top-2.5 z-20 inline-flex items-center rounded-full bg-[#722F37]/95 border border-rose-400/30 px-2.5 py-0.5 text-[10px] font-mono font-semibold text-neutral-100 shadow-md backdrop-blur-sm"
            >
              {stockCount} {stockCount === 1 ? 'botella' : 'botellas'}
            </span>
          )}
          <div
            data-testid="dashboard-card-image-container"
            className="w-full aspect-[4/5] bg-white rounded-lg overflow-hidden flex items-center justify-center relative shadow-sm"
          >
            {statusChips && statusChips.length > 0 && (
              <div
                data-testid="dashboard-card-status-chips"
                className="pointer-events-none absolute left-2 top-2 z-10 flex max-w-[calc(100%-3rem)] flex-col items-start gap-1"
              >
                {statusChips.map((chip) => (
                  <span
                    key={chip.label}
                    className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${STATUS_CHIP_TONE_CLASSES[chip.tone]}`}
                  >
                    {chip.label}
                  </span>
                ))}
              </div>
            )}
            {resolveImageSrc(wine.imageUrl) && !hasError ? (
              <img
                src={resolveImageSrc(wine.imageUrl)!}
                alt={wine.name}
                onError={() => setHasError(true)}
                className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
            ) : (
              <div data-testid="dashboard-card-fallback" className="flex items-center justify-center w-full h-full p-4">
                <BottleVector
                  kind={wine.bottle}
                  className="h-44 w-auto max-h-full transition-transform duration-300 group-hover:scale-105"
                  alt={wine.name}
                />
              </div>
            )}
          </div>
        </div>

        {/* Información y Puntuación */}
        <div className="flex flex-1 flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 mb-1.5">
              <span className="inline-flex items-center rounded-md bg-white/[0.08] backdrop-blur-sm px-2 py-0.5 text-[10px] font-mono text-neutral-200">
                {wine.varietal}
              </span>
              <span className="text-xs font-mono text-neutral-400">
                {wine.vintage}
              </span>
            </div>

            <h4 className="font-serif text-lg font-semibold text-neutral-100 leading-snug tracking-tight group-hover:text-amber-200 transition-colors line-clamp-2 min-h-[3.25rem]">
              {wine.name}
            </h4>

            <p className="text-xs text-neutral-400 font-sans mt-1 truncate">
              {wine.winery} · {wine.region}
            </p>
          </div>

          <div className="mt-3 flex items-center gap-1.5 text-amber-400">
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }, (_, i) => (
                <Star
                  key={i}
                  className={`h-3 w-3 ${
                    wine.rating > 0 && i < Math.round(wine.rating)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-neutral-700'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs font-mono font-bold text-neutral-200 tabular-nums">
              {wine.rating > 0 ? wine.rating.toFixed(1) : 'S/C'}
            </span>
          </div>
        </div>

        {/* Botón de Acción (Añadir a Cava o Descorchar en /cava) */}
        {!hideQuickActions && (
          <div className="mt-4 pt-1 relative z-20">
            <button
              type="button"
              onClick={handleAction}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-white/[0.07] hover:bg-[#722F37] hover:text-white text-xs font-semibold uppercase tracking-wider text-neutral-200 transition-all cursor-pointer backdrop-blur-md"
            >
              {mode === 'cava' ? (
                <>
                  <Wine className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Descorchar</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Añadir a Cava</span>
                </>
              )}
            </button>
          </div>
        )}
      </Link>
    </li>
  );
}
