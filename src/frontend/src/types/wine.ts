export type BottleKind =
  | 'red-cream'
  | 'red-black'
  | 'red-burgundy'
  | 'white'
  | 'white-flute'
  | 'sparkling';

export type WineTypeEnum =
  | 'Red'
  | 'White'
  | 'Rose'
  | 'Sparkling'
  | 'Fortified'
  | 'Dessert';

export type SourceTypeEnum = 'Official' | 'Community';

export type ApprovalStatusEnum = 'Pending' | 'Approved' | 'Rejected';

/**
 * DTOs exactos que expone la API REST de .NET en camelCase.
 * Todos con identificador entero estricto (id: number).
 */
export interface WineGrapeApiDto {
  grapeId: number;
  percentage: number | null;
}

export interface WineApiDto {
  id: number;
  wineryId: number | null;
  wineryNameText: string | null;
  name: string;
  description: string | null;
  wineType: WineTypeEnum | string;
  locationId: number | null;
  sourceType: SourceTypeEnum | string;
  duplicateOfWineId: number | null;
  averageRating: number | null;
  reviewCount: number;
}

export interface CatalogWineItemDto {
  id: number;
  wineryId: number | null;
  wineryNameText: string | null;
  wineryName: string | null;
  wineryLogoImageId?: string | null;
  name: string;
  description: string | null;
  wineType: WineTypeEnum | string;
  locationId: number | null;
  regionName: string | null;
  varietal: string | null;
  vintage: number | null;
  imageId: string | null;
  imageUrl: string | null;
  sourceType: SourceTypeEnum | string;
  duplicateOfWineId: number | null;
  averageRating: number | null;
  reviewCount: number;
}

/**
 * Resuelve de forma determinista el tipo de vector de botella para el frontend,
 * garantizando fallback robusto a 'red-cream' para cualquier valor nulo o no reconocido.
 */
export function resolveBottleKind(
  wineType?: string | null,
  varietal?: string | null,
): BottleKind {
  const t = (wineType || '').toLowerCase();
  const v = (varietal || '').toLowerCase();

  if (t === 'sparkling' || v.includes('espumante') || v.includes('champagne') || v.includes('brut')) {
    return 'sparkling';
  }

  if (v.includes('torrontés') || v.includes('torrontes')) {
    return 'white-flute';
  }

  if (t === 'white' || v.includes('blanco') || v.includes('chardonnay') || v.includes('sauvignon blanc')) {
    return 'white';
  }

  if (t === 'rose' || v.includes('rosado') || v.includes('rose') || v.includes('rosé')) {
    return 'red-burgundy';
  }

  if (v.includes('cabernet franc') || v.includes('pinot noir') || v.includes('gran reserva')) {
    return 'red-burgundy';
  }

  if (v.includes('cabernet sauvignon') || v.includes('blend')) {
    return 'red-black';
  }

  // Fallback determinista estándar tinto
  return 'red-cream';
}

export function catalogWineToDashboardWine(item: CatalogWineItemDto): DashboardWine {
  return {
    id: String(item.id),
    wineryId: item.wineryId ?? undefined,
    wineryLogoImageId: item.wineryLogoImageId ?? undefined,
    name: item.name,
    winery: item.wineryName || item.wineryNameText || 'Bodega',
    region: item.regionName || 'Mendoza, Argentina',
    varietal: item.varietal || (item.wineType === 'White' ? 'Blancos' : 'Malbec'),
    vintage: item.vintage || new Date().getFullYear(),
    rating: item.averageRating != null ? Number(item.averageRating) : 0,
    bottle: resolveBottleKind(item.wineType, item.varietal),
    imageUrl: item.imageUrl || undefined,
  };
}

export interface WineVintageApiDto {
  id: number;
  wineId: number;
  year: number | null;
  alcoholContent: number | null;
  servingTemperature: number | null;
  servingTemperatureMax?: number | null;
  agingAdvice: string | null;
  imageId?: string | null;
  imageUrl: string | null;
  approvalStatus: ApprovalStatusEnum | string;
  uploadedByUserId: number;
  registerDate: string;
  averageRating: number | null;
  reviewCount: number;
  grapes: WineGrapeApiDto[];
}

/** @deprecated Reservado para integración futura con endpoint de maridajes. */
export interface WinePairingApiDto {
  id: number;
  name: string;
  category: string;
}

/**
 * Modelo de vino curado (ViewModel) para la Landing, catálogo público y modales de cata.
 * Alineado estrictamente con el contrato de la API:
 * - id: number estricto (entero de backend).
 * - rating: number | null (null cuando reviewCount == 0).
 * - alcoholContent y servingTemperature provistos por la cosecha.
 */
export interface CuratedWine {
  id: number;
  name: string;
  winery: string;
  grape: string;
  vintage: string;
  region: string;
  rating: number | null;
  reviewCount: number;
  imageUrl?: string;
  sourceType?: 'Official' | 'Community' | 'winery' | 'community';
  isOfficial?: boolean;

  // Datos de cosecha provistos por el backend
  aging?: string;
  alcoholContent?: number | null;
  servingTemperature?: number | null;

  // Datos extendidos opcionales (mock de muestra / notas de cata / maridaje)
  tastingNotes?: string;
  longDescription?: string;
  descriptors?: string[];
  pairing?: string;
  altitude?: string;
  colorAccent?: string;
}

/**
 * Modelo de vino para el inventario de la cava y catálogo del dashboard autenticado.
 */
export interface DashboardWine {
  id?: string;
  wineryId?: number;
  wineryLogoImageId?: string;
  name: string;
  winery: string;
  region: string;
  varietal: string;
  vintage: number;
  rating: number;
  bottle: BottleKind;
  units?: number;
  location?: string;
  isFavorite?: boolean;
  imageUrl?: string;
  imageId?: string | null;
  wineId?: number;
  wineVintageId?: number;
}

/**
 * Agrupación de vinos por bodega para la vista de catálogo en el dashboard.
 * @deprecated Reservado para integración futura con vista de catálogo dinámico.
 */
export interface WineryGroup {
  name: string;
  region: string;
  initials: string;
  total: number;
  wines: DashboardWine[];
}

/**
 * Métricas consolidadas de la cava personal.
 * @deprecated Reservado para integración futura con endpoint de métricas.
 */
export interface CellarMetrics {
  bottlesInCellar: number;
  tastedInHistory: number;
  wishlistCount: number;
  locationsCount: number;
}

/**
 * Registro de cata / descorche de una botella.
 */
export interface UncorkSubmission {
  wine: DashboardWine;
  rating: number | null;
  date: string;
  occasion: string;
  tastingNotes: string;
}
