/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { getMyCatalog } from '../api/wineryCatalogApi';
import type { WineryCatalogResponseDto } from '../types/catalog';
import { useWinery } from './WineryContext';

export interface WineryCatalogContextValue {
  catalog: WineryCatalogResponseDto | null;
  isLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const WineryCatalogContext = createContext<WineryCatalogContextValue | undefined>(undefined);

export interface WineryCatalogProviderProps {
  children: ReactNode;
}

export function WineryCatalogProvider({ children }: WineryCatalogProviderProps) {
  const { winery } = useWinery();
  const wineryId = winery?.id;
  const [catalog, setCatalog] = useState<WineryCatalogResponseDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(wineryId));
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const hasCatalogRef = useRef(false);

  const fetchCatalog = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!wineryId) {
        hasCatalogRef.current = false;
        setCatalog(null);
        setIsLoading(false);
        return;
      }

      const currentRequestId = ++requestIdRef.current;
      if (!options?.silent) {
        setIsLoading(true);
      }

      try {
        const data = await getMyCatalog();
        if (requestIdRef.current === currentRequestId) {
          hasCatalogRef.current = true;
          setCatalog(data);
          setError(null);
        }
      } catch (err: unknown) {
        if (requestIdRef.current === currentRequestId) {
          setError(err instanceof Error ? err.message : 'Error al cargar el catálogo de la bodega.');
        }
      } finally {
        if (requestIdRef.current === currentRequestId && !options?.silent) {
          setIsLoading(false);
        }
      }
    },
    [wineryId],
  );

  useEffect(() => {
    void Promise.resolve().then(() => fetchCatalog({ silent: false }));

    return () => {
      requestIdRef.current += 1;
    };
  }, [fetchCatalog]);

  const reload = useCallback(async () => {
    await fetchCatalog({ silent: hasCatalogRef.current });
  }, [fetchCatalog]);

  const value = useMemo(
    () => ({
      catalog,
      isLoading,
      error,
      reload,
    }),
    [catalog, isLoading, error, reload],
  );

  return (
    <WineryCatalogContext.Provider value={value}>
      {children}
    </WineryCatalogContext.Provider>
  );
}

const defaultCatalogContextValue: WineryCatalogContextValue = {
  catalog: null,
  isLoading: false,
  error: null,
  reload: async () => {},
};

export function useWineryCatalog(): WineryCatalogContextValue {
  const context = useContext(WineryCatalogContext);
  return context ?? defaultCatalogContextValue;
}
