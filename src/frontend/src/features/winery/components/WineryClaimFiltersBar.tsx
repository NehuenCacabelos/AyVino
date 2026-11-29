import { Search, X } from 'lucide-react';
import { getWineTypeBadge } from '../utils/wineryUtils';

export type ClaimReviewsFilter = 'all' | 'with' | 'without';

const WINE_TYPE_KEYS = ['Red', 'White', 'Rose', 'Sparkling', 'Orange'] as const;

export interface WineryClaimFiltersBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  wineTypeFilter: string;
  onWineTypeChange: (value: string) => void;
  reviewsFilter: ClaimReviewsFilter;
  onReviewsFilterChange: (value: ClaimReviewsFilter) => void;
  visibleCount: number;
  totalCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

/**
 * Barra de filtros en cliente para candidatos comunitarios de /bodega/reclamar.
 */
export default function WineryClaimFiltersBar({
  searchQuery,
  onSearchChange,
  wineTypeFilter,
  onWineTypeChange,
  reviewsFilter,
  onReviewsFilterChange,
  visibleCount,
  totalCount,
  hasActiveFilters,
  onClearFilters,
}: WineryClaimFiltersBarProps) {
  return (
    <div className="rounded-2xl bg-[#121015] border border-white/10 p-4 space-y-3 shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        {/* Buscador por nombre */}
        <div className="relative md:col-span-6">
          <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar etiqueta por nombre..."
            aria-label="Buscar por nombre"
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#0b0a0e] border border-white/10 focus:border-rose-700/60 focus:outline-none text-xs text-neutral-100 placeholder:text-neutral-500 font-sans"
          />
        </div>

        {/* Filtro por tipo de vino */}
        <div className="md:col-span-3">
          <select
            value={wineTypeFilter}
            onChange={(e) => onWineTypeChange(e.target.value)}
            aria-label="Tipo de vino"
            className="w-full px-3 py-2 rounded-xl bg-[#0b0a0e] border border-white/10 focus:border-rose-700/60 focus:outline-none text-xs text-neutral-200 font-sans cursor-pointer"
          >
            <option value="">Todos</option>
            {WINE_TYPE_KEYS.map((typeKey) => (
              <option key={typeKey} value={typeKey}>
                {getWineTypeBadge(typeKey).label}
              </option>
            ))}
          </select>
        </div>

        {/* Filtro por reseñas */}
        <div className="md:col-span-3">
          <select
            value={reviewsFilter}
            onChange={(e) => onReviewsFilterChange(e.target.value as ClaimReviewsFilter)}
            aria-label="Reseñas"
            className="w-full px-3 py-2 rounded-xl bg-[#0b0a0e] border border-white/10 focus:border-rose-700/60 focus:outline-none text-xs text-neutral-200 font-sans cursor-pointer"
          >
            <option value="all">Todos</option>
            <option value="with">Con reseñas</option>
            <option value="without">Sin reseñas</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono text-neutral-400">
        <span>
          Mostrando {visibleCount} de {totalCount}
        </span>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200 cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            <span>Limpiar filtros</span>
          </button>
        )}
      </div>
    </div>
  );
}
