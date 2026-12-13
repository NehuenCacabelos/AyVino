import { Link } from 'react-router-dom';
import Badge from '@mui/material/Badge';
import { Plus, Sparkles, ArrowUpRight, ClipboardList } from 'lucide-react';
import { useClaimCandidatesCount } from '../hooks';

export interface WineryQuickActionsProps {
  wineryId?: number;
  isApproved?: boolean;
  incompleteCount?: number;
}

/**
 * WineryQuickActions Component
 * Grilla de accesos directos a las tareas operativas clave de la bodega (3 base u 4 con datos pendientes).
 */
export default function WineryQuickActions({
  wineryId,
  isApproved,
  incompleteCount,
}: WineryQuickActionsProps) {
  const canViewPublicProfile = Boolean(isApproved && wineryId);
  const { count: claimCount } = useClaimCandidatesCount(wineryId, canViewPublicProfile);
  const showIncompleteCard = typeof incompleteCount === 'number' && incompleteCount > 0;

  const actions = [
    {
      title: 'Publicar etiqueta',
      description: 'Creá una nueva ficha técnica con su corte de uvas, añada inicial y temperaturas recomendadas.',
      to: '/bodega/vinos/nuevo',
      icon: Plus,
      badge: 'Catálogo',
      color: 'rose',
      highlight: true,
      disabled: false,
    },
    {
      title: 'Reclamar vinos comunitarios',
      description: 'Adoptá botellas subidas por la comunidad para convertirlas en fichas oficiales conservando sus catas.',
      to: '/bodega/reclamar',
      icon: Sparkles,
      badge: 'Comunidad',
      color: 'amber',
      highlight: false,
      disabled: false,
    },
    {
      title: canViewPublicProfile ? 'Ver perfil público' : 'Perfil público (en revisión)',
      description: canViewPublicProfile
        ? 'Consultá cómo los miembros y sommeliers visualizan la vidriera de tu bodega.'
        : 'Tu vidriera oficial estará visible para toda la comunidad cuando tu bodega sea aprobada.',
      to: canViewPublicProfile ? `/bodegas/${wineryId}` : undefined,
      icon: ArrowUpRight,
      badge: canViewPublicProfile ? 'Vista Externa' : 'En Espera',
      color: 'stone',
      highlight: false,
      disabled: !canViewPublicProfile,
    },
    ...(showIncompleteCard
      ? [
          {
            title: 'Vinos con datos pendientes',
            description:
              'Completá la información de tus etiquetas para que su ficha quede más precisa.',
            to: '/bodega/vinos?datos=incompletos',
            icon: ClipboardList,
            badge: 'Catálogo',
            color: 'amber',
            highlight: false,
            disabled: false,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-lg font-semibold text-neutral-100 tracking-tight">
          Accesos Rápidos
        </h2>
      </div>

      <div
        className={
          showIncompleteCard
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'
            : 'grid grid-cols-1 md:grid-cols-3 gap-4'
        }
      >
        {actions.map((act) => {
          const Icon = act.icon;

          if (act.disabled || !act.to) {
            return (
              <div
                key={act.title}
                className="p-5 rounded-2xl bg-[#121015]/60 border border-white/5 flex flex-col justify-between shadow-lg opacity-60 cursor-default"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center border shadow-sm bg-stone-900 border-white/10 text-neutral-400">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                      {act.badge}
                    </span>
                  </div>

                  <h3 className="font-serif text-base font-semibold text-neutral-300">
                    {act.title}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1.5 font-sans leading-relaxed">
                    {act.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs font-mono uppercase tracking-wider text-neutral-500">
                  <span>Disponible al aprobar</span>
                  <span>—</span>
                </div>
              </div>
            );
          }

          const isClaimCard = act.to === '/bodega/reclamar';
          const isIncompleteCard = act.to === '/bodega/vinos?datos=incompletos';
          const badgeCount = isClaimCard
            ? claimCount
            : isIncompleteCard
              ? (incompleteCount ?? 0)
              : 0;
          const showBadge = badgeCount > 0;
          const footerLabel =
            isClaimCard && showBadge
              ? `${claimCount} para revisar`
              : isIncompleteCard && showBadge
                ? `${incompleteCount} para completar`
                : 'Ingresar';
          const ariaLabel =
            isClaimCard && showBadge
              ? `Reclamar vinos comunitarios, ${claimCount} para revisar`
              : isIncompleteCard && showBadge
                ? `Vinos con datos pendientes, ${incompleteCount} para completar`
                : undefined;

          const iconBox = (
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center border shadow-sm transition-colors ${
                act.color === 'rose'
                  ? 'bg-rose-950/30 border-rose-900/40 text-rose-300 group-hover:bg-rose-950/50'
                  : act.color === 'amber'
                    ? 'bg-amber-950/30 border-amber-900/40 text-amber-300 group-hover:bg-amber-950/50'
                    : 'bg-stone-900 border-white/10 text-neutral-300 group-hover:bg-stone-800'
              }`}
            >
              <Icon className="w-4 h-4" />
            </div>
          );

          return (
            <Link
              key={act.title}
              to={act.to}
              aria-label={ariaLabel}
              className={`group p-5 rounded-2xl border transition-all flex flex-col justify-between shadow-lg hover:-translate-y-0.5 duration-200 ${
                act.highlight
                  ? 'bg-[#1a1114] border-rose-900/40 hover:border-rose-700/50'
                  : 'bg-[#121015] border-white/10 hover:border-white/20'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  {showBadge ? (
                    <Badge
                      badgeContent={badgeCount}
                      max={99}
                      sx={{
                        '& .MuiBadge-badge': {
                          bgcolor: '#e11d48',
                          color: '#ffffff',
                          fontWeight: 700,
                          fontSize: '0.68rem',
                          minWidth: 18,
                          height: 18,
                          px: 0.5,
                        },
                      }}
                    >
                      {iconBox}
                    </Badge>
                  ) : (
                    iconBox
                  )}
                  <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                    {act.badge}
                  </span>
                </div>

                <h3 className="font-serif text-base font-semibold text-neutral-100 group-hover:text-rose-200 transition-colors">
                  {act.title}
                </h3>
                <p className="text-xs text-neutral-400 mt-1.5 font-sans leading-relaxed">
                  {act.description}
                </p>
              </div>

              <div
                className={`mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs font-mono uppercase tracking-wider ${
                  act.highlight
                    ? 'text-rose-300/80 group-hover:text-rose-200'
                    : 'text-neutral-400 group-hover:text-neutral-200'
                }`}
              >
                <span>{footerLabel}</span>
                <span className="transition-transform group-hover:translate-x-1">→</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
