import apiClient from '../../../services/apiClient';
import type { CatalogWineItemDto } from '../../../types/wine';

export interface CatalogFilterItem {
  id: number;
  name: string;
  wineCount: number;
}

export interface CatalogFiltersResponse {
  grapes: CatalogFilterItem[];
  provinces: CatalogFilterItem[];
  wineries: CatalogFilterItem[];
}

export interface WineSuggestion {
  id: number;
  name: string;
  wineryName?: string | null;
  vintage?: number | null;
  imageId?: string | null;
}

export interface WinerySuggestion {
  id: number;
  name: string;
  logoImageId?: string | null;
  location?: string | null;
}

export interface SearchSuggestionsResponse {
  wines: WineSuggestion[];
  wineries: WinerySuggestion[];
  grapes: CatalogFilterItem[];
  regions: CatalogFilterItem[];
}

export interface CatalogSearchParams {
  search?: string;
  name?: string;
  winery?: string;
  year?: number;
  wineType?: string;
  grapeId?: number;
  stateId?: number;
  wineryId?: number;
  minRating?: number;
  maxRating?: number;
  pageNumber?: number;
  pageSize?: number;
}

export interface CatalogFeedBlockDto {
  key: string;
  wineryId?: number | null;
  name: string;
  region: string;
  logoImageId?: string | null;
  isCommunity: boolean;
  totalWines: number;
  wines: CatalogWineItemDto[];
}

export interface CatalogFeedResponseDto {
  seed: string;
  pageNumber: number;
  pageSize: number;
  totalWineries: number;
  hasMore: boolean;
  blocks: CatalogFeedBlockDto[];
}

export interface CatalogFeedParams {
  seed?: string;
  pageNumber?: number;
  pageSize?: number;
  winesPerBlock?: number;
}

const SESSION_STORAGE_KEY = 'ayvino_catalog_filters';
let inMemoryFiltersCache: CatalogFiltersResponse | null = null;

/**
 * Limpia la caché en memoria y en sessionStorage (útil para pruebas unitarias).
 */
export function clearCatalogFiltersCache(): void {
  inMemoryFiltersCache = null;
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Entornos sin sessionStorage
  }
}

/**
 * Obtiene los filtros del catálogo (uvas, provincias, bodegas) con conteo de vinos.
 * Implementa caché de sesión (memoria + sessionStorage).
 */
export async function getCatalogFilters(forceRefresh = false): Promise<CatalogFiltersResponse> {
  if (!forceRefresh && inMemoryFiltersCache) {
    return inMemoryFiltersCache;
  }

  if (!forceRefresh) {
    try {
      const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as CatalogFiltersResponse;
        inMemoryFiltersCache = parsed;
        return parsed;
      }
    } catch {
      // sessionStorage no disponible o JSON inválido
    }
  }

  const response = await apiClient.get<CatalogFiltersResponse>('/catalog/filters');
  inMemoryFiltersCache = response.data;

  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(response.data));
  } catch {
    // ignorar cuota excedida o modo incógnito
  }

  return response.data;
}

export interface SearchSuggestionsFilters {
  grapeId?: number;
  stateId?: number;
  wineryId?: number;
}

/**
 * Obtiene sugerencias agrupadas (vinos, bodegas, uvas, regiones) para el buscador.
 * Soporta filtros activos de cepa, provincia y bodega, cancela con AbortSignal y retorna listas vacías si la consulta tiene menos de 2 caracteres.
 */
export async function getSearchSuggestions(
  q: string,
  filtersOrSignal?: SearchSuggestionsFilters | AbortSignal,
  optionalSignal?: AbortSignal,
): Promise<SearchSuggestionsResponse> {
  const query = q.trim();
  if (query.length < 2) {
    return {
      wines: [],
      wineries: [],
      grapes: [],
      regions: [],
    };
  }

  const filters = filtersOrSignal && !(filtersOrSignal instanceof AbortSignal)
    ? filtersOrSignal
    : undefined;
  const signal = filtersOrSignal instanceof AbortSignal
    ? filtersOrSignal
    : optionalSignal;

  const response = await apiClient.get<SearchSuggestionsResponse>('/search/suggestions', {
    params: {
      q: query,
      grapeId: filters?.grapeId,
      stateId: filters?.stateId,
      wineryId: filters?.wineryId,
    },
    signal,
  });
  return response.data;
}

/**
 * Consulta el catálogo de vinos en tiempo real con soporte de fuzzy search (pg_trgm) y filtros server-side.
 * Acepta un término de búsqueda en texto plano o un objeto CatalogSearchParams, junto a un AbortSignal opcional.
 */
export async function searchCatalogWines(
  queryOrParams?: string | CatalogSearchParams,
  signal?: AbortSignal,
): Promise<CatalogWineItemDto[]> {
  const params: CatalogSearchParams =
    typeof queryOrParams === 'string'
      ? { search: queryOrParams }
      : queryOrParams || {};

  const response = await apiClient.get<CatalogWineItemDto[]>('/wines/search', {
    params: {
      search: params.search?.trim() || undefined,
      name: params.name?.trim() || undefined,
      winery: params.winery?.trim() || undefined,
      year: params.year,
      wineType: params.wineType && params.wineType !== 'Todos' ? params.wineType : undefined,
      grapeId: params.grapeId,
      stateId: params.stateId,
      wineryId: params.wineryId,
      minRating: params.minRating,
      maxRating: params.maxRating,
      pageNumber: params.pageNumber ?? 1,
      pageSize: params.pageSize ?? 24,
    },
    signal,
  });
  return response.data;
}

/**
 * Obtiene el feed paginado de bodegas con rotación determinística por seed
 * y el bloque fijo de Vinos de la Comunidad en la página 1.
 */
export async function getCatalogFeed(
  params: CatalogFeedParams = {},
  signal?: AbortSignal,
): Promise<CatalogFeedResponseDto> {
  const response = await apiClient.get<CatalogFeedResponseDto>('/catalog/feed', {
    params: {
      seed: params.seed,
      pageNumber: params.pageNumber ?? 1,
      pageSize: params.pageSize ?? 4,
      winesPerBlock: params.winesPerBlock ?? 12,
    },
    signal,
  });
  return response.data;
}
