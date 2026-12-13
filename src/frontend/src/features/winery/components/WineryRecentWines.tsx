import { Link } from 'react-router-dom';
import Box from '@mui/material/Box';
import { Wine, Plus, ArrowRight } from 'lucide-react';
import type { WineryPublicCatalogWineDto } from '../types';
import { DashboardWineCard, WineCardSkeleton } from '../../dashboard';
import { adaptWineryPublicCatalogWineToDashboardWine } from '../utils/publicCatalogAdapter';
import { getAttentionStatusChips } from '../utils/catalogUtils';

export interface WineryRecentWinesProps {
  wines: WineryPublicCatalogWineDto[];
  isLoading: boolean;
  totalCount?: number;
  onOpenCreateModal?: () => void;
  wineryName?: string;
  wineryId?: number;
  regionName?: string;
  wineryStatus?: string;
}

/**
 * WineryRecentWines Component
 * Sección que resume las últimas etiquetas registradas por la bodega usando DashboardWineCard.
 * Muestra hasta 8 etiquetas en una grilla responsive idéntica a la del catálogo de usuario.
 */
export default function WineryRecentWines({
  wines,
  isLoading,
  totalCount,
  onOpenCreateModal,
  wineryName,
  wineryId,
  regionName,
  wineryStatus,
}: WineryRecentWinesProps) {

  // Asegurar que cada vino cumpla el contrato de WineryPublicCatalogWineDto (en caso de datos legacy)
  const safeWines: WineryPublicCatalogWineDto[] = (wines || []).map((w) => ({
    ...w,
    vintages: Array.isArray(w.vintages) ? w.vintages : [],
  }));

  // Mostrar hasta 8 etiquetas (dos filas de cuatro)
  const previewWines = safeWines.slice(0, 8);
  const totalLabels = totalCount ?? safeWines.length;

  return (
    <div className="space-y-6 w-full max-w-[1280px] mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-lg font-semibold text-neutral-100 tracking-tight">
            Etiquetas Registradas
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5 font-sans">
            Últimas botellas oficiales incorporadas al catálogo de AyVino.
          </p>
        </div>
      </div>

      {isLoading ? (
        /* Skeletons de Carga */
        <Box
          component="ul"
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              lg: 'repeat(4, 1fr)',
            },
            gap: 2.5,
            m: 0,
            p: 0,
            listStyle: 'none',
          }}
        >
          {['sk-1', 'sk-2', 'sk-3', 'sk-4', 'sk-5', 'sk-6', 'sk-7', 'sk-8'].map((slotKey) => (
            <WineCardSkeleton key={slotKey} />
          ))}
        </Box>
      ) : previewWines.length === 0 ? (
        /* Empty State */
        <div className="rounded-2xl bg-[#121015] border border-white/10 p-8 sm:p-10 text-center shadow-lg space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-stone-900 border border-white/10 text-rose-300 mx-auto flex items-center justify-center shadow-sm">
            <Wine className="w-6 h-6" />
          </div>

          <div className="max-w-md mx-auto space-y-1.5">
            <h3 className="font-serif text-lg font-semibold text-neutral-100">
              Todavía no publicaste ninguna etiqueta
            </h3>
            <p className="text-xs text-neutral-400 font-sans leading-relaxed">
              Comenzá cargando tu primer vino oficial para que la comunidad de aficionados y
              sommeliers pueda descubrirlo, agregarlo a su cava y compartir sus notas de cata.
            </p>
          </div>

          <div className="pt-2">
            {onOpenCreateModal ? (
              <button
                type="button"
                onClick={onOpenCreateModal}
                className="inline-flex items-center gap-2 rounded-xl bg-[#6e1a24] hover:bg-[#85222e] text-zinc-100 border border-rose-800/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Cargar primera etiqueta</span>
              </button>
            ) : (
              <Link
                to="/bodega/vinos/nuevo"
                className="inline-flex items-center gap-2 rounded-xl bg-[#6e1a24] hover:bg-[#85222e] text-zinc-100 border border-rose-800/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Cargar primera etiqueta</span>
              </Link>
            )}
          </div>
        </div>
      ) : (
        /* Grilla de Vinos Recientes */
        <div className="space-y-4">
          <Box
            component="ul"
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                lg: 'repeat(4, 1fr)',
              },
              gap: 2.5,
              m: 0,
              p: 0,
              listStyle: 'none',
            }}
          >
            {previewWines.map((wine) => (
              <DashboardWineCard
                key={wine.id}
                wine={adaptWineryPublicCatalogWineToDashboardWine(
                  wine,
                  wineryName,
                  wineryId,
                  regionName
                )}
                to={`/bodega/vinos/${wine.id}`}
                hideQuickActions
                statusChips={getAttentionStatusChips(wine.vintages, wineryStatus)}
              />
            ))}
          </Box>

          {/* "Ver todas (n)" debajo de la grilla, alineado a la derecha, solo si hay etiquetas */}
          <div className="flex justify-end pt-2">
            <Link
              to="/bodega/vinos"
              className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-rose-300 hover:text-rose-200 transition-colors font-medium"
            >
              <span>Ver todas ({totalLabels})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
