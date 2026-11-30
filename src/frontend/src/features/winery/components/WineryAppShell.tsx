import { Navigate, Outlet } from 'react-router-dom';
import { useMyWinery } from '../hooks/useMyWinery';
import { WineryProvider } from '../context/WineryContext';
import WineryNavbar from './WineryNavbar';
import WineryLoadingState from './WineryLoadingState';

/**
 * Shell de bodega para rutas compartidas bajo AppLayout (p. ej. /maridaje, /vinos/:id).
 * Provee WineryProvider, WineryNavbar y el footer editorial sin montar WineryCatalogProvider,
 * WineryStatusBanner ni contexto de cava de usuario.
 */
export default function WineryAppShell() {
  const wineryData = useMyWinery();
  const { isLoading, error, isNotFound } = wineryData;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0c] flex items-center justify-center">
        <WineryLoadingState message="Cargando..." />
      </div>
    );
  }

  if (isNotFound || error) {
    return <Navigate to="/bodega/dashboard" replace />;
  }

  return (
    <WineryProvider value={wineryData}>
      <div className="min-h-screen bg-[#0a0a0c] text-neutral-200 font-sans selection:bg-[#6e1a24] selection:text-white flex flex-col justify-between">
        {/* Navbar Superior Persistente de Bodega */}
        <WineryNavbar />

        {/* Contenedor dinámico de rutas hijas (ya incluye su propio padding superior) */}
        <div className="flex-1 flex flex-col">
          <Outlet />
        </div>

        {/* Footer Editorial Persistente */}
        <footer className="border-t border-neutral-800 bg-[#0c0c0e] transition-colors">
          <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-8 text-xs text-neutral-500">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-zinc-100">
                AyVino<span className="text-rose-500">.</span>
              </span>
            </div>

            <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-neutral-500 text-center sm:text-right">
              Beber con moderación · Prohibida su venta a menores de 18 años
            </span>
          </div>
        </footer>
      </div>
    </WineryProvider>
  );
}
