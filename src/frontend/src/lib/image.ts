export type ImageVariant = 'avatar' | 'logo' | 'banner' | 'card' | 'detail' | 'thumb' | 'bottle';

/**
 * Versión de entrega para forzar invalidación de caché ante cambios de transformaciones.
 */
export const WINE_IMAGE_VERSION = 3;
export const BOTTLE_IMAGE_VERSION = WINE_IMAGE_VERSION;

/**
 * Variantes de vinos soportadas con proporción 4:5 y fondo blanco uniforme.
 */
export const WINE_VARIANTS: readonly ImageVariant[] = ['card', 'detail', 'thumb'] as const;

/**
 * Resuelve la URL base del endpoint de imágenes a partir de VITE_API_URL
 * (evitando duplicar `/api`) y usando https://api.ayvino.com.ar en producción como respaldo.
 */
export function resolveImagesApiBase(rawApiUrl?: string | null, isProd: boolean = import.meta.env.PROD): string {
  const trimmed = (rawApiUrl ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return isProd ? 'https://api.ayvino.com.ar/api' : 'http://localhost:5230/api';
  }
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

export const IMAGES_API_BASE = resolveImagesApiBase(import.meta.env.VITE_API_URL, import.meta.env.PROD);
export const API_ORIGIN = IMAGES_API_BASE.replace(/\/api$/, '');

/**
 * Resuelve una URL de imagen proveniente de la API (por ejemplo `/api/images/...?variant=card`)
 * anteponiendo el origen del backend cuando es una ruta relativa a `/api/`.
 */
export function resolveImageSrc(src: string | null | undefined): string | null {
  if (!src || src.trim() === '') return null;
  const trimmed = src.trim();
  if (trimmed.startsWith('/api/')) {
    return `${API_ORIGIN}${trimmed}`;
  }
  return trimmed;
}

/**
 * Centraliza la construcción de URLs de entrega de imágenes.
 * - Una variante desconocida o ausente cae en 'card'.
 * - Un identificador vacío, null o undefined retorna null (disparando el fallback visual correspondiente).
 * - Las variantes fuera de alcance (avatar, logo, banner y bottle en áreas protegidas de bodega)
 *   conservan su compatibilidad según la regla 12.7.
 */
export function imageUrl(
  imageId: string | null | undefined,
  variant?: ImageVariant,
): string | null {
  if (!imageId || imageId.trim() === '') return null;
  const cleanId = encodeURIComponent(imageId.trim());
  const base = `${IMAGES_API_BASE}/images/${cleanId}`;

  // Si no se especifica variante, cae en 'card'
  if (!variant) {
    return `${base}?variant=card&v=${WINE_IMAGE_VERSION}`;
  }

  const normalized = variant.toLowerCase() as ImageVariant;
  if (normalized === 'avatar' || normalized === 'logo' || normalized === 'banner') {
    return `${base}?variant=${normalized}`;
  }

  if (normalized === 'bottle') {
    return `${base}?variant=bottle&v=${WINE_IMAGE_VERSION}`;
  }

  if (normalized === 'detail' || normalized === 'thumb' || normalized === 'card') {
    return `${base}?variant=${normalized}&v=${WINE_IMAGE_VERSION}`;
  }

  // Cualquier otra variante desconocida cae en 'card'
  return `${base}?variant=card&v=${WINE_IMAGE_VERSION}`;
}
