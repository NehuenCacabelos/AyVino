import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import Tooltip from '@mui/material/Tooltip';
import {
  Menu,
  X,
  Settings,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../auth';
import { useWinery } from '../context/WineryContext';
import WineryLogo from './WineryLogo';
import WineryProfileMenu from './WineryProfileMenu';
import { cn } from '../../../lib/utils';

/**
 * WineryNavbar Component
 * Barra de navegación superior persistente para el panel de bodega (/bodega/*).
 * Réplica visual de DashboardNavbar pero 100% desacoplada para el área institucional de productores:
 * - Logo "AyVino." a la izquierda con punto borgoña.
 * - Enlaces de navegación institucional con NavLink e isActive.
 * - Avatar/Logo de la bodega con menú desplegable para Configuración, Ver perfil público y Cerrar sesión.
 * - Menú responsive para dispositivos móviles.
 */
export default function WineryNavbar() {
  const { user, logout } = useAuth();
  const { winery } = useWinery();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Cerrar menú móvil al presionar Escape (MuiMenu gestiona Escape y clic externo por sí mismo)
  useEffect(() => {
    if (!mobileMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const navLinks = [
    { label: 'Inicio', to: '/bodega/dashboard', end: true },
    { label: 'Mi catálogo', to: '/bodega/vinos', end: false },
    { label: 'Mi perfil', to: '/bodega/perfil', end: false },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-[#0a0a0c]/90 backdrop-blur-md border-b border-white/[0.08] transition-colors">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        
        {/* Lado Izquierdo: Marca AyVino. y Enlaces Principales */}
        <div className="flex items-center gap-6 lg:gap-8">
          <Link
            to="/bodega/dashboard"
            className="text-xl font-bold tracking-tight text-zinc-100 hover:text-white transition-colors shrink-0"
          >
            AyVino<span className="text-rose-500">.</span>
          </Link>

          <span className="hidden md:inline-block h-4 w-px bg-white/10" aria-hidden="true" />

          {/* Enlaces de Navegación Desktop */}
          <nav aria-label="Navegación del panel de bodega" className="hidden md:flex items-center gap-1 sm:gap-2">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all',
                    isActive
                      ? 'bg-[#6e1a24] text-white shadow-sm'
                      : 'text-neutral-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Lado Derecho: Menú de Bodega y Toggle Móvil */}
        <div className="flex items-center gap-3">
          
          {/* Badge de Estado en Desktop (solo En revisión y Rechazada) */}
          {winery && winery.status !== 'Approved' && (
            <div className="hidden lg:flex items-center">
              {winery.status === 'Rejected' ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono text-rose-400 border border-rose-900/40 bg-rose-950/30">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Rechazada
                </span>
              ) : (
                <Tooltip
                  title="Podés editar tu perfil y preparar etiquetas; se publicarán al aprobarse la cuenta."
                  arrow
                  placement="bottom"
                >
                  <span
                    tabIndex={0}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono text-amber-300 border border-amber-900/40 bg-amber-950/30 cursor-help focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-300"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    En revisión
                  </span>
                </Tooltip>
              )}
            </div>
          )}

          {/* Desplegable de Bodega (Desktop) */}
          <WineryProfileMenu
            winery={winery}
            userEmail={user?.email}
            onLogout={handleLogout}
          />

          {/* Toggle Menú Móvil */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 text-neutral-400 hover:text-white transition-colors cursor-pointer focus:outline-none"
            aria-label="Abrir navegación móvil"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Menú Desplegable Móvil */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-white/10 bg-[#0f0f11]/95 backdrop-blur-md px-5 py-4 space-y-3 z-50">
          <div className="flex items-center gap-3 p-3 bg-stone-900/60 rounded-xl border border-white/5">
            <WineryLogo
              framed
              src={winery?.logoUrl}
              logoImageId={winery?.logoImageId}
              name={winery?.name}
              size="md"
              className="w-10 h-10 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-zinc-100 truncate">
                {winery?.name || 'Mi Bodega'}
              </p>
              <p className="text-[11px] text-zinc-400 truncate">
                {user?.username} · {user?.role}
              </p>
            </div>
          </div>

          <nav className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'px-3 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors',
                    isActive
                      ? 'bg-[#6e1a24] text-white shadow-sm'
                      : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}

            <hr className="my-1.5 border-t border-white/5" />

            <Link
              to="/bodega/configuracion"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-neutral-300 hover:text-white"
            >
              <Settings className="w-3.5 h-3.5 text-neutral-400" />
              <span>Configuración</span>
            </Link>
          </nav>

          <div className="pt-2 border-t border-white/5">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                void handleLogout();
              }}
              className="w-full text-center py-2.5 rounded-xl border border-rose-500/20 text-rose-400 font-medium text-xs font-mono uppercase tracking-wider hover:bg-rose-500/10 cursor-pointer"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
