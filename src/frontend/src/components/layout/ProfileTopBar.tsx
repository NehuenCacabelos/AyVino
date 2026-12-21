import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ProfileTopBarProps {
  backTo: string;
  backLabel: string;
  useHistoryBack?: boolean;
  rightAction?: React.ReactNode;
  className?: string;
}

/**
 * ProfileTopBar Component
 * Barra superior contextual minimalista para vistas inmersivas (/perfil y /cuenta):
 * - Oculta la sobrecarga del Navbar global para maximizar el espacio útil.
 * - Brinda vía de escape clara mediante el logo AyVino. y botón "← Volver".
 * - Fija en el tope con backdrop-blur e interfaces de bordes rectos sobrios.
 */
export default function ProfileTopBar({
  backTo,
  backLabel,
  useHistoryBack = false,
  rightAction,
  className,
}: ProfileTopBarProps) {
  const navigate = useNavigate();

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 h-14 bg-[#0b0b0e]/90 backdrop-blur-md border-b border-white/10 transition-colors',
        className
      )}
    >
      <div className="max-w-7xl mx-auto h-full px-6 flex items-center justify-between">
        {/* Lado izquierdo: Marca y Botón de Retorno */}
        <div className="flex items-center gap-4 sm:gap-6">
          <Link
            to="/dashboard"
            className="text-lg font-bold tracking-tight text-neutral-100 hover:text-white transition-colors"
          >
            AyVino<span className="text-rose-500">.</span>
          </Link>

          <div className="h-4 w-px bg-white/10" aria-hidden="true" />

          {useHistoryBack ? (
            <button
              type="button"
              onClick={() => {
                if (window.history.length > 1) {
                  navigate(-1);
                } else {
                  navigate(backTo);
                }
              }}
              className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-zinc-400" />
              <span>{backLabel}</span>
            </button>
          ) : (
            <Link
              to={backTo}
              className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-zinc-400" />
              <span>{backLabel}</span>
            </Link>
          )}
        </div>

        {/* Lado derecho: Acciones contextuales */}
        {rightAction && (
          <div className="flex items-center gap-3">
            {rightAction}
          </div>
        )}
      </div>
    </header>
  );
}

