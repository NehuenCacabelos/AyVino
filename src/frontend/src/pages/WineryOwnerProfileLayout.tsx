import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Settings, AlertTriangle, Loader2, Building2 } from 'lucide-react';
import { isAxiosError } from 'axios';
import {
  useWinery,
  getWineryPublicProfile,
  WineryProfileHeader,
  WineryStatusBanner,
  type WineryPublicProfileResponseDto,
} from '../features/winery';
import type { WineryPublicOutletContext } from './WineryPublicProfileLayout';

const OWNER_PROFILE_BASE_PATH = '/bodega/perfil';

/**
 * WineryOwnerProfileLayout Component (/bodega/perfil)
 * Layout del perfil del dueño dentro de WineryLayout (sin TopBar ni footer propios).
 * Comparte exactamente la misma estructura visual full-bleed de /bodegas/:id.
 */
export default function WineryOwnerProfileLayout() {
  const { winery } = useWinery();
  const wineryId = winery?.id;

  const [profile, setProfile] = useState<WineryPublicProfileResponseDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(wineryId));
  const [error, setError] = useState<string | null>(null);
  const [isNotFound, setIsNotFound] = useState<boolean>(false);

  const loadProfile = useCallback(
    async (signal?: AbortSignal) => {
      if (!wineryId) {
        setIsLoading(false);
        return;
      }

      try {
        const data = await getWineryPublicProfile(wineryId, signal);
        setProfile(data);
        setError(null);
        setIsNotFound(false);
      } catch (err: unknown) {
        if (signal?.aborted) return;

        if (isAxiosError(err)) {
          if (err.response?.status === 404) {
            setIsNotFound(true);
            return;
          }
          setError(
            (err.response?.data as { detail?: string })?.detail ||
              'No se pudo cargar el perfil de tu bodega.',
          );
        } else {
          setError('Ocurrió un error inesperado al conectar con el servidor.');
        }
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [wineryId],
  );

  useEffect(() => {
    const controller = new AbortController();

    Promise.resolve().then(() => {
      void loadProfile(controller.signal);
    });

    return () => {
      controller.abort();
    };
  }, [loadProfile]);

  const handleReload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setIsNotFound(false);
    await loadProfile();
  }, [loadProfile]);

  const locationLabel = useMemo(() => {
    const loc = profile?.location ?? winery?.location;
    if (!loc) return 'Argentina';
    const parts = [loc.regionName, loc.stateName].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : 'Argentina';
  }, [profile?.location, winery?.location]);

  const contextValue = useMemo<WineryPublicOutletContext | null>(() => {
    if (!profile) return null;
    return {
      profile,
      locationLabel,
      basePath: OWNER_PROFILE_BASE_PATH,
      reloadProfile: handleReload,
    };
  }, [profile, locationLabel, handleReload]);

  // Estado 1: 404 (ej. bodega aún no visible en endpoint público)
  if (isNotFound) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center p-6 max-w-7xl mx-auto w-full space-y-6 animate-in fade-in duration-200">
        {winery && winery.status !== 'Approved' && (
          <div className="w-full max-w-xl">
            <WineryStatusBanner status={winery.status} wineryName={winery.name} />
          </div>
        )}

        <div className="rounded-3xl bg-[#121015] border border-white/5 p-8 sm:p-10 text-center space-y-4 shadow-2xl max-w-md w-full">
          <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-zinc-400">
            <Building2 className="w-7 h-7 text-rose-400/80" />
          </div>
          <h1 className="font-serif text-2xl font-medium text-white tracking-tight">
            Vista de perfil no disponible
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed font-sans">
            Tu bodega todavía no está disponible en la vista pública. Podés continuar editando tus datos institucionales desde la configuración.
          </p>
          <div className="pt-2">
            <Link
              to="/bodega/configuracion"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#6e1a24] hover:bg-[#85222e] text-white text-xs font-mono uppercase tracking-wider font-semibold transition-all shadow-md"
            >
              <Settings className="w-4 h-4" />
              <span>Editar configuración</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Estado 2: Error con reintento
  if (error) {
    return (
      <main className="flex-1 flex items-center justify-center p-6 max-w-7xl mx-auto w-full">
        <div className="rounded-3xl bg-[#121015] border border-white/5 p-8 text-center space-y-4 shadow-2xl max-w-md w-full">
          <div className="w-14 h-14 rounded-2xl bg-rose-950/30 border border-rose-900/40 flex items-center justify-center mx-auto text-rose-400">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h1 className="font-serif text-2xl font-medium text-white tracking-tight">
            Ocurrió un inconveniente
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed font-sans">{error}</p>
          <button
            type="button"
            onClick={() => void handleReload()}
            className="px-5 py-2.5 rounded-xl bg-[#6e1a24] hover:bg-[#85222e] text-xs font-mono uppercase tracking-wider text-white transition-colors cursor-pointer shadow-lg"
          >
            Reintentar
          </button>
        </div>
      </main>
    );
  }

  // Estado 3: Carga con esqueletos full-bleed
  if (isLoading || !profile) {
    return (
      <div className="flex-1 flex flex-col">
        <div className="w-full h-44 sm:h-52 md:h-60 lg:h-64 bg-zinc-900/40 animate-pulse" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full -mt-14 sm:-mt-16">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-zinc-900 border-4 border-[#0b0b0e] animate-pulse" />
            <div className="space-y-3 pt-4 sm:pt-6 flex-1">
              <div className="h-8 w-64 bg-zinc-900 rounded-lg animate-pulse" />
              <div className="h-4 w-40 bg-zinc-900/60 rounded animate-pulse" />
            </div>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center p-12">
          <Loader2 className="w-8 h-8 text-rose-500 animate-spin" />
        </div>
      </div>
    );
  }

  // Estado 4: Vista principal del dueño idéntica a /bodegas/:id
  return (
    <div className="flex-1 flex flex-col animate-in fade-in duration-300">
      <WineryProfileHeader
        profile={profile}
        locationLabel={locationLabel}
        basePath={OWNER_PROFILE_BASE_PATH}
        actions={
          <Link
            to="/bodega/configuracion"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#6e1a24] hover:bg-[#85222e] text-white text-xs font-mono uppercase tracking-wider font-semibold transition-all shadow-md"
          >
            <Settings className="w-4 h-4" />
            <span>Editar configuración</span>
          </Link>
        }
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {contextValue && <Outlet context={contextValue} />}
      </main>
    </div>
  );
}
