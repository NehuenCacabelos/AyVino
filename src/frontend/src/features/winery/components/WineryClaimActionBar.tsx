import { Sparkles } from 'lucide-react';

export interface WineryClaimActionBarProps {
  selectedCount: number;
  hiddenSelectedCount: number;
  visibleCount: number;
  allVisibleSelected: boolean;
  isSubmitting: boolean;
  onToggleSelectAllVisible: () => void;
  onClaim: () => void;
}

/**
 * Barra de acción sticky para selección múltiple y reclamo en lote.
 */
export default function WineryClaimActionBar({
  selectedCount,
  hiddenSelectedCount,
  visibleCount,
  allVisibleSelected,
  isSubmitting,
  onToggleSelectAllVisible,
  onClaim,
}: WineryClaimActionBarProps) {
  const selectedLabel =
    selectedCount === 1 ? '1 seleccionado' : `${selectedCount} seleccionados`;

  return (
    <div className="sticky top-20 z-20 rounded-2xl bg-[#121015]/95 backdrop-blur-md border border-white/10 p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl">
      <div className="text-xs font-mono text-neutral-300">
        <span>{selectedLabel}</span>
        {hiddenSelectedCount > 0 && (
          <span className="text-amber-300/90 ml-1.5">
            ({hiddenSelectedCount} fuera del filtro)
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onToggleSelectAllVisible}
          disabled={visibleCount === 0}
          className="px-3.5 py-2 rounded-xl border border-white/10 text-xs font-mono uppercase tracking-wider text-neutral-300 hover:text-white cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {allVisibleSelected ? 'Desmarcar todos' : 'Seleccionar todos'}
        </button>

        <button
          type="button"
          onClick={onClaim}
          disabled={selectedCount === 0 || isSubmitting}
          className="inline-flex items-center gap-2 rounded-xl bg-[#6e1a24] hover:bg-[#85222e] text-zinc-100 border border-rose-800/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <div className="h-4 w-4 border-2 border-rose-200/30 border-t-rose-100 rounded-full animate-spin" />
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Reclamar ({selectedCount})</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
