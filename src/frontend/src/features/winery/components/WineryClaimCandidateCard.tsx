import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  CheckSquare,
  Square,
  ChevronDown,
  ExternalLink,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import type { WineResponseDto, WineVintageResponseDto } from '../types';
import { imageUrl } from '../../../lib/image';
import { getWineTypeBadge } from '../utils/wineryUtils';
import WineryCatalogBottleSilhouette from './WineryCatalogBottleSilhouette';

export interface WineryClaimCandidateCardProps {
  candidate: WineResponseDto;
  isSelected: boolean;
  isExpanded: boolean;
  vintages: WineVintageResponseDto[] | undefined;
  isLoadingDetail: boolean;
  detailError: string | null;
  grapeNameById: ReadonlyMap<number, string>;
  onToggleSelect: (id: number) => void;
  onToggleExpand: (id: number) => void;
  onRetryDetail: (id: number) => void;
}

/**
 * Tarjeta de candidato comunitario con selección y panel técnico desplegable.
 */
export default function WineryClaimCandidateCard({
  candidate,
  isSelected,
  isExpanded,
  vintages,
  isLoadingDetail,
  detailError,
  grapeNameById,
  onToggleSelect,
  onToggleExpand,
  onRetryDetail,
}: WineryClaimCandidateCardProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  const badge = getWineTypeBadge(
    typeof candidate.wineType === 'string' ? candidate.wineType : undefined,
  );
  const panelId = `claim-detail-panel-${candidate.id}`;

  const sortedVintages = useMemo(() => {
    if (!vintages) return [];
    return [...vintages].sort((a, b) => (b.year ?? -Infinity) - (a.year ?? -Infinity));
  }, [vintages]);

  const latestVintage = sortedVintages[0] ?? null;

  const bottleSrc = useMemo(() => {
    const vintageWithImage = sortedVintages.find((v) => Boolean(v.imageId || v.imageUrl));
    if (!vintageWithImage) return null;
    return vintageWithImage.imageId
      ? imageUrl(vintageWithImage.imageId, 'thumb')
      : (vintageWithImage.imageUrl ?? null);
  }, [sortedVintages]);

  const showBottleImage = Boolean(bottleSrc) && failedImageUrl !== bottleSrc;

  const latestGrapeBlend = useMemo(() => {
    if (!latestVintage?.grapes || latestVintage.grapes.length === 0) return [];
    return latestVintage.grapes.map((g) => ({
      grapeId: g.grapeId,
      name: grapeNameById.get(g.grapeId) ?? `Uva #${g.grapeId}`,
      percentage: g.percentage,
    }));
  }, [latestVintage, grapeNameById]);

  return (
    <div
      className={`rounded-2xl border transition-all ${
        isSelected
          ? 'bg-[#17151a] border-rose-800/60 shadow-lg shadow-black/40'
          : 'bg-[#121015] border-white/10 hover:border-white/20'
      }`}
    >
      {/* Cabecera plegada clicable para selección */}
      <div
        onClick={() => onToggleSelect(candidate.id)}
        className="p-5 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-4">
          <div className="mt-1 text-neutral-400">
            {isSelected ? (
              <CheckSquare className="w-5 h-5 text-rose-400" />
            ) : (
              <Square className="w-5 h-5 text-neutral-600" />
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md border ${badge.className}`}
              >
                {badge.label}
              </span>
              <span className="text-[11px] font-mono text-neutral-500">
                Cargado por aficionado
              </span>
            </div>

            <h3 className="font-serif text-lg font-semibold text-neutral-100">
              {candidate.name}
            </h3>

            {candidate.description && (
              <p className="text-xs text-neutral-400 font-sans line-clamp-1">
                {candidate.description}
              </p>
            )}
          </div>
        </div>

        {/* Métricas Comunitarias + Botón Ver detalle */}
        <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-white/5">
          <div className="flex items-center gap-1.5 text-xs text-amber-200 font-mono">
            <Star className="w-3.5 h-3.5 fill-amber-300/30 text-amber-300" />
            <span className="font-semibold">
              {candidate.averageRating ? candidate.averageRating.toFixed(1) : '—'}
            </span>
            <span className="text-[10px] text-neutral-500">
              ({candidate.reviewCount} catas)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/30 border border-emerald-900/40 px-2 py-0.5 rounded">
              Reseñas intactas
            </span>

            <button
              type="button"
              aria-expanded={isExpanded}
              aria-controls={panelId}
              onClick={(e) => {
                e.stopPropagation();
                onToggleExpand(candidate.id);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-[11px] font-mono text-neutral-300 hover:text-white transition-colors cursor-pointer"
            >
              <span>Ver detalle</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  isExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Panel desplegable debajo de la misma card */}
      {isExpanded && (
        <div
          id={panelId}
          onClick={(e) => e.stopPropagation()}
          className="px-5 pb-5 pt-4 border-t border-white/10 bg-[#0e0d11]/70 rounded-b-2xl space-y-4"
        >
          {isLoadingDetail ? (
            <div
              role="status"
              aria-label="Cargando detalle de cosechas"
              className="flex flex-col sm:flex-row gap-4 animate-pulse"
            >
              <div className="w-16 h-24 rounded-xl bg-white/5 border border-white/5 shrink-0" />
              <div className="flex-1 space-y-2.5">
                <div className="h-3 w-32 rounded bg-white/10" />
                <div className="h-3 w-full max-w-md rounded bg-white/5" />
                <div className="h-3 w-48 rounded bg-white/5" />
              </div>
            </div>
          ) : detailError ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-rose-950/20 border border-rose-900/40 text-xs text-rose-200">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{detailError}</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRetryDetail(candidate.id);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-800/50 bg-rose-950/40 hover:bg-rose-900/50 text-[11px] font-mono uppercase tracking-wider text-rose-100 cursor-pointer shrink-0 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reintentar</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-5">
              {/* Miniatura de botella o silueta */}
              <div className="w-20 h-28 bg-[#0a0a0c] rounded-xl border border-white/10 flex items-center justify-center p-2 shrink-0 overflow-hidden">
                {showBottleImage && bottleSrc ? (
                  <img
                    src={bottleSrc}
                    alt={candidate.name}
                    loading="lazy"
                    decoding="async"
                    onError={() => setFailedImageUrl(bottleSrc)}
                    className="w-full h-full object-contain drop-shadow"
                  />
                ) : (
                  <WineryCatalogBottleSilhouette className="w-8 h-20 text-neutral-600" />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-3">
                {/* Descripción completa */}
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 block">
                    Descripción completa
                  </span>
                  <p className="text-xs text-neutral-300 font-sans leading-relaxed">
                    {candidate.description?.trim() || 'Sin descripción registrada.'}
                  </p>
                </div>

                {/* Cosechas */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 block">
                    Cosechas registradas
                  </span>
                  {sortedVintages.length === 0 ? (
                    <p className="text-xs text-neutral-400 font-sans italic">
                      Sin cosechas visibles
                    </p>
                  ) : (
                    <ul className="flex flex-wrap gap-2">
                      {sortedVintages.map((v) => {
                        const details = [
                          v.alcoholContent != null ? `${v.alcoholContent}% alc.` : null,
                          v.servingTemperature != null ? `${v.servingTemperature}°C` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ');

                        return (
                          <li
                            key={v.id}
                            className="px-2.5 py-1 rounded-lg bg-[#16141b] border border-white/10 text-[11px] font-mono text-neutral-200"
                          >
                            <span className="font-semibold text-amber-200">
                              {v.year ?? 'S/A'}
                            </span>
                            {details && (
                              <span className="text-neutral-400 ml-1.5">· {details}</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Corte de uvas de la cosecha más reciente */}
                {latestGrapeBlend.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 block">
                      Corte de uvas ({latestVintage?.year ?? 'cosecha reciente'})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {latestGrapeBlend.map((grape) => (
                        <span
                          key={grape.grapeId}
                          className="px-2 py-0.5 rounded-md bg-rose-950/30 border border-rose-900/40 text-[11px] font-sans text-rose-200"
                        >
                          {grape.name}
                          {grape.percentage != null ? ` ${grape.percentage}%` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-1">
                  <Link
                    to={`/vinos/${candidate.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-rose-300 hover:text-rose-200 transition-colors"
                  >
                    <span>Ver ficha completa</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
