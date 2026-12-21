import apiClient from '../../../services/apiClient';
import type {
  StateResponseDto,
  CityResponseDto,
  LocationResponseDto,
  ResolvedLocationResponseDto,
  AddressSuggestion,
} from '../types';

/**
 * Obtiene todas las provincias vitivinícolas argentinas registradas.
 */
export async function getStates(): Promise<StateResponseDto[]> {
  const response = await apiClient.get<StateResponseDto[]>('/states');
  return response.data;
}

/**
 * Obtiene una provincia por su ID.
 */
export async function getStateById(id: number): Promise<StateResponseDto> {
  const response = await apiClient.get<StateResponseDto>(`/states/${id}`);
  return response.data;
}

/**
 * Lista ciudades vitivinícolas, con filtro opcional por provincia y estado de moderación.
 */
export async function getCities(params?: {
  pageNumber?: number;
  pageSize?: number;
  stateId?: number;
  status?: string;
}): Promise<CityResponseDto[]> {
  const response = await apiClient.get<CityResponseDto[]>('/cities', {
    params: {
      pageNumber: params?.pageNumber ?? 1,
      pageSize: params?.pageSize ?? 100,
      stateId: params?.stateId,
      status: params?.status,
    },
  });
  return response.data;
}

/**
 * Obtiene una ciudad por su ID.
 */
export async function getCityById(id: number): Promise<CityResponseDto> {
  const response = await apiClient.get<CityResponseDto>(`/cities/${id}`);
  return response.data;
}

/**
 * Lista ubicaciones / terruños con nombres geográficos resueltos.
 */
export async function getLocations(params?: {
  pageNumber?: number;
  pageSize?: number;
  stateId?: number;
}): Promise<LocationResponseDto[]> {
  const response = await apiClient.get<LocationResponseDto[]>('/locations', {
    params: {
      pageNumber: params?.pageNumber ?? 1,
      pageSize: params?.pageSize ?? 100,
      stateId: params?.stateId,
    },
  });
  return response.data;
}

/**
 * Obtiene una ubicación resuelta por ID.
 */
export async function getLocationById(id: number): Promise<LocationResponseDto> {
  const response = await apiClient.get<LocationResponseDto>(`/locations/${id}`);
  return response.data;
}

/**
 * Resuelve coordenadas geográficas contra el servicio oficial de Georef (/api/locations/resolve).
 */
export async function resolveLocation(
  latitude: number,
  longitude: number,
): Promise<ResolvedLocationResponseDto> {
  const response = await apiClient.get<ResolvedLocationResponseDto>('/locations/resolve', {
    params: { lat: latitude, lon: longitude },
  });
  return response.data;
}

interface NominatimSearchItem {
  place_id: number | string;
  display_name: string;
  lat: string;
  lon: string;
}

/**
 * Busca direcciones en Argentina mediante Nominatim (OpenStreetMap, gratuito y sin API key).
 */
export async function searchAddressSuggestions(
  query: string,
  signal?: AbortSignal,
): Promise<AddressSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const params = new URLSearchParams({
    q: trimmed,
    format: 'jsonv2',
    countrycodes: 'ar',
    limit: '5',
    addressdetails: '1',
  });

  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    method: 'GET',
    signal,
    headers: {
      Accept: 'application/json',
      'Accept-Language': 'es',
    },
  });

  if (!response.ok) {
    throw new Error('No se pudo consultar el servicio de direcciones.');
  }

  const data = (await response.json()) as NominatimSearchItem[];
  return data
    .map((item) => ({
      id: String(item.place_id),
      displayName: item.display_name,
      latitude: Number(item.lat),
      longitude: Number(item.lon),
    }))
    .filter((item) => !Number.isNaN(item.latitude) && !Number.isNaN(item.longitude));
}

