import Button from '@mui/material/Button';
import { Wine, SearchX, Plus, RotateCcw, CheckCircle2 } from 'lucide-react';

export interface WineryCatalogEmptyStateProps {
  isFiltered: boolean;
  isAllDataCompleteEmpty?: boolean;
  onClearDataStatusFilter?: () => void;
  onResetFilters?: () => void;
  onCreateWine?: () => void;
  canCreateWine?: boolean;
}

export default function WineryCatalogEmptyState({
  isFiltered,
  isAllDataCompleteEmpty = false,
  onClearDataStatusFilter,
  onResetFilters,
  onCreateWine,
  canCreateWine = true,
}: WineryCatalogEmptyStateProps) {
  if (isAllDataCompleteEmpty) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl bg-[#121015] border border-white/5 space-y-4 shadow-sm animate-in fade-in">
        <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-800/40 text-emerald-300">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="max-w-md space-y-1">
          <h3 className="font-serif text-lg font-semibold text-zinc-100">
            Todos tus vinos tienen sus datos completos.
          </h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            No tenés etiquetas con información técnica o sensorial pendiente de carga.
          </p>
        </div>
        {onClearDataStatusFilter && (
          <Button
            type="button"
            variant="outlined"
            size="small"
            startIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={onClearDataStatusFilter}
            sx={{
              textTransform: 'none',
              borderRadius: '12px',
              borderColor: 'rgba(255, 255, 255, 0.14)',
              color: '#e4e4e7',
              fontSize: '0.75rem',
              fontWeight: 600,
              '&:hover': {
                borderColor: 'rgba(255, 255, 255, 0.28)',
                bgcolor: 'rgba(255, 255, 255, 0.06)',
              },
            }}
          >
            Quitar filtro
          </Button>
        )}
      </div>
    );
  }

  if (isFiltered) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl bg-[#121015] border border-white/5 space-y-4 shadow-sm animate-in fade-in">
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-neutral-400">
          <SearchX className="w-8 h-8" />
        </div>
        <div className="max-w-md space-y-1">
          <h3 className="font-serif text-lg font-semibold text-zinc-100">
            No se encontraron etiquetas
          </h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Ninguna etiqueta coincide con los filtros aplicados. Probá modificando la búsqueda o los criterios seleccionados.
          </p>
        </div>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restablecer filtros</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center p-14 text-center rounded-2xl bg-[#121015] border border-white/5 space-y-4 shadow-sm animate-in fade-in">
      <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-neutral-400">
        <Wine className="w-8 h-8" />
      </div>
      <div className="max-w-md space-y-1">
        <h3 className="font-serif text-lg font-semibold text-zinc-100">
          Tu catálogo está vacío
        </h3>
        <p className="text-xs text-neutral-400 leading-relaxed">
          Comenzá cargando la primera etiqueta de tu bodega con sus cosechas y detalles para darlas a conocer a la comunidad.
        </p>
      </div>
      {canCreateWine && onCreateWine && (
        <button
          type="button"
          onClick={onCreateWine}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6e1a24] hover:bg-[#85222e] border border-rose-800/40 text-xs font-semibold uppercase tracking-wider text-white transition-all shadow-md active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Cargar primera etiqueta</span>
        </button>
      )}
    </div>
  );
}
