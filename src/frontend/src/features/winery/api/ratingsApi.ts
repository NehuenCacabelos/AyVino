import apiClient from '../../../services/apiClient';
import type { WineryRatingsOverviewDto } from '../types/ratings';

/**
 * Obtiene el análisis agregado de puntajes, reseñas y presencia en cavas de la bodega autenticada.
 */
export async function getRatingsOverview(signal?: AbortSignal): Promise<WineryRatingsOverviewDto> {
  const response = await apiClient.get<WineryRatingsOverviewDto>('/wineries/me/ratings-overview', {
    signal,
  });
  return response.data;
}
