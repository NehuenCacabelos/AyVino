import { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  BookmarkPlus,
  Share2,
  Edit3,
  CheckCircle2,
  Flame,
  Utensils,
  Sparkles,
  Soup,
  Send,
  X,
  ArrowUpRight,
  Activity,
  Plus,
  Trash2,
  Camera,
  Search,
  AlertCircle,
  Loader2,
  Info,
} from 'lucide-react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormHelperText,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Rating,
  Select,
  Slider,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import type { EditorialWine, WineReviewItem, WineVintageDetail } from '../data/editorialWines';
import { useAuth } from '../../auth';
import { useOptionalWinery } from '../../winery/context/WineryContext';
import { useWineryCatalog } from '../../winery/context/WineryCatalogContext';
import type { AppOutletContext } from '../../../components/layout/AppLayout';
import type { CellarWine } from '../../cava';
import QuickAddBottleModal from '../../cava/components/QuickAddBottleModal';
import { useQuickAddToCellar } from '../../dashboard/hooks/useQuickAddToCellar';
import { useVintageSensory } from '../hooks/useVintageSensory';
import {
  buildSensoryAttributes,
  getPendingSensoryAxes,
  getTypeSensoryFallback,
  type SensoryAttribute,
} from '../utils/sensoryUtils';
import { getMissingWineData } from '../utils/wineCompletenessUtils';
import {
  previewSensory,
  updateVintageSensory,
  type SensoryAxisKey,
  type VintageSensoryDto,
} from '../api/sensoryApi';
import { resolveBottleKind, type DashboardWine } from '../../../types/wine';
import { imageUrl } from '../../../lib/image';
import WineBottleSilhouette from './WineBottleSilhouette';
import { createReview, updateReview, deleteReview, getMyVintageReview } from '../api/reviewsApi';
import type { ReviewResponseDto } from '../types/review';
import { formatRating, normalizeRating } from '../../../lib/formatRating';
import WineEditBar from './WineEditBar';
import {
  createWine,
  updateWine,
  deleteWine,
  updateWineVintage,
  createWineVintage,
  deleteWineVintage,
  detachWineVintage,
  getWineVintages,
  changeWineVintageStatus,
} from '../../winery/api/wineApi';
import { getWineries } from '../../winery/api/wineryApi';
import { ConfirmDialog, getApiErrorMessage } from '../../admin';
import { uploadVintageImage, deleteVintageImage } from '../../winery/api/imageApi';
import {
  addWinePairing,
  removeWinePairing,
} from '../../winery/api/wineryWinePairingsApi';
import { useWineCatalogs } from '../hooks/useWineCatalogs';
import { getWineTypeLabel, REAL_WINE_TYPES } from '../utils/wineTypeUtils';
import {
  createNewBlendRow,
  calculateTotalPercentage,
  validateGrapeBlend,
  type BlendRow,
} from '../../winery/utils/grapeBlendUtils';
import {
  formatCanonicalAging,
  parseAlcohol,
  parseCanonicalAging,
  parseServingTemperature,
  parseYear,
  validateAgingAmountInput,
  validateAlcoholInput,
  type AgingUnit,
} from '../utils/vintageFormatUtils';
import {
  resolveServingTemperatureDraft,
  validateServingTemperature,
  type ServingTemperatureOverride,
} from '../utils/servingTemperatureUtils';
import type {
  WineResponseDto,
  WineVintageResponseDto,
  WineryResponseDto,
  WineryWinePairingDto,
  CreateWineRequestDto,
  CreateWineVintageRequestDto,
  GrapeResponseDto,
  ExistingVintageSummaryDto,
  WineDuplicateErrorData,
} from '../../winery/types';
import VarietalGrapeCombobox from './VarietalGrapeCombobox';

interface ToastState {
  message: string;
  actionLabel?: string;
  actionTo?: string;
}

function calculateRating(reviews: WineReviewItem[]): string | null {
  if (!reviews || reviews.length === 0) return null;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return (sum / reviews.length).toFixed(1);
}

function getPairingIcon(iconName?: string) {
  switch (iconName) {
    case 'flame':
      return <Flame className="w-4 h-4 text-[#ffb2b8]" />;
    case 'utensils':
      return <Utensils className="w-4 h-4 text-[#ffb2b8]" />;
    case 'sparkles':
      return <Sparkles className="w-4 h-4 text-[#ffb2b8]" />;
    case 'soup':
      return <Soup className="w-4 h-4 text-[#ffb2b8]" />;
    default:
      return <Utensils className="w-4 h-4 text-[#ffb2b8]" />;
  }
}

function WineSensoryRadarChart({ attributes }: { attributes: SensoryAttribute[] }) {
  const width = 290;
  const height = 175;
  const centerX = width / 2;
  const centerY = height / 2;
  const maxRadius = 56;
  const count = attributes.length;

  const rings = [0.2, 0.4, 0.6, 0.8, 1.0];

  const getCoordinates = (index: number, ratio: number) => {
    const angle = index * ((2 * Math.PI) / count) - Math.PI / 2;
    const r = maxRadius * ratio;
    return {
      x: centerX + r * Math.cos(angle),
      y: centerY + r * Math.sin(angle),
    };
  };

  const dataPolygonPoints = attributes
    .map((attr, i) => {
      const hasData = attr.source !== 'None' && attr.value != null && attr.value > 0;
      const ratio = hasData ? Math.max(0.1, Math.min(1.0, attr.value! / 5.0)) : 0;
      const { x, y } = getCoordinates(i, ratio);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="relative flex flex-col items-center justify-center w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full max-w-[270px] h-[160px] drop-shadow-lg overflow-visible"
        aria-label="Gráfico de telaraña del perfil sensorial del vino"
      >
        {rings.map((ringRatio, rIdx) => {
          const ringPoints = attributes
            .map((_, i) => {
              const { x, y } = getCoordinates(i, ringRatio);
              return `${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={rIdx}
              points={ringPoints}
              fill="none"
              stroke="#26262b"
              strokeWidth={rIdx === rings.length - 1 ? '1.25' : '0.75'}
              strokeDasharray={rIdx === rings.length - 1 ? 'none' : '2,2'}
            />
          );
        })}

        {attributes.map((_, i) => {
          const { x, y } = getCoordinates(i, 1.0);
          return (
            <line
              key={i}
              x1={centerX}
              y1={centerY}
              x2={x}
              y2={y}
              stroke="#2c2c34"
              strokeWidth="0.75"
            />
          );
        })}

        <polygon
          points={dataPolygonPoints}
          fill="rgba(114, 47, 55, 0.45)"
          stroke="#ffb2b8"
          strokeWidth="2"
          className="transition-all duration-700"
        />

        {attributes.map((attr, i) => {
          if (attr.source === 'None' || attr.value == null || attr.value <= 0) return null;
          const ratio = Math.max(0.1, Math.min(1.0, attr.value / 5.0));
          const { x, y } = getCoordinates(i, ratio);
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="3.5"
              fill="#fbbf24"
              stroke="#0a0a0c"
              strokeWidth="1.5"
            />
          );
        })}

        {attributes.map((attr, i) => {
          const { x, y } = getCoordinates(i, 1.24);
          const isTop = y < centerY - 10;
          const isBottom = y > centerY + 10;
          const isRight = x > centerX + 10;
          const isLeft = x < centerX - 10;

          let textAnchor: 'middle' | 'start' | 'end' = 'middle';
          if (isRight) textAnchor = 'start';
          if (isLeft) textAnchor = 'end';

          return (
            <text
              key={i}
              x={x}
              y={y + (isTop ? -3 : isBottom ? 9 : 4)}
              textAnchor={textAnchor}
              className="fill-neutral-400 font-mono text-[10px] uppercase tracking-wider select-none font-medium"
            >
              {attr.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

function getConciseAging(advice: string | null | undefined): string {
  if (!advice || !advice.trim() || advice.trim() === '—') {
    return '—';
  }
  const match = advice.match(/^(\d+(?:\s*(?:a|-)\s*\d+)?\+?\s*años?)/i);
  if (match) {
    return match[1];
  }
  return advice.split('.')[0]?.split(' en ')[0]?.trim() || advice;
}

const TECHNICAL_FIELD_SX = {
  '& .MuiOutlinedInput-root': {
    fontFamily: 'monospace',
    fontSize: '0.875rem',
    fontWeight: 600,
    color: '#f5f5f5',
    bgcolor: 'rgba(23, 23, 23, 0.6)',
    '& fieldset': { borderColor: '#404040' },
    '&:hover fieldset': { borderColor: '#737373' },
    '&.Mui-focused fieldset': { borderColor: '#f43f5e' },
    '&.Mui-error fieldset': { borderColor: '#fb7185' },
  },
  '& .MuiInputAdornment-root, & .MuiInputAdornment-root .MuiTypography-root': {
    color: '#a3a3a3',
    fontFamily: 'monospace',
    fontSize: '0.75rem',
  },
  '& .MuiFormHelperText-root': {
    mx: 0,
    fontSize: '0.7rem',
    fontFamily: 'monospace',
  },
} as const;

export interface EditableVintageDraft {
  id: string; // id o draft-xxx
  isNew?: boolean;
  year: number;
  alcoholInput: string;
  servingOverride: ServingTemperatureOverride | null;
  agingAmount: string;
  agingUnit: AgingUnit;
  legacyAgingAdvice: string | null;
  blend: BlendRow[];
  imageFile?: File | null;
  imageRemoved?: boolean;
  previewUrl?: string | null;
  sensory?: Partial<Record<SensoryAxisKey, number | null>>;
  sensoryModified?: boolean;
}

function createEmptyVintageDraft(id: string, year: number, isNew = true): EditableVintageDraft {
  return {
    id,
    isNew,
    year,
    alcoholInput: '',
    servingOverride: null,
    agingAmount: '',
    agingUnit: 'years',
    legacyAgingAdvice: null,
    blend: [],
  };
}

function resolveVintageTechnicalPayload(draft: EditableVintageDraft, wineType: string) {
  const alcoholValidation = validateAlcoholInput(draft.alcoholInput);
  const effectiveServing = resolveServingTemperatureDraft(draft.servingOverride, wineType);
  const servingValidation = validateServingTemperature(effectiveServing.min, effectiveServing.max);
  const agingValidation = validateAgingAmountInput(draft.agingAmount);
  const resolvedAgingAdvice =
    agingValidation.value != null
      ? formatCanonicalAging(agingValidation.value, draft.agingUnit)
      : draft.legacyAgingAdvice;

  return {
    alcoholValidation,
    effectiveServing,
    servingValidation,
    agingValidation,
    resolvedAgingAdvice,
    isValid: alcoholValidation.isValid && servingValidation.isValid && agingValidation.isValid,
  };
}

export interface WineDetailViewProps {
  wine: EditorialWine;
  reviews?: WineReviewItem[];
  ownerMode?: boolean;
  ownerBackTo?: string;
  embedded?: boolean;
  isRealWine?: boolean;
  isNewMode?: boolean;
  rawWine?: WineResponseDto | null;
  rawVintages?: WineVintageResponseDto[];
  onReload?: () => Promise<void>;
  onReviewPublished?: () => void | Promise<void>;
  onPublishNewWine?: (data: {
    wine: EditorialWine;
    firstVintage: EditableVintageDraft;
    pairings: WineryWinePairingDto[];
  }) => Promise<void>;
}

export default function WineDetailView({
  wine,
  reviews: propReviews,
  ownerMode = false,
  ownerBackTo = '/bodega/vinos',
  embedded = false,
  isRealWine = false,
  isNewMode = false,
  rawWine,
  rawVintages,
  onReload,
  onReviewPublished,
  onPublishNewWine,
}: WineDetailViewProps) {
  const { user } = useAuth();
  const { reload: reloadWineryCatalog } = useWineryCatalog();
  const navigate = useNavigate();
  const routeLocation = useLocation();
  const [searchParams] = useSearchParams();
  const outletCtx = useOutletContext<AppOutletContext | null>();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sensorySectionRef = useRef<HTMLDivElement>(null);
  const typeSelectRef = useRef<HTMLSelectElement>(null);
  const yearInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const grapesSectionRef = useRef<HTMLDivElement>(null);
  const isSubmittingRef = useRef<boolean>(false);
  const [isPublished, setIsPublished] = useState<boolean>(false);
  const [isIncompleteDataDialogOpen, setIsIncompleteDataDialogOpen] = useState<boolean>(false);
  const [showSensoryPendingAlert, setShowSensoryPendingAlert] = useState<boolean>(false);

  // Estados de vista
  const [selectedVintageYear, setSelectedVintageYear] = useState<number>(() => {
    const cosechaParam = searchParams.get('cosecha');
    if (cosechaParam) {
      const parsedYear = Number(cosechaParam);
      if (Number.isInteger(parsedYear) && wine.vintages.some((v) => v.year === parsedYear)) {
        return parsedYear;
      }
    }
    return wine.vintages[0]?.year ?? (isNewMode ? ('' as unknown as number) : 2020);
  });
  const [toast, setToast] = useState<ToastState | null>(null);
  const [starFilter, setStarFilter] = useState<'all' | '5' | '4' | '3' | '2' | '1'>('all');
  const [reviewSort, setReviewSort] = useState<'newest' | 'highest' | 'lowest'>('newest');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isReviewFormOpen, setIsReviewFormOpen] = useState<boolean>(false);
  const [isDeletingReview, setIsDeletingReview] = useState<boolean>(false);

  // Hook para alta rápida en cava (vino real)
  const {
    isModalOpen: isCellarModalOpen,
    activeWine: cellarActiveWine,
    initialName: cellarInitialName,
    openQuickAdd,
    closeQuickAdd,
  } = useQuickAddToCellar();

  const wineryId = wine.winery?.wineryId ?? wine.wineryId;
  const isWineryViewer = user?.role === 'Winery';
  const myWinery = useOptionalWinery()?.winery;
  const myWineryId = myWinery?.id;
  const wineryOwnerUserId = myWinery?.userId ?? user?.id;
  const isOwnWine = wineryId != null && myWineryId != null && Number(wineryId) === Number(myWineryId);
  const canReview = !isWineryViewer || isOwnWine || ownerMode;

  // Formulario de reseña única por cosecha
  const [existingReview, setExistingReview] = useState<ReviewResponseDto | null>(null);
  const [newReviewRating, setNewReviewRating] = useState<number>(0);
  const [newReviewComment, setNewReviewComment] = useState<string>('');

  // Reseñas añadidas localmente en modo editorial
  const [submittedReviews, setSubmittedReviews] = useState<WineReviewItem[]>([]);

  // ==========================================
  // ESTADOS DEL MODO EDICIÓN (Paso 2 y Paso 3)
  // ==========================================
  const [isEditing, setIsEditing] = useState<boolean>(isNewMode);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [validationErrors, setValidationErrors] = useState<{
    name?: boolean;
    type?: boolean;
    year?: boolean;
    grapes?: boolean;
  }>({});
  const [confirmAddVintage, setConfirmAddVintage] = useState<{
    existingWineId: number;
    name: string;
    year: number;
    existingVintages?: ExistingVintageSummaryDto[];
  } | null>(null);
  const [isAddingVintage, setIsAddingVintage] = useState<boolean>(false);

  // Campos del vino
  const [draftName, setDraftName] = useState<string>(wine.name);
  const [draftType, setDraftType] = useState<EditorialWine['type']>(wine.type);
  const [draftDescription, setDraftDescription] = useState<string>(wine.description);
  const [draftWineryId, setDraftWineryId] = useState<number | null>(rawWine?.wineryId ?? null);
  const [draftWineryNameText, setDraftWineryNameText] = useState<string>(rawWine?.wineryNameText ?? '');
  const [adminWineries, setAdminWineries] = useState<WineryResponseDto[]>([]);
  const [isLoadingAdminWineries, setIsLoadingAdminWineries] = useState<boolean>(false);

  const canEditWinery = Boolean(isEditing && !isNewMode && isRealWine && user?.role === 'Admin');

  useEffect(() => {
    if (!canEditWinery || adminWineries.length > 0 || typeof getWineries !== 'function') {
      return;
    }

    let isMounted = true;
    Promise.resolve().then(async () => {
      if (!isMounted) return;
      setIsLoadingAdminWineries(true);
      try {
        const collected: WineryResponseDto[] = [];
        for (let page = 1; page <= 5; page += 1) {
          const batch = await getWineries({ pageNumber: page, pageSize: 100 });
          if (!Array.isArray(batch) || batch.length === 0) break;
          collected.push(...batch);
          if (batch.length < 100) break;
        }
        if (isMounted && collected.length > 0) {
          const sorted = [...collected].sort((a, b) => a.name.localeCompare(b.name, 'es'));
          setAdminWineries(sorted);
        }
      } catch {
        // Silencioso: el admin igualmente puede editar el nombre de bodega comunitaria o mantener la actual
      } finally {
        if (isMounted) setIsLoadingAdminWineries(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [canEditWinery, adminWineries.length]);

  // Maridajes
  const [draftPairings, setDraftPairings] = useState<WineryWinePairingDto[]>(() =>
    wine.pairings.map((p) => ({ id: Number(p.id), name: p.name, category: 'Other' }))
  );
  const [isPairingPanelOpen, setIsPairingPanelOpen] = useState(false);
  const [pairingSearch, setPairingSearch] = useState('');
  const [pairingCategoryFilter, setPairingCategoryFilter] = useState<string>('all');

  // Catálogos maestros (uvas y maridajes) con paginación y reintento
  const isCatalogsEnabled = isEditing || isNewMode || Boolean(rawWine);
  const {
    grapesCatalog,
    pairingsCatalog,
    error: catalogsError,
    retry: retryCatalogs,
  } = useWineCatalogs({ enabled: isCatalogsEnabled });

  // Buscador de uvas en selector
  const [grapeSearch, setGrapeSearch] = useState('');
  const filteredGrapesCatalog = useMemo(() => {
    if (!grapeSearch.trim()) return grapesCatalog;
    const query = grapeSearch.toLowerCase().trim();
    return grapesCatalog.filter((g) => g.name.toLowerCase().includes(query));
  }, [grapesCatalog, grapeSearch]);

  // Cosechas en borrador (indexadas por id o año)
  const [vintageDrafts, setVintageDrafts] = useState<Record<string, EditableVintageDraft>>(() => {
    const initial: Record<string, EditableVintageDraft> = {};
    if (isNewMode) {
      initial.new = createEmptyVintageDraft('draft-new', '' as unknown as number, true);
    }
    return initial;
  });

  const handleCancelEdit = () => {
    setIsEditing(false);
    setIsPairingPanelOpen(false);
  };

  // Año de cosecha efectivo: si el seleccionado existe en wine.vintages o en vintageDrafts, usarlo; sino el primero
  const effectiveSelectedYear = useMemo(() => {
    if (wine.vintages.some((v) => v.year === selectedVintageYear) || vintageDrafts[String(selectedVintageYear)]) {
      return selectedVintageYear;
    }
    return wine.vintages[0]?.year ?? selectedVintageYear;
  }, [wine.vintages, selectedVintageYear, vintageDrafts]);

  // Clave del borrador activo
  const activeVintageDraftKey = useMemo(() => {
    if (vintageDrafts[String(effectiveSelectedYear)]) {
      return String(effectiveSelectedYear);
    }
    const keys = Object.keys(vintageDrafts);
    return keys.length > 0 ? keys[0] : 'new';
  }, [vintageDrafts, effectiveSelectedYear]);

  const activeVintageDraft = useMemo(
    () =>
      vintageDrafts[activeVintageDraftKey] ||
      createEmptyVintageDraft('draft-new', effectiveSelectedYear, true),
    [vintageDrafts, activeVintageDraftKey, effectiveSelectedYear]
  );

  // Estado técnico derivado en el render (sin useState ni useEffect)
  const activeTechnicalState = useMemo(
    () => resolveVintageTechnicalPayload(activeVintageDraft, draftType),
    [activeVintageDraft, draftType]
  );

  // Actualizar un campo de la cosecha activa en edición
  const updateActiveVintageDraft = (patch: Partial<EditableVintageDraft>) => {
    setVintageDrafts((prev) => {
      const current =
        prev[activeVintageDraftKey] ||
        createEmptyVintageDraft('draft-new', effectiveSelectedYear, true);
      const updated = { ...current, ...patch };
      // Si cambia el año, reindexar la clave
      if (patch.year !== undefined && patch.year !== current.year) {
        const newDrafts = { ...prev };
        delete newDrafts[activeVintageDraftKey];
        newDrafts[String(patch.year || 'new')] = updated;
        setSelectedVintageYear(patch.year);
        return newDrafts;
      }
      return {
        ...prev,
        [activeVintageDraftKey]: updated,
      };
    });
  };

  // Cosecha activa seleccionada en modo lectura
  const activeVintage: WineVintageDetail = useMemo(() => {
    return wine.vintages.find((v) => v.year === effectiveSelectedYear) || wine.vintages[0] || {
      id: '0',
      wineId: wine.id,
      year: effectiveSelectedYear,
      alcoholContent: '—',
      servingTemperature: '—',
      agingAdvice: '—',
      grapes: [],
    };
  }, [wine, effectiveSelectedYear]);

  const [vintageStatusOverrides, setVintageStatusOverrides] = useState<
    Record<string, 'Pending' | 'Approved' | 'Rejected'>
  >({});
  const [isModeratingVintage, setIsModeratingVintage] = useState(false);

  const getEffectiveApprovalStatus = (v: Pick<WineVintageDetail, 'id' | 'approvalStatus'>) =>
    vintageStatusOverrides[String(v.id)] ?? v.approvalStatus ?? 'Approved';

  const activeApprovalStatus = getEffectiveApprovalStatus(activeVintage);

  // Detección de cambios sin guardar
  const hasChanges = useMemo(() => {
    if (isPublished) return false;
    if (!isEditing && !isNewMode) return false;
    if (isNewMode) {
      return Boolean(
        draftName.trim() ||
        draftType ||
        draftDescription.trim() ||
        activeVintageDraft.year ||
        activeVintageDraft.alcoholInput.trim() ||
        activeVintageDraft.servingOverride !== null ||
        activeVintageDraft.agingAmount.trim() ||
        activeVintageDraft.legacyAgingAdvice ||
        activeVintageDraft.blend.length > 0 ||
        activeVintageDraft.imageFile ||
        draftPairings.length > 0
      );
    }
    if (draftName !== wine.name) return true;
    if (draftType !== wine.type) return true;
    if (draftDescription !== wine.description) return true;
    if (draftPairings.length !== wine.pairings.length) return true;
    if (
      activeVintageDraft.alcoholInput.trim() ||
      activeVintageDraft.servingOverride !== null ||
      activeVintageDraft.agingAmount.trim()
    ) {
      return true;
    }
    return true;
  }, [isEditing, isNewMode, isPublished, draftName, draftType, draftDescription, activeVintageDraft, draftPairings, wine]);

  // Manejo de Uvas en el Blend
  const handleAddGrape = () => {
    const currentBlend = activeVintageDraft.blend;
    const newRow = createNewBlendRow('', currentBlend.length, `blend-${selectedVintageYear}`);
    updateActiveVintageDraft({ blend: [...currentBlend, newRow] });
    if (validationErrors.grapes) {
      setValidationErrors((prev) => ({ ...prev, grapes: false }));
    }
  };

  const handleUpdateGrape = (rowId: string, patch: Partial<BlendRow>) => {
    const currentBlend = activeVintageDraft.blend;
    const updated = currentBlend.map((row) => (row.id === rowId ? { ...row, ...patch } : row));
    updateActiveVintageDraft({ blend: updated });
    if (validationErrors.grapes) {
      setValidationErrors((prev) => ({ ...prev, grapes: false }));
    }
  };

  const handleRemoveGrape = (rowId: string) => {
    const currentBlend = activeVintageDraft.blend;
    const updated = currentBlend.filter((row) => row.id !== rowId);
    updateActiveVintageDraft({ blend: updated });
  };

  // Seleccionar uva directamente desde el combobox / buscador
  const handleSelectGrapeFromSearch = (grape: GrapeResponseDto) => {
    const currentBlend = activeVintageDraft.blend;
    const alreadyExists = currentBlend.some((row) => row.grapeId === grape.id);
    if (alreadyExists) {
      showToast(`La uva "${grape.name}" ya está en la composición varietal.`);
      setGrapeSearch('');
      return;
    }

    const newRow = createNewBlendRow(grape.id, currentBlend.length, `blend-${selectedVintageYear}`);
    updateActiveVintageDraft({ blend: [...currentBlend, newRow] });
    setGrapeSearch('');
    if (validationErrors.grapes) {
      setValidationErrors((prev) => ({ ...prev, grapes: false }));
    }
  };

  const blendTotal = calculateTotalPercentage(activeVintageDraft.blend);
  const blendValidation = validateGrapeBlend(activeVintageDraft.blend);

  // Uva principal de la añada en borrador (mayor porcentaje del blend; desempate por menor id)
  const draftMainGrape = useMemo(() => {
    const valid = activeVintageDraft.blend.filter(
      (b): b is { id: string; grapeId: number; percentage: number | '' } =>
        typeof b.grapeId === 'number'
    );
    if (valid.length === 0) return null;
    const sorted = [...valid].sort((a, b) => {
      const percA = typeof a.percentage === 'number' ? a.percentage : 0;
      const percB = typeof b.percentage === 'number' ? b.percentage : 0;
      if (percB !== percA) {
        return percB - percA;
      }
      return a.grapeId - b.grapeId;
    });
    const main = sorted[0];
    const grapeInfo = grapesCatalog.find((g) => g.id === main.grapeId);
    return {
      grapeId: main.grapeId,
      percentage: typeof main.percentage === 'number' ? main.percentage : null,
      name: grapeInfo?.name || '',
    };
  }, [activeVintageDraft.blend, grapesCatalog]);

  // Si la uva principal del draft es distinta a todas las añadas listadas
  const isDifferentVariety = useMemo(() => {
    if (!draftMainGrape || !confirmAddVintage?.existingVintages || confirmAddVintage.existingVintages.length === 0) {
      return false;
    }
    const matchesAny = confirmAddVintage.existingVintages.some(
      (v) => v.mainGrapeId === draftMainGrape.grapeId
    );
    return !matchesAny;
  }, [draftMainGrape, confirmAddVintage]);

  // Cierre por tecla Escape en el modal de confirmación de cosecha/etiqueta
  useEffect(() => {
    if (!confirmAddVintage) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isAddingVintage && !isSaving) {
        setConfirmAddVintage(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmAddVintage, isAddingVintage, isSaving]);

  // Manejo de Imagen de Botella
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showToast('Formato inválido. Usá PNG, JPEG o WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('La imagen supera el límite máximo de 5 MB.');
      return;
    }

    const preview = URL.createObjectURL(file);
    updateActiveVintageDraft({
      imageFile: file,
      imageRemoved: false,
      previewUrl: preview,
    });
  };

  const handleRemoveImage = () => {
    updateActiveVintageDraft({
      imageFile: null,
      imageRemoved: true,
      previewUrl: null,
    });
  };

  // Manejo de Añadas en Edición (+ Añada)
  const handleAddVintageChip = () => {
    const existingYears = Object.values(vintageDrafts)
      .map((d) => Number(d.year))
      .filter((y) => Number.isFinite(y) && y > 0);
    const nextYear = existingYears.length > 0 ? Math.max(...existingYears) + 1 : 2024;
    const newKey = String(nextYear);

    const newDraft = createEmptyVintageDraft(`draft-new-${Date.now()}`, nextYear, true);

    setVintageDrafts((prev) => ({
      ...prev,
      [newKey]: newDraft,
    }));
    setSelectedVintageYear(nextYear);
  };

  // Manejo de Maridajes
  const handleRemovePairing = (pairingId: number) => {
    setDraftPairings((prev) => prev.filter((p) => p.id !== pairingId));
  };

  const handleAddPairing = (pairing: WineryWinePairingDto) => {
    if (draftPairings.some((p) => p.id === pairing.id)) return;
    setDraftPairings((prev) => [...prev, pairing]);
  };

  const filteredPairingsCatalog = useMemo(() => {
    return pairingsCatalog.filter((p) => {
      const matchesSearch = p.name.toLowerCase().includes(pairingSearch.toLowerCase());
      const matchesCategory =
        pairingCategoryFilter === 'all' ||
        p.category?.toLowerCase() === pairingCategoryFilter.toLowerCase();
      const notAlreadyAdded = !draftPairings.some((dp) => dp.id === p.id);
      return matchesSearch && matchesCategory && notAlreadyAdded;
    });
  }, [pairingsCatalog, pairingSearch, pairingCategoryFilter, draftPairings]);

  // ==========================================
  // GUARDAR EDICIÓN (Punto 2.3)
  // ==========================================
  const handleSaveEdit = async () => {
    if (!draftName.trim()) {
      showToast('El nombre del vino es obligatorio.');
      return;
    }

    // Validar blend de la cosecha activa
    if (activeVintageDraft.blend.length > 0) {
      if (!blendValidation.isValid) {
        showToast(blendValidation.errorMessage || 'Verificá el porcentaje de las uvas.');
        return;
      }
    }

    // Validar campos técnicos (graduación, servicio, guarda) en todas las cosechas del borrador
    for (const draft of Object.values(vintageDrafts)) {
      const resolved = resolveVintageTechnicalPayload(draft, draftType);
      if (!resolved.isValid) {
        const msg =
          resolved.alcoholValidation.error ||
          resolved.servingValidation.minError ||
          resolved.servingValidation.maxError ||
          resolved.agingValidation.error ||
          'Verificá los datos técnicos de la cosecha.';
        showToast(msg);
        return;
      }
    }

    setIsSaving(true);
    const numericWineId = Number(wine.id);
    const savedSteps: string[] = [];
    const failedSteps: string[] = [];

    try {
      // 1. PUT /api/wines/{id} si cambió algo del vino
      const initialWineryId = rawWine?.wineryId ?? null;
      const initialWineryNameText = (rawWine?.wineryNameText ?? '').trim();
      const trimmedDraftWineryNameText = draftWineryNameText.trim();
      const wineryChanged =
        canEditWinery &&
        (draftWineryId !== initialWineryId ||
          (draftWineryId == null && trimmedDraftWineryNameText !== initialWineryNameText));

      const wineChanged =
        draftName !== wine.name ||
        draftType !== wine.type ||
        draftDescription !== wine.description ||
        wineryChanged;

      if (wineChanged) {
        try {
          const effectiveWineryId = canEditWinery
            ? draftWineryId ?? (initialWineryId != null ? null : undefined)
            : (rawWine?.wineryId ?? undefined);

          const effectiveWineryNameText = canEditWinery
            ? draftWineryId != null
              ? (draftWineryId === initialWineryId && rawWine?.wineryNameText
                  ? rawWine.wineryNameText
                  : null)
              : trimmedDraftWineryNameText || null
            : rawWine?.wineryNameText;

          await updateWine(numericWineId, {
            name: draftName.trim(),
            wineType: draftType,
            description: draftDescription.trim(),
            locationId: rawWine?.locationId ?? undefined,
            wineryId: effectiveWineryId,
            ...(effectiveWineryNameText !== undefined ? { wineryNameText: effectiveWineryNameText } : {}),
          });
          savedSteps.push('vino');
        } catch (err: unknown) {
          failedSteps.push('vino');
          throw err;
        }
      }

      // 2. PUT /api/wines/{wineId}/vintages/{vintageId} o createWineVintage
      for (const draft of Object.values(vintageDrafts)) {
        const grapesPayload = draft.blend
          .filter((b) => typeof b.grapeId === 'number' && typeof b.percentage === 'number')
          .map((b) => ({
            grapeId: b.grapeId as number,
            percentage: b.percentage as number,
          }));

        const technical = resolveVintageTechnicalPayload(draft, draftType);
        const alcoholNum = technical.alcoholValidation.value;
        const tempMin = technical.servingValidation.minNum;
        const tempMax = technical.servingValidation.maxNum;
        const resolvedAging = technical.resolvedAgingAdvice;
        const yearNum = parseYear(draft.year) ?? draft.year;

        if (draft.isNew) {
          try {
            const createdV = await createWineVintage(numericWineId, {
              year: yearNum,
              ...(alcoholNum != null ? { alcoholContent: alcoholNum } : {}),
              ...(tempMin != null ? { servingTemperature: tempMin } : {}),
              ...(tempMax != null ? { servingTemperatureMax: tempMax } : {}),
              ...(resolvedAging ? { agingAdvice: resolvedAging } : {}),
              ...(grapesPayload.length > 0 ? { grapes: grapesPayload } : {}),
            });
            savedSteps.push(`cosecha ${yearNum}`);

            // Subir imagen si se seleccionó para la nueva añada
            if (draft.imageFile) {
              await uploadVintageImage(numericWineId, createdV.id, draft.imageFile);
            }

            // Perfil sensorial manual si hay valores
            if (draft.sensory && Object.values(draft.sensory).some((v) => v != null)) {
              try {
                await updateVintageSensory(numericWineId, createdV.id, {
                  body: draft.sensory.body ?? null,
                  tannins: draft.sensory.tannins ?? null,
                  acidity: draft.sensory.acidity ?? null,
                  fruit: draft.sensory.fruit ?? null,
                  oak: draft.sensory.oak ?? null,
                  persistence: draft.sensory.persistence ?? null,
                });
                savedSteps.push('perfil sensorial');
              } catch (err: unknown) {
                failedSteps.push('perfil sensorial');
                throw err;
              }
            }
          } catch (err: unknown) {
            failedSteps.push(`cosecha ${yearNum}`);
            const maybeAxios = err as {
              response?: { status?: number; data?: { code?: string; detail?: string } };
            };
            if (
              maybeAxios?.response?.status === 409 ||
              maybeAxios?.response?.data?.code === 'WINE_VINTAGE_DUPLICATE'
            ) {
              showToast(`Ya registraste la cosecha ${yearNum} para esta etiqueta.`);
              return;
            }
            throw err;
          }
        } else {
          // Actualizar cosecha existente
          const targetVintageId = Number(draft.id);
          if (targetVintageId > 0) {
            try {
              await updateWineVintage(numericWineId, targetVintageId, {
                year: yearNum,
                alcoholContent: alcoholNum,
                servingTemperature: tempMin,
                servingTemperatureMax: tempMax,
                agingAdvice: resolvedAging ?? null,
                grapes: grapesPayload.length > 0 ? grapesPayload : null,
              });
              savedSteps.push(`cosecha ${yearNum}`);

              // Imagen: subir, reemplazar o quitar
              if (draft.imageFile) {
                await uploadVintageImage(numericWineId, targetVintageId, draft.imageFile);
              } else if (draft.imageRemoved) {
                await deleteVintageImage(numericWineId, targetVintageId);
              }

              // Perfil sensorial si cambió
              if (draft.sensoryModified) {
                try {
                  await updateVintageSensory(numericWineId, targetVintageId, {
                    body: draft.sensory?.body ?? null,
                    tannins: draft.sensory?.tannins ?? null,
                    acidity: draft.sensory?.acidity ?? null,
                    fruit: draft.sensory?.fruit ?? null,
                    oak: draft.sensory?.oak ?? null,
                    persistence: draft.sensory?.persistence ?? null,
                  });
                  savedSteps.push('perfil sensorial');
                } catch (err: unknown) {
                  failedSteps.push('perfil sensorial');
                  throw err;
                }
              }
            } catch (err: unknown) {
              failedSteps.push(`cosecha ${yearNum}`);
              const maybeAxios = err as {
                response?: { status?: number; data?: { code?: string; detail?: string } };
              };
              if (
                maybeAxios?.response?.status === 409 ||
                maybeAxios?.response?.data?.code === 'WINE_VINTAGE_DUPLICATE'
              ) {
                showToast(`Ya registraste la cosecha ${yearNum} para esta etiqueta.`);
                return;
              }
              throw err;
            }
          }
        }
      }

      // 3. Maridajes: addWinePairing y removeWinePairing según diferencia
      const initialPairingIds = new Set(wine.pairings.map((p) => Number(p.id)));
      const currentPairingIds = new Set(draftPairings.map((p) => p.id));

      const toAdd = draftPairings.filter((p) => !initialPairingIds.has(p.id));
      const toRemove = wine.pairings.filter((p) => !currentPairingIds.has(Number(p.id)));

      for (const p of toAdd) {
        try {
          await addWinePairing(numericWineId, p.id);
        } catch {
          // Ignorar si ya estaba asociado
        }
      }

      for (const p of toRemove) {
        try {
          await removeWinePairing(numericWineId, Number(p.id));
        } catch {
          // Ignorar si ya fue removido
        }
      }

      showToast('¡Edición guardada exitosamente!');
      setIsEditing(false);
      await reloadWineryCatalog();
      if (onReload) {
        await onReload();
      }
    } catch (err: unknown) {
      const maybeAxios = err as {
        response?: { data?: { detail?: string; message?: string } };
      };
      const msg =
        maybeAxios?.response?.data?.detail ||
        maybeAxios?.response?.data?.message ||
        'Ocurrió un error al guardar la edición. Verificá los datos e intentá de nuevo.';
      showToast(msg);
    } finally {
      setIsSaving(false);
    }
  };

  // ==========================================
  // PUBLICAR ETIQUETA NUEVA (Paso 3)
  // ==========================================
  const handlePublish = async (options?: {
    confirmNewLabel?: boolean;
    skipIncompleteDataCheck?: boolean;
  }) => {
    if (isSubmittingRef.current || isSaving) return;
    const confirmNewLabel = options?.confirmNewLabel ?? false;

    // Validación de campos obligatorios en alta
    const missing: string[] = [];
    const missingName = !draftName.trim();
    const missingType = !draftType;
    const missingGrapes = activeVintageDraft.blend.length === 0;
    const yearNum = parseYear(activeVintageDraft.year) ?? Number(activeVintageDraft.year);
    const missingYear = !yearNum || isNaN(yearNum);

    if (missingName) missing.push('Nombre del vino');
    if (missingType) missing.push('Tipo de vino');
    if (missingGrapes) missing.push('Uva');
    if (missingYear) missing.push('Año de la primera cosecha');

    if (missing.length > 0) {
      setValidationErrors({
        name: missingName,
        type: missingType,
        year: missingYear,
        grapes: missingGrapes,
      });
      const firstErrorEl: HTMLElement | null = missingType
        ? typeSelectRef.current
        : missingYear
          ? yearInputRef.current
          : missingName
            ? nameInputRef.current
            : grapesSectionRef.current;
      firstErrorEl?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      showToast(`Completá los campos obligatorios: ${missing.join(', ')}.`);
      return;
    }

    if (yearNum < 1800 || yearNum > 2100) {
      setValidationErrors({ year: true });
      yearInputRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      showToast('El año debe estar entre 1800 y 2100.');
      return;
    }

    // Validar blend (en alta la suma exacta del 100% es obligatoria)
    if (!blendValidation.isValid) {
      setValidationErrors({ grapes: true });
      grapesSectionRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      showToast(blendValidation.errorMessage || 'Verificá el porcentaje de las uvas.');
      return;
    }

    setValidationErrors({});

    // Validar graduación, servicio y guarda antes de publicar
    const technical = resolveVintageTechnicalPayload(activeVintageDraft, draftType);
    if (!technical.isValid) {
      const msg =
        technical.alcoholValidation.error ||
        technical.servingValidation.minError ||
        technical.servingValidation.maxError ||
        technical.agingValidation.error ||
        'Verificá los datos técnicos de la cosecha.';
      showToast(msg);
      return;
    }

    // Aviso de confirmación solo en alta cuando faltan datos opcionales del vino/cosecha
    if (
      isNewMode &&
      !confirmNewLabel &&
      !options?.skipIncompleteDataCheck &&
      missingWineData.length > 0
    ) {
      setIsIncompleteDataDialogOpen(true);
      return;
    }

    isSubmittingRef.current = true;
    setIsSaving(true);

    try {
      const validGrapes = activeVintageDraft.blend
        .filter((b) => typeof b.grapeId === 'number' && typeof b.percentage === 'number' && b.percentage > 0)
        .map((b) => ({
          grapeId: b.grapeId as number,
          percentage: b.percentage as number,
        }));

      const alcoholNum = technical.alcoholValidation.value;
      const tempMin = technical.servingValidation.minNum;
      const tempMax = technical.servingValidation.maxNum;
      const resolvedAging = technical.resolvedAgingAdvice;
      const targetWineryId = rawWine?.wineryId ?? (wine.winery ? Number(wine.winery.id) : user?.id);

      const payload: CreateWineRequestDto = {
        name: draftName.trim(),
        wineType: draftType,
        wineryId: targetWineryId as number,
        locationId: rawWine?.locationId ?? null,
        description: draftDescription.trim() || null,
        confirmNewLabel,
        firstVintage: {
          year: yearNum,
          ...(alcoholNum != null ? { alcoholContent: alcoholNum } : {}),
          ...(tempMin != null ? { servingTemperature: tempMin } : {}),
          ...(tempMax != null ? { servingTemperatureMax: tempMax } : {}),
          ...(resolvedAging ? { agingAdvice: resolvedAging } : {}),
          ...(validGrapes.length > 0 ? { grapes: validGrapes } : {}),
        },
      };

      const created = await createWine(payload);
      setIsPublished(true);

      // 2. Si hay imagen seleccionada: uploadVintageImage
      let imageFailed = false;
      if (activeVintageDraft.imageFile) {
        try {
          const vintages = await getWineVintages(created.id);
          const firstV = vintages.find((v) => v.year === yearNum) ?? vintages[0];
          if (firstV) {
            await uploadVintageImage(created.id, firstV.id, activeVintageDraft.imageFile);
          }
        } catch {
          imageFailed = true;
        }
      }

      // 3. Si hay maridajes seleccionados: addWinePairing por cada uno
      let pairingFailed = false;
      for (const p of draftPairings) {
        try {
          await addWinePairing(created.id, p.id);
        } catch {
          pairingFailed = true;
        }
      }

      // 4. Perfil sensorial manual si hay algún valor
      let sensoryFailed = false;
      if (activeVintageDraft.sensory && Object.values(activeVintageDraft.sensory).some((v) => v != null)) {
        try {
          const vintages = await getWineVintages(created.id);
          const firstV = vintages.find((v) => v.year === yearNum) ?? vintages[0];
          if (firstV) {
            await updateVintageSensory(created.id, firstV.id, {
              body: activeVintageDraft.sensory.body ?? null,
              tannins: activeVintageDraft.sensory.tannins ?? null,
              acidity: activeVintageDraft.sensory.acidity ?? null,
              fruit: activeVintageDraft.sensory.fruit ?? null,
              oak: activeVintageDraft.sensory.oak ?? null,
              persistence: activeVintageDraft.sensory.persistence ?? null,
            });
          }
        } catch {
          sensoryFailed = true;
        }
      }

      // 5. Navegar a /bodega/vinos/{id}
      const failures: string[] = [];
      if (imageFailed) failures.push('subir la foto');
      if (pairingFailed) failures.push('asociar maridajes');
      if (sensoryFailed) failures.push('guardar el perfil sensorial');

      if (failures.length > 0) {
        if (failures.length === 1 && sensoryFailed) {
          showToast('Se creó el vino, pero no se pudo guardar el perfil sensorial.');
        } else if (failures.length === 1 && imageFailed) {
          showToast('Se creó el vino, pero no se pudo subir la foto.');
        } else if (failures.length === 1 && pairingFailed) {
          showToast('Se creó el vino, pero no se pudieron asociar algunos maridajes.');
        } else {
          showToast(`Se creó el vino, pero no se pudo ${failures.join(' ni ')}.`);
        }
      }

      await reloadWineryCatalog();
      navigate(`/bodega/vinos/${created.id}`, { replace: true });
    } catch (err: unknown) {
      const maybeAxios = err as {
        response?: {
          status?: number;
          data?: WineDuplicateErrorData;
        };
      };
      const status = maybeAxios?.response?.status;
      const data = maybeAxios?.response?.data;
      const code = data?.code;

      if (status === 409) {
        if (!confirmNewLabel && code === 'WINE_EXISTS_ADD_VINTAGE' && data?.existingWineId) {
          setConfirmAddVintage({
            existingWineId: data.existingWineId,
            name: draftName.trim(),
            year: yearNum,
            existingVintages: Array.isArray(data.existingVintages) ? data.existingVintages : [],
          });
          return;
        }

        if (code === 'WINE_VINTAGE_DUPLICATE') {
          const existingId = data?.existingWineId;
          showToast(
            data?.detail || `Ya registraste este vino con la cosecha ${yearNum}.`,
            existingId ? 'Ver etiqueta' : undefined,
            existingId ? `/bodega/vinos/${existingId}` : undefined
          );
          return;
        }
      }

      const msg = data?.detail || 'No se pudo crear la etiqueta de vino. Verificá los campos ingresados.';
      showToast(msg);
    } finally {
      isSubmittingRef.current = false;
      setIsSaving(false);
    }
  };

  const handleCreateNewLabel = async () => {
    setConfirmAddVintage(null);
    await handlePublish({ confirmNewLabel: true });
  };

  const handleConfirmAddVintage = async () => {
    if (!confirmAddVintage || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsAddingVintage(true);

    try {
      const validGrapes = activeVintageDraft.blend
        .filter((b) => typeof b.grapeId === 'number' && typeof b.percentage === 'number' && b.percentage > 0)
        .map((b) => ({
          grapeId: b.grapeId as number,
          percentage: b.percentage as number,
        }));

      const technical = resolveVintageTechnicalPayload(activeVintageDraft, draftType);
      if (!technical.isValid) {
        const msg =
          technical.alcoholValidation.error ||
          technical.servingValidation.minError ||
          technical.servingValidation.maxError ||
          technical.agingValidation.error ||
          'Verificá los datos técnicos de la cosecha.';
        showToast(msg);
        return;
      }

      const alcoholNum = technical.alcoholValidation.value;
      const tempMin = technical.servingValidation.minNum;
      const tempMax = technical.servingValidation.maxNum;
      const resolvedAging = technical.resolvedAgingAdvice;

      const vintagePayload: CreateWineVintageRequestDto = {
        year: confirmAddVintage.year,
        alcoholContent: alcoholNum,
        servingTemperature: tempMin,
        servingTemperatureMax: tempMax,
        agingAdvice: resolvedAging ?? null,
        grapes: validGrapes.length > 0 ? validGrapes : null,
      };

      const createdVintage = await createWineVintage(confirmAddVintage.existingWineId, vintagePayload);
      setIsPublished(true);

      // Subir imagen si hay
      if (activeVintageDraft.imageFile) {
        try {
          await uploadVintageImage(confirmAddVintage.existingWineId, createdVintage.id, activeVintageDraft.imageFile);
        } catch {
          // No crítico
        }
      }

      // Asociar maridajes si hay
      for (const p of draftPairings) {
        try {
          await addWinePairing(confirmAddVintage.existingWineId, p.id);
        } catch {
          // No crítico
        }
      }

      // Perfil sensorial manual si hay algún valor
      if (activeVintageDraft.sensory && Object.values(activeVintageDraft.sensory).some((v) => v != null)) {
        try {
          await updateVintageSensory(confirmAddVintage.existingWineId, createdVintage.id, {
            body: activeVintageDraft.sensory.body ?? null,
            tannins: activeVintageDraft.sensory.tannins ?? null,
            acidity: activeVintageDraft.sensory.acidity ?? null,
            fruit: activeVintageDraft.sensory.fruit ?? null,
            oak: activeVintageDraft.sensory.oak ?? null,
            persistence: activeVintageDraft.sensory.persistence ?? null,
          });
        } catch {
          showToast('Se agregó la cosecha, pero no se pudo guardar el perfil sensorial.');
        }
      }

      setConfirmAddVintage(null);
      await reloadWineryCatalog();
      navigate(`/bodega/vinos/${confirmAddVintage.existingWineId}`, { replace: true });
    } catch (err: unknown) {
      const maybeAxios = err as { response?: { data?: { detail?: string } } };
      showToast(maybeAxios?.response?.data?.detail || 'No se pudo agregar la cosecha a la etiqueta existente.');
    } finally {
      isSubmittingRef.current = false;
      setIsAddingVintage(false);
    }
  };

  const reviews = propReviews ?? (submittedReviews.length > 0 ? [...submittedReviews, ...wine.reviews] : wine.reviews);
  const REVIEWS_PER_PAGE = 3;

  const averageRating = useMemo(() => calculateRating(reviews), [reviews]);

  // Carga de perfil sensorial en vino real
  const numericWineId = isRealWine && !isNaN(Number(wine.id)) ? Number(wine.id) : undefined;
  const numericVintageId = isRealWine && !isNaN(Number(activeVintage.id)) ? Number(activeVintage.id) : undefined;
  const { sensory: serverSensory } = useVintageSensory(numericWineId, numericVintageId);

  // Previsualización de perfil sensorial en vivo calculada desde las uvas del borrador
  const [previewSensoryData, setPreviewSensoryData] = useState<VintageSensoryDto | null>(null);

  const activeBlendGrapes = useMemo(() => {
    if (!isEditing && !isNewMode) return [];
    return activeVintageDraft.blend
      .filter((b) => typeof b.grapeId === 'number' && b.grapeId > 0)
      .map((b) => ({
        grapeId: Number(b.grapeId),
        percentage: typeof b.percentage === 'number' ? b.percentage : null,
      }));
  }, [isEditing, isNewMode, activeVintageDraft.blend]);

  useEffect(() => {
    if (!isEditing && !isNewMode) return;
    if (activeBlendGrapes.length === 0) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      previewSensory(activeBlendGrapes, controller.signal)
        .then((data) => {
          setPreviewSensoryData(data);
        })
        .catch((err: unknown) => {
          if ((err as { name?: string })?.name === 'CanceledError' || (err as { name?: string })?.name === 'AbortError') {
            return;
          }
          setPreviewSensoryData(null);
        });
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isEditing, isNewMode, activeBlendGrapes]);

  const effectivePreviewSensory =
    (isEditing || isNewMode) && activeBlendGrapes.length > 0 ? previewSensoryData : null;

  const handleSensoryChange = (key: SensoryAxisKey, val: number) => {
    const currentSensory = activeVintageDraft.sensory || {};
    updateActiveVintageDraft({
      sensory: {
        ...currentSensory,
        [key]: val,
      },
      sensoryModified: true,
    });
  };

  const handleSensoryReset = (key: SensoryAxisKey) => {
    const currentSensory = activeVintageDraft.sensory || {};
    const nextSensory = { ...currentSensory };
    delete nextSensory[key];
    updateActiveVintageDraft({
      sensory: nextSensory,
      sensoryModified: true,
    });
  };

  // Perfil sensorial (en vivo con draftType en edición y con prioridad efectiva)
  const currentEffectiveType = isEditing ? draftType : wine.type;
  const sensoryAttributes: SensoryAttribute[] = useMemo(() => {
    if (isRealWine || isEditing || isNewMode) {
      return buildSensoryAttributes({
        type: currentEffectiveType,
        server: serverSensory,
        manual: activeVintageDraft.sensory,
        preview: effectivePreviewSensory,
        isEditingOrNew: isEditing || isNewMode,
      });
    }

    return getTypeSensoryFallback(wine.type);
  }, [
    isRealWine,
    isEditing,
    isNewMode,
    currentEffectiveType,
    serverSensory,
    activeVintageDraft.sensory,
    effectivePreviewSensory,
    wine.type,
  ]);

  const sensoryOriginLabel = useMemo(() => {
    if (sensoryAttributes.some((a) => a.source === 'Winery')) return 'Declarado por bodega';
    if (sensoryAttributes.some((a) => a.source === 'Calculated')) return 'Estimado por varietal';
    if (sensoryAttributes.some((a) => a.source === 'Fallback')) return 'Referencia por tipo';
    return 'Pendiente de cata';
  }, [sensoryAttributes]);

  const pendingSensoryAxes = getPendingSensoryAxes(sensoryAttributes);

  const activeTechnicalResolution = useMemo(
    () => resolveVintageTechnicalPayload(activeVintageDraft, draftType),
    [activeVintageDraft, draftType]
  );

  const hasActiveVintageImage = Boolean(
    activeVintageDraft.imageFile ||
      (!activeVintageDraft.imageRemoved &&
        (activeVintageDraft.previewUrl || activeVintage.imageUrl))
  );

  const missingWineData = getMissingWineData({
    description: draftDescription,
    hasImage: hasActiveVintageImage,
    hasAlcohol: activeTechnicalResolution.alcoholValidation.value != null,
    hasServing: activeTechnicalResolution.servingValidation.minNum != null,
    hasAging: Boolean(activeTechnicalResolution.resolvedAgingAdvice),
    pairingsCount: draftPairings.length,
    pendingSensoryKeys: pendingSensoryAxes.map((axis) => axis.key),
  });

  // Inicializar borradores de cosechas a partir de wine.vintages
  const initVintageDrafts = () => {
    const drafts: Record<string, EditableVintageDraft> = {};
    wine.vintages.forEach((v) => {
      // Buscar uvas y datos estructurados desde rawVintages o campos estructurados del editorial
      const rawV = rawVintages?.find((rv) => String(rv.id) === v.id);
      let blend: BlendRow[] = [];
      if (rawV?.grapes && rawV.grapes.length > 0) {
        blend = rawV.grapes.map((g, idx) => ({
          id: `blend-${v.id}-${g.grapeId}-${idx}`,
          grapeId: g.grapeId,
          percentage: Number(g.percentage ?? 100),
        }));
      } else if (v.grapes && v.grapes.length > 0) {
        blend = v.grapes.map((g, idx) => {
          const found = grapesCatalog.find((gc) => gc.name.toLowerCase() === g.variety.toLowerCase());
          return {
            id: `blend-${v.id}-${idx}`,
            grapeId: found ? found.id : '',
            percentage: g.percentage,
          };
        });
      }

      const structuredAlcohol = rawV?.alcoholContent ?? v.alcoholValue;
      const fallbackAlcohol =
        structuredAlcohol === undefined && v.alcoholContent && v.alcoholContent !== '—'
          ? parseAlcohol(v.alcoholContent)
          : structuredAlcohol;
      const alcoholInput =
        fallbackAlcohol != null ? String(fallbackAlcohol).replace('.', ',') : '';

      const structuredMin = rawV?.servingTemperature ?? v.servingTemperatureMin;
      const structuredMax = rawV?.servingTemperatureMax ?? v.servingTemperatureMax;
      const fallbackMin =
        structuredMin === undefined && v.servingTemperature && v.servingTemperature !== '—'
          ? parseServingTemperature(v.servingTemperature)
          : structuredMin;
      const servingOverride: ServingTemperatureOverride | null =
        fallbackMin != null
          ? { min: String(fallbackMin), max: structuredMax != null ? String(structuredMax) : '' }
          : null;

      const rawAging =
        rawV?.agingAdvice ??
        (v.rawAgingAdvice !== undefined
          ? v.rawAgingAdvice
          : v.agingAdvice && v.agingAdvice !== '—'
            ? v.agingAdvice
            : null);
      const parsedAging = parseCanonicalAging(rawAging);
      const agingAmount = parsedAging ? String(parsedAging.amount) : '';
      const agingUnit: AgingUnit = parsedAging ? parsedAging.unit : 'years';
      const legacyAgingAdvice =
        !parsedAging && rawAging && rawAging.trim().length > 0 ? rawAging.trim() : null;

      // Solo preservar ejes cargados manualmente (Winery) en la cosecha activa; nunca guardar ejes calculados como manuales
      const initialManualSensory: Partial<Record<SensoryAxisKey, number | null>> = {};
      if (String(v.year) === String(effectiveSelectedYear) && serverSensory?.axes) {
        serverSensory.axes.forEach((axis) => {
          if (axis.source === 'Winery' && axis.value != null) {
            initialManualSensory[axis.key as SensoryAxisKey] = axis.value;
          }
        });
      }

      drafts[String(v.year)] = {
        id: v.id,
        year: v.year,
        alcoholInput,
        servingOverride,
        agingAmount,
        agingUnit,
        legacyAgingAdvice,
        blend,
        imageFile: null,
        imageRemoved: false,
        previewUrl: v.imageUrl || null,
        ...(Object.keys(initialManualSensory).length > 0 ? { sensory: initialManualSensory } : {}),
      };
    });

    if (Object.keys(drafts).length === 0) {
      const defaultYear = isNewMode ? ('' as unknown as number) : 2020;
      drafts[String(defaultYear || 'new')] = createEmptyVintageDraft('draft-0', defaultYear, true);
    }

    setVintageDrafts(drafts);
    setDraftName(wine.name);
    setDraftType(wine.type);
    setDraftDescription(wine.description);
    setDraftWineryId(rawWine?.wineryId ?? null);
    setDraftWineryNameText(rawWine?.wineryNameText ?? '');
    setDraftPairings(
      wine.pairings.map((p) => ({ id: Number(p.id), name: p.name, category: 'Other' }))
    );
  };

  const handleStartEdit = () => {
    initVintageDrafts();
    setIsEditing(true);
  };

  const ratingDistribution = useMemo(() => {
    const total = reviews.length;
    return ([5, 4, 3, 2, 1] as const).map((star) => {
      const count = reviews.filter(
        (rev) => Math.min(5, Math.max(1, Math.floor(rev.rating))) === star
      ).length;
      const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
      return { star, count, percentage };
    });
  }, [reviews]);

  const communityReviews = useMemo(() => {
    if (!existingReview) return reviews;
    return reviews.filter((rev) => String(rev.id) !== String(existingReview.id));
  }, [reviews, existingReview]);

  const filteredReviews = useMemo(() => {
    const byStar =
      starFilter === 'all'
        ? communityReviews
        : communityReviews.filter((rev) => {
            const targetStar = parseInt(starFilter, 10);
            return Math.min(5, Math.max(1, Math.floor(rev.rating))) === targetStar;
          });

    return [...byStar].sort((a, b) => {
      if (reviewSort === 'highest') return b.rating - a.rating;
      if (reviewSort === 'lowest') return a.rating - b.rating;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [communityReviews, starFilter, reviewSort]);

  const totalPages = Math.max(1, Math.ceil(filteredReviews.length / REVIEWS_PER_PAGE));

  const displayedReviews = useMemo(() => {
    const startIndex = (currentPage - 1) * REVIEWS_PER_PAGE;
    return filteredReviews.slice(startIndex, startIndex + REVIEWS_PER_PAGE);
  }, [filteredReviews, currentPage]);

  const showToast = (message: string, actionLabel?: string, actionTo?: string) => {
    setToast({ message, actionLabel, actionTo });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // Estados y acciones para eliminación / desvinculación de vino y cosecha (ownerMode)
  const [isDeleteWineOpen, setIsDeleteWineOpen] = useState(false);
  const [isDeletingWine, setIsDeletingWine] = useState(false);
  const [isDeleteVintageOpen, setIsDeleteVintageOpen] = useState(false);
  const [isDeletingVintage, setIsDeletingVintage] = useState(false);
  const [isDetachVintageOpen, setIsDetachVintageOpen] = useState(false);
  const [isDetachingVintage, setIsDetachingVintage] = useState(false);

  const handleConfirmDeleteWine = async () => {
    const wineIdNum = Number(wine.id);
    if (isNaN(wineIdNum) || wineIdNum <= 0) return;
    setIsDeletingWine(true);
    try {
      await deleteWine(wineIdNum);
      await reloadWineryCatalog();
      showToast('Vino eliminado exitosamente.');
      setIsDeleteWineOpen(false);
      navigate(ownerBackTo);
    } catch (err: unknown) {
      const maybeAxios = err as {
        response?: { data?: { detail?: string; message?: string; title?: string } };
      };
      const errorMsg =
        maybeAxios?.response?.data?.detail ||
        maybeAxios?.response?.data?.message ||
        maybeAxios?.response?.data?.title ||
        getApiErrorMessage(err);
      showToast(errorMsg);
    } finally {
      setIsDeletingWine(false);
    }
  };

  const handleConfirmDeleteVintage = async () => {
    const wineIdNum = Number(wine.id);
    const vintageIdNum = Number(activeVintage.id);
    if (isNaN(wineIdNum) || isNaN(vintageIdNum) || wineIdNum <= 0 || vintageIdNum <= 0) return;
    setIsDeletingVintage(true);
    try {
      await deleteWineVintage(wineIdNum, vintageIdNum);
      showToast('Añada eliminada exitosamente.');
      setIsDeleteVintageOpen(false);
      const remaining = wine.vintages.filter((v) => Number(v.id) !== vintageIdNum);
      if (remaining.length > 0) {
        setSelectedVintageYear(remaining[0].year);
      }
      await reloadWineryCatalog();
      if (onReload) {
        await onReload();
      }
    } catch (err: unknown) {
      const maybeAxios = err as {
        response?: { data?: { detail?: string; message?: string; title?: string } };
      };
      const errorMsg =
        maybeAxios?.response?.data?.detail ||
        maybeAxios?.response?.data?.message ||
        maybeAxios?.response?.data?.title ||
        getApiErrorMessage(err);
      showToast(errorMsg);
    } finally {
      setIsDeletingVintage(false);
    }
  };

  const handleConfirmDetachVintage = async () => {
    const wineIdNum = Number(wine.id);
    const vintageIdNum = Number(activeVintage.id);
    if (isNaN(wineIdNum) || isNaN(vintageIdNum) || wineIdNum <= 0 || vintageIdNum <= 0) return;
    setIsDetachingVintage(true);
    try {
      await detachWineVintage(wineIdNum, vintageIdNum);
      showToast('Cosecha desvinculada de tu vino oficial.');
      setIsDetachVintageOpen(false);
      const remaining = wine.vintages.filter((v) => Number(v.id) !== vintageIdNum);
      if (remaining.length > 0) {
        setSelectedVintageYear(remaining[0].year);
      }
      await reloadWineryCatalog();
      if (onReload) {
        await onReload();
      }
    } catch (err: unknown) {
      const maybeAxios = err as {
        response?: { data?: { detail?: string; message?: string; title?: string } };
      };
      const errorMsg =
        maybeAxios?.response?.data?.detail ||
        maybeAxios?.response?.data?.message ||
        maybeAxios?.response?.data?.title ||
        getApiErrorMessage(err);
      showToast(errorMsg);
    } finally {
      setIsDetachingVintage(false);
    }
  };

  const handleModerateActiveVintage = async (nextStatus: 'Approved' | 'Rejected') => {
    if (!ownerMode || !isRealWine || isModeratingVintage) return;
    const numericWineId = Number(wine.id);
    const numericVintageId = Number(activeVintage.id);
    if (!numericWineId || !numericVintageId) return;

    setIsModeratingVintage(true);
    try {
      const updated = await changeWineVintageStatus(numericWineId, numericVintageId, nextStatus);
      const wasDetached = Boolean(updated?.wineId && updated.wineId !== numericWineId);
      if (wasDetached) {
        const remaining = wine.vintages.filter((v) => Number(v.id) !== numericVintageId);
        if (remaining.length > 0) {
          setSelectedVintageYear(remaining[0].year);
        }
        showToast(
          `Rechazaste la cosecha ${activeVintage.year ?? ''} y se desvinculó de tu ficha oficial.`,
        );
      } else {
        setVintageStatusOverrides((prev) => ({
          ...prev,
          [String(activeVintage.id)]: nextStatus,
        }));
        showToast(
          nextStatus === 'Approved'
            ? `Aprobaste la cosecha ${activeVintage.year ?? ''}. Ya es visible al público.`
            : `Rechazaste la cosecha ${activeVintage.year ?? ''}. No se mostrará al público.`,
        );
      }
      await reloadWineryCatalog();
      if (onReload) {
        await onReload();
      }
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err));
    } finally {
      setIsModeratingVintage(false);
    }
  };

  const handleSaveToCellar = () => {
    if (ownerMode || isNewMode) return;

    if (isRealWine) {
      const activeGrape = activeVintage?.grapes?.[0]?.variety || (wine.type === 'White' ? 'Blancos' : 'Malbec');
      const selectedYear = activeVintage?.year || selectedVintageYear || new Date().getFullYear();
      const cellarWinePayload: DashboardWine = {
        id: wine.id,
        wineryId,
        name: wine.name,
        winery: wine.winery?.name || wine.wineryNameText,
        region: wine.winery?.region || 'Mendoza, Argentina',
        varietal: activeGrape,
        vintage: selectedYear,
        rating: averageRating ? parseFloat(averageRating) : 0,
        bottle: resolveBottleKind(wine.type, activeGrape),
        imageUrl: (activeVintage?.imageId ? imageUrl(activeVintage.imageId, 'card') : activeVintage?.imageUrl) || undefined,
      };
      openQuickAdd(cellarWinePayload);
      return;
    }

    if (outletCtx?.setStockCount) {
      outletCtx.setStockCount((prev) => prev + 1);
    }

    try {
      const storedWinesRaw = localStorage.getItem('ayvino_vault_wines');
      const existingWines: CellarWine[] = storedWinesRaw ? JSON.parse(storedWinesRaw) : [];

      const newCellarWine: CellarWine = {
        id: `vault-added-${Date.now()}`,
        name: `${wine.name} ${activeVintage.year}`,
        winery: wine.winery?.name || wine.wineryNameText,
        region: wine.winery?.region || 'Valle de Uco, Mendoza',
        varietal: activeVintage.grapes[0]?.variety || 'Malbec',
        vintage: activeVintage.year,
        rating: Math.round((parseFloat(averageRating || '4.8') / 5) * 100),
        units: 1,
        location: 'Cava Principal · Estante de Selección',
        temperatureConst: '15°C CONSTANTE',
        terroirNote: wine.description.slice(0, 80) + '...',
        agingStatus: 'aging',
        agingStatusLabel: `Guarda recomendada: ${activeVintage.agingAdvice.split('.')[0]}`,
        isJewel: false,
        bottle: 'red-black',
        imageUrl: (activeVintage.imageId ? imageUrl(activeVintage.imageId, 'card') : activeVintage.imageUrl) || undefined,
        alcoholContent: activeVintage.alcoholContent,
      };

      const updated = [newCellarWine, ...existingWines];
      localStorage.setItem('ayvino_vault_wines', JSON.stringify(updated));
    } catch {
      // Manejo silencioso de storage
    }

    showToast(
      `¡"${wine.name} (${activeVintage.year})" guardado en tu Cava!`,
      'Ver en mi Cava',
      '/cava'
    );
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast('Enlace de ficha enológica copiado al portapapeles.');
    } else {
      showToast('Enlace listo para compartir.');
    }
  };

  useEffect(() => {
    let isMounted = true;
    if (isRealWine && !ownerMode && !isNewMode && activeVintage?.id && canReview) {
      const vId = Number(activeVintage.id);
      if (!isNaN(vId) && vId > 0 && typeof getMyVintageReview === 'function') {
        const promise = getMyVintageReview(vId);
        if (promise && typeof promise.then === 'function') {
          void promise
            .then((review) => {
              if (!isMounted) return;
              setExistingReview(review);
              if (review) {
                setNewReviewRating(review.rating);
                setNewReviewComment(review.comment || '');
              } else {
                setNewReviewRating(0);
                setNewReviewComment('');
              }
            })
            .catch(() => {
              if (!isMounted) return;
              setExistingReview(null);
              setNewReviewRating(0);
              setNewReviewComment('');
            });
        }
      }
    }

    return () => {
      isMounted = false;
    };
  }, [isRealWine, ownerMode, isNewMode, activeVintage?.id, canReview]);

  const handleOpenReviewForm = () => {
    setIsReviewFormOpen(true);
    if (existingReview) {
      setNewReviewRating(existingReview.rating);
      setNewReviewComment(existingReview.comment || '');
    }
    const el = document.getElementById('reviews-editorial-section');
    if (typeof el?.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newReviewRating < 1) return;

    const normalizedRating = normalizeRating(newReviewRating);
    const trimmedComment = newReviewComment.trim();

    if (isRealWine) {
      try {
        const vintageId = Number(activeVintage.id);
        let savedReview: ReviewResponseDto;
        if (existingReview) {
          savedReview = await updateReview(existingReview.id, {
            rating: normalizedRating,
            comment: trimmedComment || undefined,
          });
        } else {
          savedReview = await createReview({
            wineVintageId: vintageId,
            rating: normalizedRating,
            comment: trimmedComment || undefined,
          });
        }
        setExistingReview(savedReview);
        showToast(`¡Tu reseña (${formatRating(normalizedRating)} ★) fue guardada!`);
        setIsReviewFormOpen(false);
        if (onReviewPublished) {
          await onReviewPublished();
        }
      } catch (err: unknown) {
        const maybeAxios = err as { response?: { data?: { detail?: string; message?: string } } };
        const serverMessage =
          maybeAxios?.response?.data?.detail ||
          maybeAxios?.response?.data?.message ||
          'No se pudo guardar la reseña.';
        showToast(serverMessage);
      }
      return;
    }

    const authorName = user?.username?.trim() || 'Sommelier Coleccionista';
    const createdReview: WineReviewItem = {
      id: `rev-${Date.now()}`,
      userName: authorName,
      vintageYear: activeVintage.year,
      rating: normalizedRating,
      createdAt: new Date().toISOString().split('T')[0],
      comment: trimmedComment,
    };

    setSubmittedReviews((prev) => [createdReview, ...prev]);
    setIsReviewFormOpen(false);
    setNewReviewRating(0);
    setNewReviewComment('');
    showToast(`¡Tu reseña (${formatRating(normalizedRating)} ★) fue guardada!`);
  };

  const handleDeleteMyReview = async () => {
    if (!existingReview || !isRealWine) return;
    setIsDeletingReview(true);
    try {
      await deleteReview(existingReview.id);
      setExistingReview(null);
      setNewReviewRating(0);
      setNewReviewComment('');
      setIsReviewFormOpen(false);
      showToast('Tu opinión fue eliminada.');
      if (onReviewPublished) {
        await onReviewPublished();
      }
    } catch {
      showToast('No se pudo eliminar tu opinión.');
    } finally {
      setIsDeletingReview(false);
    }
  };

  const [imageError, setImageError] = useState(false);

  // Imagen activa a renderizar en la ficha técnica (variante 'detail' en alta resolución)
  const displayImageUrl = isEditing
    ? activeVintageDraft.previewUrl
    : (activeVintage.imageId ? imageUrl(activeVintage.imageId, 'detail')! : (activeVintage.imageUrl ? activeVintage.imageUrl.replace('variant=bottle', 'variant=detail') : null));

  return (
    <main
      className={
        embedded
          ? 'w-full text-[#e5e1e4] antialiased selection:bg-[#722f37] selection:text-white pb-20'
          : 'w-full min-h-screen bg-[#0a0a0c] text-[#e5e1e4] antialiased selection:bg-[#722f37] selection:text-white pt-24 sm:pt-28 pb-20'
      }
    >
      <div className={embedded ? 'max-w-7xl mx-auto px-6 pb-8' : 'max-w-7xl mx-auto px-6 py-8'}>
        
        {/* Navegación de Retorno Minimalista */}
        <div className="mb-8">
          {ownerMode ? (
            <button
              type="button"
              onClick={() => {
                if (routeLocation.key !== 'default') {
                  navigate(-1);
                } else {
                  navigate(ownerBackTo);
                }
              }}
              className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-neutral-400 hover:text-white transition-colors cursor-pointer"
            >
              ← Volver
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (window.history.length > 1) {
                  navigate(-1);
                } else {
                  navigate(isWineryViewer ? '/bodega/dashboard' : '/dashboard');
                }
              }}
              className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-neutral-400 hover:text-white transition-colors cursor-pointer"
            >
              {isWineryViewer ? '← Volver al panel' : '← Volver'}
            </button>
          )}
        </div>

        {/* 1. SECCIÓN PRINCIPAL: Grid de 2 Columnas Balanceado (5 y 7) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          
          {/* ========================================================= */}
          {/* COLUMNA IZQUIERDA (lg:col-span-5): Botella, Acciones & Añadas */}
          {/* ========================================================= */}
          <aside className="lg:col-span-5 flex flex-col space-y-6">
            
            {/* Contenedor Visual de la Botella (Escenario 4:5 blanco con esquinas redondeadas y overflow-hidden) */}
            <div
              data-testid="wine-detail-stage"
              className="w-full aspect-[4/5] bg-white rounded-2xl overflow-hidden shadow-2xl relative flex items-center justify-center p-3 group border border-neutral-200/20"
            >
              {displayImageUrl && !imageError ? (
                <img
                  src={displayImageUrl}
                  alt={`${isEditing ? draftName : wine.name} Cosecha ${isEditing ? activeVintageDraft.year : activeVintage.year}`}
                  onError={() => setImageError(true)}
                  className="w-full h-full object-contain transition-transform duration-700 hover:scale-[1.03]"
                />
              ) : (
                <div data-testid="wine-detail-fallback" className="flex flex-col items-center justify-center text-center p-8 max-w-xs">
                  <WineBottleSilhouette className="w-20 h-52 text-neutral-400 mb-3" />
                  <span className="font-serif text-base text-neutral-700 font-semibold">Cosecha en Cava Privada</span>
                  <span className="text-xs text-neutral-500 mt-1 font-mono">
                    Añada {isEditing ? activeVintageDraft.year : activeVintage.year} certificada
                  </span>
                </div>
              )}

              {/* Controles de Imagen en Modo Edición */}
              {isEditing && (
                <div className="absolute inset-0 bg-black/60 opacity-0 hover:opacity-100 flex flex-col items-center justify-center gap-2 transition-opacity z-20 rounded-2xl">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageFileChange}
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    aria-label="Subir foto de botella"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-mono uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-lg"
                  >
                    <Camera className="w-4 h-4 text-rose-300" />
                    <span>Cambiar foto</span>
                  </button>
                  {displayImageUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="text-[11px] text-rose-400 hover:text-rose-300 font-mono underline"
                    >
                      Quitar foto
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Botones de Acción Principales */}
            {!isNewMode && (
              <div className="space-y-2">
                {(!isWineryViewer || canReview) && (
                  <div
                    className={
                      !isWineryViewer && canReview
                        ? 'grid grid-cols-1 sm:grid-cols-2 gap-2'
                        : 'grid grid-cols-1 gap-2'
                    }
                  >
                    {!isWineryViewer && (
                      <button
                        type="button"
                        onClick={handleSaveToCellar}
                        disabled={ownerMode ? true : undefined}
                        title={ownerMode ? 'No podés guardar tus propios vinos en tu cava personal' : undefined}
                        className={
                          ownerMode
                            ? 'h-10 px-4 text-xs font-medium uppercase tracking-wider transition-colors rounded-sm bg-neutral-800/40 border border-neutral-700/40 text-neutral-500 flex items-center justify-center gap-2 w-full cursor-not-allowed opacity-60'
                            : 'h-10 px-4 text-xs font-medium uppercase tracking-wider transition-colors rounded-sm bg-rose-900/40 border border-rose-700/60 text-rose-100 hover:bg-rose-800/50 flex items-center justify-center gap-2 w-full cursor-pointer'
                        }
                      >
                        <BookmarkPlus className="w-4 h-4 text-rose-200" />
                        <span>Guardar en cava</span>
                      </button>
                    )}

                    {canReview && (
                      <button
                        type="button"
                        onClick={handleOpenReviewForm}
                        className="h-10 px-4 text-xs font-medium uppercase tracking-wider transition-colors rounded-sm border border-neutral-700/60 bg-transparent hover:bg-neutral-800/40 text-neutral-300 flex items-center justify-center gap-2 w-full cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4 text-neutral-400" />
                        <span>{existingReview ? 'Editar reseña' : 'Escribir reseña'}</span>
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleShare}
                  className="h-10 px-4 text-xs font-medium uppercase tracking-wider transition-colors rounded-sm border border-neutral-700/60 bg-transparent hover:bg-neutral-800/40 text-neutral-300 flex items-center justify-center gap-2 w-full cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Compartir ficha</span>
                </button>
              </div>
            )}

            {/* Selector de Añadas Disponibles (oculto en alta porque se publica una única cosecha) */}
            {!isNewMode && (
              <div className="space-y-2 pt-2">
                <span className="text-xs tracking-widest text-neutral-400 uppercase font-medium block">
                  Añadas disponibles
                </span>
                <div className={`flex flex-wrap gap-2${isEditing ? ' items-center' : ''}`}>
                  {(isEditing ? Object.values(vintageDrafts) : wine.vintages).map((vintage) => {
                    const isSelected = vintage.year === selectedVintageYear;
                    const vStatus = !isEditing
                      ? getEffectiveApprovalStatus(vintage as WineVintageDetail)
                      : 'Approved';
                    return (
                      <button
                        key={vintage.id}
                        type="button"
                        onClick={() => setSelectedVintageYear(vintage.year)}
                        className={`rounded-sm px-3 py-1.5 text-xs font-mono transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-neutral-800 border border-neutral-600 text-white'
                            : 'border border-neutral-800 hover:border-neutral-700 text-neutral-400'
                        }`}
                      >
                        <span>{vintage.year ? vintage.year : 'Sin año'}</span>
                        {vStatus === 'Pending' && (
                          <Chip
                            size="small"
                            label="En revisión"
                            color="warning"
                            variant="outlined"
                            sx={{ height: 18, fontSize: '0.625rem' }}
                          />
                        )}
                        {vStatus === 'Rejected' && (
                          <Chip
                            size="small"
                            label="Rechazada"
                            color="error"
                            variant="outlined"
                            sx={{ height: 18, fontSize: '0.625rem' }}
                          />
                        )}
                      </button>
                    );
                  })}

                  {/* Chip "+ Añada" en modo edición */}
                  {isEditing && (
                    <button
                      type="button"
                      onClick={handleAddVintageChip}
                      className="rounded-sm px-3 py-1.5 text-xs font-mono border border-dashed border-rose-500/60 text-rose-300 hover:bg-rose-950/40 transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Añada</span>
                    </button>
                  )}
                </div>

                {/* Estado de moderación de la añada activa y acciones de bodega */}
                {!isEditing && (activeApprovalStatus === 'Pending' || activeApprovalStatus === 'Rejected') && (() => {
                  const isThirdPartyVintage = Boolean(
                    wineryOwnerUserId &&
                      activeVintage.uploadedByUserId &&
                      activeVintage.uploadedByUserId !== wineryOwnerUserId,
                  );
                  const canDetachActiveVintage =
                    ownerMode &&
                    isRealWine &&
                    wine.vintages.length > 1 &&
                    (activeApprovalStatus === 'Rejected' ||
                      (activeApprovalStatus === 'Pending' && isThirdPartyVintage));

                  return (
                    <Alert
                      severity={activeApprovalStatus === 'Pending' ? 'warning' : 'error'}
                      variant="outlined"
                      sx={{ mt: 1.5 }}
                    >
                      <Stack spacing={1}>
                        <Typography variant="caption" component="div">
                          {activeApprovalStatus === 'Pending'
                            ? 'Esta cosecha está en revisión y aún no es visible para el público.'
                            : 'Esta cosecha fue rechazada y no es visible para el público.'}
                        </Typography>
                        {ownerMode && isRealWine && (activeApprovalStatus === 'Pending' || canDetachActiveVintage) && (
                          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                            {activeApprovalStatus === 'Pending' && (
                              <>
                                <Button
                                  size="small"
                                  variant="contained"
                                  color="success"
                                  disabled={isModeratingVintage || isDetachingVintage}
                                  onClick={() => void handleModerateActiveVintage('Approved')}
                                >
                                  Aprobar cosecha
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="error"
                                  disabled={isModeratingVintage || isDetachingVintage}
                                  onClick={() => void handleModerateActiveVintage('Rejected')}
                                >
                                  Rechazar cosecha
                                </Button>
                              </>
                            )}
                            {canDetachActiveVintage && (
                              <Button
                                size="small"
                                variant="outlined"
                                color="warning"
                                disabled={isDetachingVintage || isModeratingVintage}
                                onClick={() => setIsDetachVintageOpen(true)}
                              >
                                Desvincular de mi vino
                              </Button>
                            )}
                          </Stack>
                        )}
                      </Stack>
                    </Alert>
                  );
                })()}

                {/* Botón para eliminar la añada activa en ownerMode */}
                {ownerMode && isRealWine && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setIsDeleteVintageOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-rose-900/60 bg-rose-950/40 text-rose-300 hover:bg-rose-900/60 text-xs font-mono transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar añada</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </aside>

          {/* ========================================================= */}
          {/* COLUMNA DERECHA (lg:col-span-7): Header, Specs & Varietal */}
          {/* ========================================================= */}
          <section className="lg:col-span-7 flex flex-col space-y-6">
            {/* Aviso de error en carga de catálogos */}
            {catalogsError && (isEditing || isNewMode || isRealWine) && (
              <div
                role="alert"
                className="bg-rose-950/40 border border-rose-800/80 rounded-lg p-3 text-xs text-rose-200 flex items-center justify-between font-mono animate-in fade-in"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{catalogsError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void retryCatalogs()}
                  className="px-3 py-1 bg-rose-900/80 hover:bg-rose-800 rounded text-white font-sans font-medium transition-colors cursor-pointer"
                >
                  Reintentar
                </button>
              </div>
            )}
            
            {/* Header del Vino */}
            <header className="space-y-2">
              {isNewMode && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  * Obligatorio
                </Typography>
              )}
              <div className="flex items-center gap-2 text-xs font-mono tracking-widest text-rose-300 uppercase font-semibold">
                {isEditing ? (
                  <span className="inline-flex items-center gap-1">
                    <select
                      ref={typeSelectRef}
                      value={draftType}
                      onChange={(e) => {
                        setDraftType(e.target.value as EditorialWine['type']);
                        if (validationErrors.type) {
                          setValidationErrors((prev) => ({ ...prev, type: false }));
                        }
                      }}
                      className={`bg-[#121015] border ${
                        validationErrors.type ? 'border-rose-500 ring-1 ring-rose-500' : 'border-neutral-700'
                      } text-rose-300 text-xs font-mono uppercase tracking-widest px-2 py-1 rounded focus:border-rose-500 focus:outline-none cursor-pointer`}
                      aria-label="Seleccionar tipo de vino"
                    >
                      <option value="">Elegí un tipo</option>
                      {REAL_WINE_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    {isNewMode && <span className="text-rose-400" aria-hidden="true">*</span>}
                  </span>
                ) : (
                  <span>{getWineTypeLabel(wine.type || 'Red', isRealWine)}</span>
                )}
                <span className="text-neutral-600" aria-hidden="true">·</span>
                {isEditing ? (
                  <span className="text-neutral-400 font-normal flex items-center gap-1.5">
                    <span>Cosecha{isNewMode ? ' *' : ''}</span>
                    <input
                      ref={yearInputRef}
                      type="number"
                      value={activeVintageDraft.year ?? ''}
                      onChange={(e) => {
                        const val = e.target.value === '' ? ('' as unknown as number) : Number(e.target.value);
                        updateActiveVintageDraft({ year: val });
                        if (validationErrors.year) {
                          setValidationErrors((prev) => ({ ...prev, year: false }));
                        }
                      }}
                      placeholder="Ej.: 2020"
                      className={`w-28 bg-[#121015] border ${
                        validationErrors.year ? 'border-rose-500 ring-1 ring-rose-500' : 'border-neutral-700'
                      } text-neutral-200 text-xs font-mono px-2 py-0.5 rounded focus:border-rose-500 focus:outline-none placeholder:text-neutral-600`}
                      aria-label="Año de cosecha"
                    />
                  </span>
                ) : (
                  <span className="text-neutral-400 font-normal">
                    Cosecha {activeVintage.year}
                  </span>
                )}
              </div>

              {isEditing ? (
                <div className="space-y-1">
                  {isNewMode && (
                    <span className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                      Nombre del vino <span className="text-rose-400" aria-hidden="true">*</span>
                    </span>
                  )}
                  <input
                    ref={nameInputRef}
                    type="text"
                    value={draftName}
                    onChange={(e) => {
                      setDraftName(e.target.value);
                      if (validationErrors.name) {
                        setValidationErrors((prev) => ({ ...prev, name: false }));
                      }
                    }}
                    placeholder="Ej.: Gran Reserva Malbec"
                    className={`w-full text-3xl lg:text-4xl font-serif font-bold tracking-tight text-neutral-100 leading-tight bg-neutral-900/60 border ${
                      validationErrors.name ? 'border-rose-500 ring-1 ring-rose-500' : 'border-neutral-700'
                    } rounded p-2 focus:border-rose-500 focus:outline-none placeholder:text-neutral-600`}
                    aria-label="Nombre del vino"
                  />
                </div>
              ) : (
                <h1 className="text-3xl lg:text-4xl font-serif font-bold tracking-tight text-neutral-100 leading-tight">
                  {wine.name}
                </h1>
              )}

              {canEditWinery ? (
                <Box
                  sx={{
                    mt: 1.5,
                    p: 2,
                    borderRadius: 2,
                    bgcolor: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                  }}
                >
                  <Stack spacing={1.5}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontFamily: 'monospace',
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        color: '#a3a3a3',
                        fontWeight: 600,
                      }}
                    >
                      Bodega elaboradora (Admin)
                    </Typography>

                    <Select
                      size="small"
                      fullWidth
                      displayEmpty
                      value={draftWineryId != null ? String(draftWineryId) : ''}
                      onChange={(e) => {
                        const rawVal = e.target.value;
                        if (!rawVal) {
                          setDraftWineryId(null);
                        } else {
                          setDraftWineryId(Number(rawVal));
                        }
                      }}
                      inputProps={{ 'aria-label': 'Seleccionar bodega oficial' }}
                      MenuProps={{
                        slotProps: {
                          paper: {
                            sx: {
                              bgcolor: '#141418',
                              border: '1px solid rgba(255,255,255,0.12)',
                              color: '#e5e5e5',
                              maxHeight: 280,
                            },
                          },
                        },
                      }}
                      sx={{
                        fontSize: '0.875rem',
                        color: '#f5f5f5',
                        bgcolor: '#121015',
                        '& .MuiOutlinedInput-notchedOutline': {
                          borderColor: 'rgba(255,255,255,0.14)',
                        },
                        '&:hover .MuiOutlinedInput-notchedOutline': {
                          borderColor: 'rgba(244, 63, 94, 0.45)',
                        },
                        '& .MuiSvgIcon-root': { color: '#a3a3a3' },
                      }}
                    >
                      <MenuItem value="">
                        Sin bodega oficial (vino comunitario)
                      </MenuItem>
                      {draftWineryId != null &&
                        !adminWineries.some((w) => w.id === draftWineryId) && (
                          <MenuItem value={String(draftWineryId)}>
                            {wine.winery?.name || rawWine?.wineryNameText || `Bodega #${draftWineryId}`}
                          </MenuItem>
                        )}
                      {adminWineries.map((w) => (
                        <MenuItem key={w.id} value={String(w.id)}>
                          {w.status !== 'Approved'
                            ? `${w.name} (${w.status === 'Pending' ? 'En revisión' : 'Rechazada'})`
                            : w.name}
                        </MenuItem>
                      ))}
                    </Select>

                    {draftWineryId == null ? (
                      <TextField
                        size="small"
                        fullWidth
                        label="Nombre de bodega (texto comunitario)"
                        placeholder="Ej.: Finca Artesanal Sur"
                        value={draftWineryNameText}
                        onChange={(e) => setDraftWineryNameText(e.target.value)}
                        slotProps={{
                          htmlInput: {
                            maxLength: 150,
                            'aria-label': 'Nombre de bodega comunitaria',
                          },
                        }}
                      />
                    ) : (
                      <FormHelperText sx={{ color: '#fcd34d', mx: 0 }}>
                        {isLoadingAdminWineries
                          ? 'Cargando bodegas...'
                          : 'Este vino quedará vinculado como etiqueta oficial de la bodega seleccionada.'}
                      </FormHelperText>
                    )}
                  </Stack>
                </Box>
              ) : (
                <p className="text-sm sm:text-base text-neutral-400 font-sans flex flex-wrap items-center gap-1.5">
                  <span>Elaborado por</span>
                  {wineryId ? (
                    <Link
                      to={`/bodegas/${wineryId}`}
                      className="inline-flex items-center gap-1 text-amber-200 hover:text-amber-100 font-medium underline-offset-4 hover:underline transition-colors cursor-pointer group/winery-link"
                    >
                      <span>{wine.winery?.name || wine.wineryNameText}</span>
                      <ArrowUpRight className="w-4 h-4 text-amber-300/80 group-hover/winery-link:translate-x-0.5 group-hover/winery-link:-translate-y-0.5 transition-transform" />
                    </Link>
                  ) : (
                    <span className="text-neutral-200 font-medium">{wine.winery?.name || wine.wineryNameText}</span>
                  )}
                  {wine.winery?.region && (
                    <>
                      <span className="text-neutral-600" aria-hidden="true">·</span>
                      <span className="text-xs font-mono text-neutral-500">
                        {wine.winery.region}
                      </span>
                    </>
                  )}
                </p>
              )}
            </header>

            {/* Tira de Especificaciones Técnicas */}
            <div className="flex flex-wrap items-start gap-x-8 gap-y-4 py-3 border-y border-neutral-800/80">
              {!isNewMode && (
                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] uppercase tracking-widest text-neutral-400 font-mono">
                    Calificación
                  </span>
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    {averageRating ? (
                      <>
                        <span className="text-base font-semibold text-neutral-100 font-mono">
                          {formatRating(parseFloat(averageRating))}
                        </span>
                        <span className="text-amber-400 text-sm">★</span>
                        <span className="text-xs font-mono text-neutral-500">
                          ({reviews.length})
                        </span>
                      </>
                    ) : (
                      <span className="text-sm font-mono text-neutral-500">Sin calificar</span>
                    )}
                  </div>
                </div>
              )}

              {isEditing ? (
                <Stack
                  direction="row"
                  spacing={2}
                  data-testid="technical-fields-row"
                  sx={{
                    alignItems: 'flex-start',
                    flexWrap: { xs: 'wrap', md: 'nowrap' },
                  }}
                >
                  {/* Graduación */}
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, width: '110px' }}>
                    <span className="text-[11px] uppercase tracking-widest text-neutral-400 font-mono">
                      Graduación
                    </span>
                    <TextField
                      size="small"
                      variant="outlined"
                      value={activeVintageDraft.alcoholInput}
                      onChange={(e) => updateActiveVintageDraft({ alcoholInput: e.target.value })}
                      placeholder="14,5"
                      error={Boolean(activeTechnicalState.alcoholValidation.error)}
                      helperText={activeTechnicalState.alcoholValidation.error ?? undefined}
                      slotProps={{
                        htmlInput: {
                          inputMode: 'decimal',
                          'aria-label': 'Graduación alcohólica',
                        },
                        input: {
                          endAdornment: <InputAdornment position="end">% vol.</InputAdornment>,
                        },
                      }}
                      sx={{
                        ...TECHNICAL_FIELD_SX,
                        width: '110px',
                        '& .MuiOutlinedInput-root': {
                          ...TECHNICAL_FIELD_SX['& .MuiOutlinedInput-root'],
                          px: 1,
                        },
                        '& .MuiInputBase-input': { px: 0.25 },
                      }}
                    />
                  </Box>

                  {/* Servicio */}
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, maxWidth: '182px' }}>
                    <span className="text-[11px] uppercase tracking-widest text-neutral-400 font-mono">
                      Servicio
                    </span>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                      <TextField
                        size="small"
                        variant="outlined"
                        value={activeTechnicalState.effectiveServing.min}
                        onChange={(e) =>
                          updateActiveVintageDraft({
                            servingOverride: {
                              min: e.target.value,
                              max: activeTechnicalState.effectiveServing.max,
                            },
                          })
                        }
                        placeholder="Mín."
                        error={Boolean(activeTechnicalState.servingValidation.minError)}
                        slotProps={{
                          htmlInput: {
                            inputMode: 'numeric',
                            'aria-label': 'Temperatura mínima de servicio',
                          },
                          input: {
                            endAdornment: <InputAdornment position="end">°C</InputAdornment>,
                          },
                        }}
                        sx={{
                          ...TECHNICAL_FIELD_SX,
                          width: '80px',
                          '& .MuiOutlinedInput-root': {
                            ...TECHNICAL_FIELD_SX['& .MuiOutlinedInput-root'],
                            px: 0.75,
                          },
                          '& .MuiInputBase-input': { px: 0.25 },
                        }}
                      />
                      <Typography sx={{ color: '#737373', fontFamily: 'monospace', fontSize: '0.875rem' }}>
                        –
                      </Typography>
                      <TextField
                        size="small"
                        variant="outlined"
                        value={activeTechnicalState.effectiveServing.max}
                        onChange={(e) =>
                          updateActiveVintageDraft({
                            servingOverride: {
                              min: activeTechnicalState.effectiveServing.min,
                              max: e.target.value,
                            },
                          })
                        }
                        placeholder="Máx."
                        error={Boolean(activeTechnicalState.servingValidation.maxError)}
                        slotProps={{
                          htmlInput: {
                            inputMode: 'numeric',
                            'aria-label': 'Temperatura máxima de servicio',
                          },
                          input: {
                            endAdornment: <InputAdornment position="end">°C</InputAdornment>,
                          },
                        }}
                        sx={{
                          ...TECHNICAL_FIELD_SX,
                          width: '80px',
                          '& .MuiOutlinedInput-root': {
                            ...TECHNICAL_FIELD_SX['& .MuiOutlinedInput-root'],
                            px: 0.75,
                          },
                          '& .MuiInputBase-input': { px: 0.25 },
                        }}
                      />
                    </Stack>
                    {(activeTechnicalState.servingValidation.minError ||
                      activeTechnicalState.servingValidation.maxError) && (
                      <FormHelperText error sx={{ mx: 0, fontFamily: 'monospace', fontSize: '0.7rem' }}>
                        {activeTechnicalState.servingValidation.minError ||
                          activeTechnicalState.servingValidation.maxError}
                      </FormHelperText>
                    )}
                    {!activeTechnicalState.servingValidation.minError &&
                      !activeTechnicalState.servingValidation.maxError &&
                      activeTechnicalState.effectiveServing.isSuggested && (
                        <FormHelperText sx={{ mx: 0, color: '#a3a3a3', fontFamily: 'monospace', fontSize: '0.7rem' }}>
                          Sugerido según el tipo de vino. Podés modificarlo.
                        </FormHelperText>
                      )}
                  </Box>

                  {/* Guarda */}
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, maxWidth: '198px' }}>
                    <span className="text-[11px] uppercase tracking-widest text-neutral-400 font-mono">
                      Guarda
                    </span>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                      <TextField
                        size="small"
                        variant="outlined"
                        value={activeVintageDraft.agingAmount}
                        onChange={(e) => updateActiveVintageDraft({ agingAmount: e.target.value })}
                        placeholder="Ej.: 10"
                        error={Boolean(activeTechnicalState.agingValidation.error)}
                        slotProps={{
                          htmlInput: {
                            inputMode: 'numeric',
                            'aria-label': 'Tiempo de guarda',
                          },
                        }}
                        sx={{ ...TECHNICAL_FIELD_SX, width: '80px' }}
                      />
                      <Select
                        size="small"
                        value={activeVintageDraft.agingUnit}
                        onChange={(e) =>
                          updateActiveVintageDraft({ agingUnit: e.target.value as AgingUnit })
                        }
                        inputProps={{ 'aria-label': 'Unidad de guarda' }}
                        MenuProps={{
                          slotProps: {
                            paper: {
                              sx: {
                                bgcolor: '#141418',
                                border: '1px solid rgba(255,255,255,0.12)',
                                color: '#e5e5e5',
                              },
                            },
                          },
                        }}
                        sx={{
                          fontFamily: 'monospace',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          color: '#f5f5f5',
                          bgcolor: 'rgba(23, 23, 23, 0.6)',
                          width: '110px',
                          '& .MuiOutlinedInput-notchedOutline': { borderColor: '#404040' },
                          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#737373' },
                          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#f43f5e' },
                          '& .MuiSelect-icon': { color: '#a3a3a3' },
                        }}
                      >
                        <MenuItem value="years" sx={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                          Años
                        </MenuItem>
                        <MenuItem value="months" sx={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                          Meses
                        </MenuItem>
                      </Select>
                    </Stack>
                    {activeTechnicalState.agingValidation.error && (
                      <FormHelperText error sx={{ mx: 0, fontFamily: 'monospace', fontSize: '0.7rem' }}>
                        {activeTechnicalState.agingValidation.error}
                      </FormHelperText>
                    )}
                    {!activeTechnicalState.agingValidation.error &&
                      !activeVintageDraft.agingAmount.trim() &&
                      activeVintageDraft.legacyAgingAdvice && (
                        <FormHelperText sx={{ mx: 0, color: '#a3a3a3', fontFamily: 'monospace', fontSize: '0.7rem' }}>
                          Texto anterior: {activeVintageDraft.legacyAgingAdvice}
                        </FormHelperText>
                      )}
                  </Box>
                </Stack>
              ) : (
                <>
                  {/* Graduación (lectura) */}
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] uppercase tracking-widest text-neutral-400 font-mono">
                      Graduación
                    </span>
                    <span className="text-base font-semibold text-neutral-100 font-mono whitespace-nowrap">
                      {activeVintage.alcoholContent}
                    </span>
                  </div>

                  {/* Servicio (lectura) */}
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] uppercase tracking-widest text-neutral-400 font-mono">
                      Servicio
                    </span>
                    <span className="text-base font-semibold text-neutral-100 font-mono whitespace-nowrap">
                      {activeVintage.servingTemperature}
                    </span>
                  </div>

                  {/* Guarda (lectura) */}
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] uppercase tracking-widest text-neutral-400 font-mono">
                      Guarda
                    </span>
                    <span className="text-base font-semibold text-neutral-100 font-mono whitespace-nowrap">
                      {getConciseAging(activeVintage.agingAdvice)}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Composición Varietal */}
            <div ref={grapesSectionRef} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium tracking-wider uppercase text-neutral-400 font-mono">
                  Composición Varietal{isNewMode ? ' *' : ''}
                </h2>
                <span className="text-xs font-mono text-neutral-500">
                  Añada {isEditing ? activeVintageDraft.year : activeVintage.year}
                </span>
              </div>

              {isEditing ? (
                /* Editor de Blend en Modo Edición */
                <div
                  data-testid="grapes-section-editor"
                  className={`space-y-3 bg-neutral-900/40 border ${
                    validationErrors.grapes ? 'border-rose-500 ring-1 ring-rose-500' : 'border-neutral-800/80'
                  } p-4 rounded-lg`}
                >
                  <div className="space-y-2">
                    {/* Buscador de uvas (Combobox con listbox y selección directa) */}
                    <VarietalGrapeCombobox
                      grapes={filteredGrapesCatalog}
                      searchQuery={grapeSearch}
                      onSearchChange={setGrapeSearch}
                      onSelectGrape={handleSelectGrapeFromSearch}
                      selectedGrapeIds={activeVintageDraft.blend.map((r) => r.grapeId)}
                    />

                    {activeVintageDraft.blend.length === 0 && (
                      <p className="text-xs text-neutral-500 font-mono py-1">
                        Agregá la primera uva
                      </p>
                    )}
                    {activeVintageDraft.blend.map((row) => (
                      <div key={row.id} className="flex items-center gap-3">
                        <select
                          value={row.grapeId}
                          onChange={(e) =>
                            handleUpdateGrape(row.id, {
                              grapeId: e.target.value === '' ? '' : Number(e.target.value),
                            })
                          }
                          className="flex-1 bg-[#121015] border border-neutral-700 rounded px-3 py-1.5 text-xs font-mono text-neutral-200 focus:border-rose-500 focus:outline-none"
                          aria-label="Seleccionar uva"
                        >
                          <option value="">Elegí una cepa...</option>
                          {row.grapeId && !filteredGrapesCatalog.some((g) => g.id === row.grapeId) && (
                            (() => {
                              const selectedGrape = grapesCatalog.find((g) => g.id === row.grapeId);
                              return selectedGrape ? (
                                <option key={selectedGrape.id} value={selectedGrape.id}>
                                  {selectedGrape.name} ({selectedGrape.colorType})
                                </option>
                              ) : null;
                            })()
                          )}
                          {filteredGrapesCatalog.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name} ({g.colorType})
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-1 w-24">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={row.percentage}
                            onChange={(e) =>
                              handleUpdateGrape(row.id, {
                                percentage: e.target.value === '' ? '' : Number(e.target.value),
                              })
                            }
                            className="w-full bg-[#121015] border border-neutral-700 rounded px-2 py-1.5 text-xs font-mono text-white text-right focus:border-rose-500 focus:outline-none"
                            aria-label="Porcentaje de uva"
                          />
                          <span className="text-xs font-mono text-neutral-400">%</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveGrape(row.id)}
                          className="p-1.5 text-neutral-500 hover:text-rose-400 transition-colors rounded"
                          aria-label="Quitar uva"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-neutral-800/60">
                    <button
                      type="button"
                      onClick={handleAddGrape}
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-rose-300 hover:text-white transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar uva</span>
                    </button>

                    <div className="text-xs font-mono">
                      <span>Total: </span>
                      <strong
                        className={
                          Math.abs(blendTotal - 100) < 0.001
                            ? 'text-emerald-400 font-bold'
                            : 'text-amber-400 font-bold'
                        }
                      >
                        {blendTotal}%
                      </strong>
                    </div>
                  </div>

                  {!blendValidation.isValid && activeVintageDraft.blend.length > 0 && (
                    <p className="text-[11px] text-amber-400 font-mono">
                      {blendValidation.errorMessage}
                    </p>
                  )}
                </div>
              ) : (
                /* Barra Visual Estándar en Modo Lectura */
                <>
                  <div className="w-full h-2 rounded-full overflow-hidden flex bg-neutral-900 border border-neutral-800/60">
                    {activeVintage.grapes.map((grape, i) => {
                      const colors = ['bg-[#722f37]', 'bg-[#b43747]', 'bg-[#e3aa00]', 'bg-[#d8c1c2]'];
                      return (
                        <div
                          key={grape.variety}
                          style={{ width: `${grape.percentage}%` }}
                          className={`${colors[i % colors.length]} h-full transition-all duration-500`}
                          title={`${grape.variety}: ${grape.percentage}%`}
                        />
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-6 pt-1 text-xs">
                    {activeVintage.grapes.map((grape, i) => {
                      const dotColors = ['text-rose-300', 'text-amber-400', 'text-rose-200'];
                      return (
                        <div key={grape.variety} className="flex items-center gap-2">
                          <span className={dotColors[i % dotColors.length]} aria-hidden="true">●</span>
                          <span className="text-neutral-200 font-medium">{grape.variety}</span>
                          <span className="font-mono text-neutral-400">{grape.percentage}%</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Perfil Sensorial Enológico (Compacto y apaisado: Radar a la izquierda + Barras a la derecha) */}
            <div
              ref={sensorySectionRef}
              id="sensory-profile-section"
              className="rounded-lg bg-neutral-900/40 border border-neutral-800/80 p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-rose-300" />
                  <h3 className="font-mono text-xs uppercase tracking-wider text-neutral-300 font-semibold">
                    Perfil Sensorial
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-neutral-800/80 border border-neutral-700/60 text-neutral-400">
                    {sensoryOriginLabel}
                  </span>
                </div>
                <span className="text-[10px] font-mono text-neutral-500 uppercase">
                  Escala 1 a 5
                </span>
              </div>

              {isNewMode && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Cuerpo, taninos, acidez y fruta se calculan al elegir las uvas. Crianza y persistencia las completás vos.
                </Typography>
              )}

              {(isEditing || isNewMode) &&
                pendingSensoryAxes.length > 0 &&
                (!isNewMode || showSensoryPendingAlert) && (
                <Alert
                  severity="info"
                  variant="outlined"
                  sx={{
                    bgcolor: 'rgba(14, 116, 144, 0.08)',
                    borderColor: 'rgba(56, 189, 248, 0.3)',
                    color: '#e0f2fe',
                    fontSize: '0.75rem',
                    py: 0.5,
                    '& .MuiAlert-icon': { color: '#38bdf8', fontSize: '1.1rem' },
                  }}
                >
                  {`Falta cargar: ${pendingSensoryAxes.map((a) => a.label).join(', ')}. Es opcional, pero completar el perfil hace que la ficha del vino sea más precisa para quienes la consultan.`}
                </Alert>
              )}

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                {/* Gráfico Radar SVG (Izquierda) */}
                <div className="md:col-span-6 flex items-center justify-center">
                  <WineSensoryRadarChart attributes={sensoryAttributes} />
                </div>

                {/* Desglose de Atributos (Derecha) */}
                <div className="md:col-span-6 space-y-2">
                  {sensoryAttributes.map((attr) => {
                    const isEditingMode = isEditing || isNewMode;
                    const isPending = !isEditingMode && (attr.value == null || attr.source === 'None');
                    const tooltipText = attr.description ?? '';

                    const labelWithTooltip = (
                      <Tooltip title={tooltipText} arrow placement="top">
                        <span
                          tabIndex={0}
                          className="inline-flex items-center gap-1 cursor-help border-b border-dotted border-neutral-600/80 hover:border-rose-300/70 transition-colors focus:outline-none focus:text-rose-200"
                        >
                          <span>{attr.label}</span>
                          <Info className="w-3 h-3 text-neutral-500" aria-hidden="true" />
                        </span>
                      </Tooltip>
                    );

                    if (!isEditingMode) {
                      return (
                        <div key={attr.key} className="flex items-center justify-between text-xs font-mono text-neutral-300">
                          {labelWithTooltip}
                          <div className="flex items-center gap-2">
                            <div
                              className="w-24 h-1.5 rounded-full bg-neutral-800 overflow-hidden"
                              title={isPending ? 'Pendiente de cata' : undefined}
                            >
                              <div
                                className="h-full bg-gradient-to-r from-rose-900 to-rose-400 rounded-full transition-all duration-500"
                                style={{ width: isPending ? '0%' : `${(attr.value! / 5) * 100}%` }}
                              />
                            </div>
                            <span
                              className={`font-semibold w-7 text-right ${
                                isPending ? 'text-neutral-500' : 'text-neutral-200'
                              }`}
                              title={isPending ? 'Pendiente de cata' : undefined}
                            >
                              {isPending ? '—' : attr.value!.toFixed(1)}
                            </span>
                          </div>
                        </div>
                      );
                    }

                    const hasManual = activeVintageDraft.sensory?.[attr.key as SensoryAxisKey] != null;
                    const isUnloaded = attr.value == null;
                    const showCalculated =
                      (attr.key === 'body' ||
                        attr.key === 'tannins' ||
                        attr.key === 'acidity' ||
                        attr.key === 'fruit') &&
                      attr.calculatedValue != null;

                    return (
                      <div key={attr.key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono text-neutral-300">
                          <div className="flex items-center gap-2">
                            {labelWithTooltip}
                            {hasManual && (
                              <button
                                type="button"
                                onClick={() => handleSensoryReset(attr.key as SensoryAxisKey)}
                                className="text-[10px] text-neutral-400 hover:text-rose-400 underline cursor-pointer"
                              >
                                Restablecer
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-1 rounded-full bg-neutral-800 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-rose-900 to-rose-400 rounded-full"
                                style={{ width: isUnloaded ? '0%' : `${(attr.value! / 5) * 100}%` }}
                              />
                            </div>
                            <span
                              className={`font-semibold text-right whitespace-nowrap ${
                                isUnloaded ? 'text-neutral-500 text-[11px] min-w-[4.5rem]' : 'text-neutral-200 w-7'
                              }`}
                            >
                              {isUnloaded ? 'Sin cargar' : attr.value!.toFixed(1)}
                            </span>
                          </div>
                        </div>

                        <div className="pt-0.5 px-1">
                          <Slider
                            min={1}
                            max={5}
                            step={0.1}
                            size="small"
                            value={attr.value ?? 1}
                            onChange={(_, val) =>
                              handleSensoryChange(
                                attr.key as SensoryAxisKey,
                                Array.isArray(val) ? val[0] : val
                              )
                            }
                            aria-label={`Ajustar ${attr.label}`}
                            sx={{
                              color: isUnloaded ? 'rgba(163, 163, 163, 0.4)' : '#f43f5e',
                              py: 0.75,
                              '& .MuiSlider-rail': {
                                bgcolor: 'rgba(255, 255, 255, 0.14)',
                                opacity: 1,
                              },
                              '& .MuiSlider-thumb': {
                                width: 14,
                                height: 14,
                                opacity: isUnloaded ? 0.55 : 1,
                              },
                            }}
                          />
                        </div>

                        {showCalculated && (
                          <span className="text-[10px] text-neutral-400 font-mono block">
                            Calculado desde las uvas: {attr.calculatedValue!.toFixed(1).replace('.', ',')}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Maridajes Sugeridos (compacto debajo de Perfil Sensorial; oculto en lectura si no hay maridajes) */}
            {(isEditing || wine.pairings.length > 0) && (
              <div className={`space-y-3 pt-1${isEditing ? ' relative' : ''}`}>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium tracking-wider uppercase text-neutral-400 font-mono">
                  Maridajes Sugeridos
                </h2>
                <span className="text-[11px] font-mono text-neutral-500 uppercase">Armonías recomendadas</span>
              </div>

              {isEditing ? (
                /* Chips de Maridajes en Modo Edición con Panel Flotante Absoluto */
                <div className="space-y-3">
                  <div className={`flex flex-wrap gap-2${isEditing ? ' items-center' : ''}`}>
                    {draftPairings.map((p) => (
                      <span
                        key={p.id}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-neutral-900 border border-neutral-700 text-xs font-mono text-neutral-200"
                      >
                        <span>{p.name}</span>
                        <button
                          type="button"
                          onClick={() => handleRemovePairing(p.id)}
                          className="text-neutral-500 hover:text-rose-400 transition-colors"
                          aria-label={`Quitar maridaje ${p.name}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}

                    <button
                      type="button"
                      onClick={() => setIsPairingPanelOpen((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-dashed border-rose-500/60 text-xs font-mono text-rose-300 hover:bg-rose-950/40 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar</span>
                    </button>
                  </div>

                  {/* Panel Flotante de Catálogo de Maridajes */}
                  {isPairingPanelOpen && (
                    <div className="absolute left-0 top-full mt-2 z-40 w-full sm:w-96 bg-[#121015] border border-neutral-700 rounded-lg p-4 shadow-2xl space-y-3 animate-in fade-in zoom-in-95">
                      <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
                        <span className="text-xs font-mono uppercase tracking-wider text-neutral-300 font-semibold">
                          Catálogo de Maridajes
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsPairingPanelOpen(false)}
                          className="text-neutral-500 hover:text-white"
                          aria-label="Cerrar catálogo"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-2.5" />
                          <input
                            type="text"
                            value={pairingSearch}
                            onChange={(e) => setPairingSearch(e.target.value)}
                            placeholder="Buscar plato o ingrediente..."
                            className="w-full bg-neutral-900 border border-neutral-700 rounded pl-8 pr-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-rose-500"
                          />
                        </div>

                        <select
                          value={pairingCategoryFilter}
                          onChange={(e) => setPairingCategoryFilter(e.target.value)}
                          className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1.5 text-xs text-neutral-300 focus:outline-none focus:border-rose-500 cursor-pointer"
                        >
                          <option value="all">Todas</option>
                          <option value="Meat">Carnes</option>
                          <option value="Fish">Pescados</option>
                          <option value="Cheese">Quesos</option>
                          <option value="Pasta">Pastas</option>
                          <option value="Vegetarian">Vegetarianos</option>
                          <option value="Dessert">Postres</option>
                        </select>
                      </div>

                      <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                        {filteredPairingsCatalog.length > 0 ? (
                          filteredPairingsCatalog.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => handleAddPairing(p)}
                              className="w-full text-left px-3 py-2 rounded bg-neutral-900/60 hover:bg-rose-950/40 border border-neutral-800/80 hover:border-rose-800/60 text-xs font-mono text-neutral-200 flex items-center justify-between group transition-colors"
                            >
                              <span>{p.name}</span>
                              <Plus className="w-3.5 h-3.5 text-neutral-500 group-hover:text-rose-300" />
                            </button>
                          ))
                        ) : (
                          <p className="text-center py-4 text-xs font-mono text-neutral-500">
                            No se encontraron maridajes en el catálogo.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Grilla Compacta en Modo Lectura */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {wine.pairings.map((p, idx) => (
                    <div
                      key={p.id}
                      className="group rounded-lg bg-neutral-900/40 border border-neutral-800/80 p-3 flex items-start gap-3 hover:border-rose-900/60 hover:bg-neutral-900/70 transition-all cursor-default"
                    >
                      <div className="w-8 h-8 rounded-sm bg-neutral-800/80 border border-neutral-700/60 flex items-center justify-center shrink-0 group-hover:border-rose-300/40 transition-colors mt-0.5">
                        {getPairingIcon(p.icon)}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-serif text-sm text-neutral-100 font-semibold tracking-tight group-hover:text-amber-200 transition-colors truncate">
                            {p.name}
                          </h4>
                          <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider shrink-0">
                            0{idx + 1}
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-400 font-sans mt-0.5 leading-snug line-clamp-2">
                          Afinidad enológica con la acidez y estructura tánica de esta añada.
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              </div>
            )}

            {/* Barra de Acciones en el flujo del formulario en modo lectura/edición (debajo de Maridajes sugeridos) */}
            {ownerMode && isRealWine && !isNewMode && (
              <div className="space-y-3">
                <WineEditBar
                  isEditing={isEditing}
                  isSaving={isSaving}
                  hasChanges={hasChanges}
                  onStartEdit={handleStartEdit}
                  onCancelEdit={handleCancelEdit}
                  onSaveEdit={handleSaveEdit}
                  isNewMode={false}
                />

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setIsDeleteWineOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-900/60 bg-rose-950/40 text-rose-300 hover:bg-rose-900/60 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Eliminar vino</span>
                  </button>
                </div>
              </div>
            )}

          </section>
        </div>

        {/* 2. SECCIÓN ANCHO COMPLETO: Descripción & Terruño */}
        <section className="border-t border-neutral-800/80 pt-10 mt-10 space-y-3">
          <h2 className="text-sm font-medium tracking-wider uppercase text-neutral-400 font-mono">
            Descripción & Terruño
          </h2>
          {isEditing ? (
            <textarea
              rows={4}
              value={draftDescription}
              onChange={(e) => setDraftDescription(e.target.value)}
              placeholder="Describí las características de la etiqueta, su elaboración y terruño..."
              className="w-full text-base text-neutral-300 leading-relaxed font-sans font-light bg-neutral-900/60 border border-neutral-700 rounded p-3 focus:border-rose-500 focus:outline-none"
              aria-label="Descripción del vino"
            />
          ) : (
            <p className="text-base text-neutral-300 leading-relaxed font-sans font-light max-w-5xl">
              {wine.description}
            </p>
          )}
        </section>

        {/* Barra de Publicación al final del formulario en modo alta (/bodega/vinos/nuevo) */}
        {isNewMode && (
          <div className="pt-4">
            <WineEditBar
              isEditing={isEditing}
              isSaving={isSaving}
              hasChanges={hasChanges}
              onStartEdit={handleStartEdit}
              onCancelEdit={handleCancelEdit}
              onSaveEdit={handleSaveEdit}
              isNewMode={true}
              onPublish={() => {
                if (onPublishNewWine) {
                  return onPublishNewWine({
                    wine: {
                      ...wine,
                      name: draftName,
                      type: draftType,
                      description: draftDescription,
                    },
                    firstVintage: activeVintageDraft,
                    pairings: draftPairings,
                  });
                }
                return handlePublish();
              }}
            />
          </div>
        )}

        {/* 3. SECCIÓN ANCHO COMPLETO: Reseñas de la Comunidad (2 Columnas Equilibradas) */}
        {!isNewMode && (
        <section id="reviews-editorial-section" className="border-t border-neutral-800/80 pt-12 mt-10 w-full">
          <Typography
            component="h2"
            sx={{
              fontFamily: 'serif',
              fontSize: { xs: '1.25rem', sm: '1.5rem' },
              fontWeight: 600,
              color: '#f5f5f5',
              letterSpacing: '-0.01em',
              mb: 3,
            }}
          >
            Reseñas de la comunidad
          </Typography>

          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* COLUMNA IZQUIERDA (lg:col-span-5): Resumen + Tu opinión / Calificar */}
            <div className="lg:col-span-5 space-y-6">
              {/* Resumen de Opiniones */}
              <div className="space-y-4">
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Typography
                    component="span"
                    sx={{
                      fontFamily: 'serif',
                      fontSize: { xs: '2.5rem', sm: '3rem' },
                      fontWeight: 700,
                      lineHeight: 1,
                      color: '#f5f5f5',
                    }}
                  >
                    {averageRating ? formatRating(parseFloat(averageRating)) : '—'}
                  </Typography>
                  <Stack spacing={0.25}>
                    <Rating
                      value={averageRating ? parseFloat(averageRating) : 0}
                      precision={0.5}
                      readOnly
                      size="small"
                      sx={{
                        color: '#fbbf24',
                        '& .MuiRating-iconEmpty': { color: 'rgba(255,255,255,0.16)' },
                      }}
                    />
                    <Typography
                      component="span"
                      sx={{ fontFamily: 'monospace', fontSize: '0.75rem', color: '#a3a3a3' }}
                    >
                      {reviews.length} {reviews.length === 1 ? 'opinión' : 'opiniones'}
                    </Typography>
                  </Stack>
                </Stack>

                {/* 5 barras de distribución ocupando el ancho de la columna */}
                <Stack spacing={0.75} sx={{ width: '100%' }}>
                  {ratingDistribution.map(({ star, count, percentage }) => {
                    const isActive = starFilter === String(star);
                    return (
                      <Box
                        key={star}
                        component="button"
                        type="button"
                        onClick={() => {
                          setStarFilter((prev) =>
                            prev === String(star) ? 'all' : (String(star) as '5' | '4' | '3' | '2' | '1')
                          );
                          setCurrentPage(1);
                        }}
                        aria-label={`Filtrar por ${star} estrellas (${count} opiniones)`}
                        sx={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1.5,
                          py: 0.25,
                          px: 0.75,
                          borderRadius: '4px',
                          border: 'none',
                          bgcolor: isActive ? 'rgba(114, 47, 55, 0.25)' : 'transparent',
                          color: isActive ? '#fcd34d' : '#a3a3a3',
                          cursor: 'pointer',
                          transition: 'background-color 150ms ease',
                          '&:hover': {
                            bgcolor: isActive ? 'rgba(114, 47, 55, 0.35)' : 'rgba(255, 255, 255, 0.04)',
                            color: '#e5e5e5',
                          },
                        }}
                      >
                        <Typography
                          component="span"
                          sx={{ width: 14, textAlign: 'right', fontFamily: 'monospace', fontSize: '0.75rem', fontWeight: 600 }}
                        >
                          {star}
                        </Typography>
                        <LinearProgress
                          variant="determinate"
                          value={percentage}
                          sx={{
                            flex: 1,
                            height: 6,
                            borderRadius: '3px',
                            bgcolor: 'rgba(255, 255, 255, 0.08)',
                            '& .MuiLinearProgress-bar': {
                              borderRadius: '3px',
                              bgcolor: isActive ? '#fcd34d' : '#fbbf24',
                            },
                          }}
                        />
                        <Typography
                          component="span"
                          sx={{ width: 28, textAlign: 'right', fontFamily: 'monospace', fontSize: '0.7rem', color: '#737373' }}
                        >
                          {count}
                        </Typography>
                      </Box>
                    );
                  })}
                </Stack>
              </div>

              {/* Calificación rápida inline / Tu opinión con fondo sutil bg-white/[0.02] */}
              {canReview && !isNewMode && (
                <div className="bg-white/[0.02] rounded-md p-4">
                  {existingReview && !isReviewFormOpen ? (
                    <Box>
                      <Stack
                        direction="row"
                        spacing={1.5}
                        sx={{
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                        }}
                      >
                        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
                          <Avatar
                            sx={{
                              width: 32,
                              height: 32,
                              bgcolor: '#722f37',
                              color: '#fce7f3',
                              fontSize: '0.8rem',
                              fontFamily: 'serif',
                              fontWeight: 700,
                            }}
                          >
                            {(user?.username || existingReview.userName || 'T').charAt(0).toUpperCase()}
                          </Avatar>
                          <Box sx={{ minWidth: 0 }}>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                              <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, color: '#f5f5f5' }}>
                                Tu opinión
                              </Typography>
                              <Typography sx={{ fontSize: '0.7rem', fontFamily: 'monospace', color: '#a3a3a3' }}>
                                · Cosecha {activeVintage.year}
                              </Typography>
                            </Stack>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.25 }}>
                              <Rating
                                value={existingReview.rating}
                                precision={0.5}
                                readOnly
                                size="small"
                                sx={{
                                  color: '#fbbf24',
                                  '& .MuiRating-iconEmpty': { color: 'rgba(255,255,255,0.16)' },
                                }}
                              />
                              <Typography sx={{ fontSize: '0.75rem', fontFamily: 'monospace', fontWeight: 600, color: '#fcd34d' }}>
                                {formatRating(existingReview.rating)}
                              </Typography>
                            </Stack>
                          </Box>
                        </Stack>

                        <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                          <Button
                            size="small"
                            variant="text"
                            startIcon={<Edit3 className="w-3.5 h-3.5" />}
                            onClick={() => {
                              setNewReviewRating(existingReview.rating);
                              setNewReviewComment(existingReview.comment || '');
                              setIsReviewFormOpen(true);
                            }}
                            sx={{
                              borderRadius: '4px',
                              color: '#d4d4d4',
                              fontSize: '0.72rem',
                              fontFamily: 'monospace',
                              textTransform: 'none',
                              px: 1,
                              minWidth: 'auto',
                              '&:hover': { color: '#ffffff', bgcolor: 'rgba(255,255,255,0.06)' },
                            }}
                          >
                            Editar opinión
                          </Button>
                          <Button
                            size="small"
                            variant="text"
                            disabled={isDeletingReview}
                            aria-label="Eliminar opinión"
                            startIcon={<Trash2 className="w-3.5 h-3.5" />}
                            onClick={handleDeleteMyReview}
                            sx={{
                              borderRadius: '4px',
                              color: '#fda4af',
                              fontSize: '0.72rem',
                              fontFamily: 'monospace',
                              textTransform: 'none',
                              px: 1,
                              minWidth: 'auto',
                              '&:hover': { bgcolor: 'rgba(136, 19, 55, 0.22)' },
                            }}
                          >
                            Eliminar
                          </Button>
                        </Stack>
                      </Stack>

                      {existingReview.comment && (
                        <Typography sx={{ mt: 1.5, fontSize: '0.875rem', color: '#d4d4d4', lineHeight: 1.6 }}>
                          {existingReview.comment}
                        </Typography>
                      )}
                    </Box>
                  ) : (
                    <Box component="form" onSubmit={handleSubmitReview}>
                      <Stack spacing={1.5}>
                        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                          <Avatar
                            sx={{
                              width: 32,
                              height: 32,
                              bgcolor: '#722f37',
                              color: '#fce7f3',
                              fontSize: '0.8rem',
                              fontFamily: 'serif',
                              fontWeight: 700,
                            }}
                          >
                            {(user?.username || 'S').charAt(0).toUpperCase()}
                          </Avatar>
                          <Box>
                            <Typography sx={{ fontSize: '0.875rem', fontWeight: 500, color: '#e5e5e5' }}>
                              {user?.username || 'Miembro Sommelier'}
                            </Typography>
                            <Typography sx={{ fontSize: '0.72rem', fontFamily: 'monospace', color: '#a3a3a3' }}>
                              {existingReview
                                ? `Editando tu opinión · Cosecha ${activeVintage.year}`
                                : `Calificá esta cosecha (${activeVintage.year})`}
                            </Typography>
                          </Box>
                        </Stack>

                        <Rating
                          name="inline-review-rating"
                          value={newReviewRating > 0 ? newReviewRating : null}
                          precision={0.5}
                          size="large"
                          getLabelText={(value) =>
                            `Calificar con ${value} ${value === 1 ? 'estrella' : 'estrellas'}`
                          }
                          onChange={(_, val) => {
                            if (val !== null) {
                              setNewReviewRating(Math.max(1, val));
                            }
                          }}
                          sx={{
                            color: '#fbbf24',
                            '& .MuiRating-iconEmpty': { color: 'rgba(255,255,255,0.22)' },
                          }}
                        />
                      </Stack>

                      {(newReviewRating >= 1 || isReviewFormOpen) && (
                        <Stack spacing={1.5} sx={{ mt: 2 }}>
                          <TextField
                            id="review-comment"
                            multiline
                            rows={2}
                            fullWidth
                            size="small"
                            value={newReviewComment}
                            onChange={(e) => setNewReviewComment(e.target.value)}
                            placeholder="Compartí tus notas o experiencia (opcional)..."
                            sx={{
                              '& .MuiOutlinedInput-root': {
                                bgcolor: 'rgba(0,0,0,0.25)',
                                color: '#e5e5e5',
                                fontSize: '0.85rem',
                                borderRadius: '4px',
                                '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' },
                                '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.25)' },
                                '&.Mui-focused fieldset': { borderColor: '#be123c' },
                              },
                            }}
                          />
                          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                            <Button
                              type="button"
                              size="small"
                              variant="text"
                              onClick={() => {
                                setIsReviewFormOpen(false);
                                if (!existingReview) {
                                  setNewReviewRating(0);
                                  setNewReviewComment('');
                                }
                              }}
                              sx={{
                                borderRadius: '4px',
                                color: '#a3a3a3',
                                fontFamily: 'monospace',
                                fontSize: '0.75rem',
                                textTransform: 'none',
                                '&:hover': { color: '#ffffff', bgcolor: 'rgba(255,255,255,0.04)' },
                              }}
                            >
                              Cancelar
                            </Button>
                            <Button
                              type="submit"
                              size="small"
                              variant="contained"
                              disabled={newReviewRating < 1}
                              startIcon={<Send className="w-3.5 h-3.5" />}
                              sx={{
                                borderRadius: '4px',
                                bgcolor: '#722f37',
                                color: '#fff1f2',
                                fontFamily: 'monospace',
                                fontSize: '0.75rem',
                                textTransform: 'uppercase',
                                letterSpacing: '0.06em',
                                boxShadow: 'none',
                                '&:hover': { bgcolor: '#881337', boxShadow: 'none' },
                              }}
                            >
                              {existingReview ? 'Guardar cambios' : 'Publicar'}
                            </Button>
                          </Stack>
                        </Stack>
                      )}
                    </Box>
                  )}
                </div>
              )}
            </div>

            {/* COLUMNA DERECHA (lg:col-span-7): Filtros + Ordenamiento + Feed de Opiniones */}
            <div className="lg:col-span-7 space-y-5 w-full">
              {/* Barra de Filtros (píldoras suaves) y Ordenamiento al extremo derecho */}
              <div className="flex flex-wrap justify-between items-center gap-3">
                <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
                  {(
                    [
                      { id: 'all', label: 'Todas' },
                      { id: '5', label: '5 ★' },
                      { id: '4', label: '4 ★' },
                      { id: '3', label: '3 ★' },
                      { id: '2', label: '2 ★' },
                      { id: '1', label: '1 ★' },
                    ] as const
                  ).map((tab) => {
                    const active = starFilter === tab.id;
                    return (
                      <Chip
                        key={tab.id}
                        label={tab.label}
                        size="small"
                        clickable
                        onClick={() => {
                          setStarFilter(tab.id);
                          setCurrentPage(1);
                        }}
                        sx={{
                          borderRadius: '9999px',
                          border: 'none',
                          fontFamily: 'monospace',
                          fontSize: '0.75rem',
                          bgcolor: active ? 'rgba(114, 47, 55, 0.55)' : 'rgba(255, 255, 255, 0.05)',
                          color: active ? '#ffffff' : '#a3a3a3',
                          '&:hover': {
                            bgcolor: active ? 'rgba(114, 47, 55, 0.7)' : 'rgba(255, 255, 255, 0.1)',
                            color: '#ffffff',
                          },
                        }}
                      />
                    );
                  })}
                </Stack>

                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography
                    component="label"
                    htmlFor="review-sort-select"
                    sx={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#737373' }}
                  >
                    Ordenar por:
                  </Typography>
                  <Select
                    id="review-sort-select"
                    size="small"
                    variant="standard"
                    disableUnderline
                    value={reviewSort}
                    onChange={(e) => {
                      setReviewSort(e.target.value as 'newest' | 'highest' | 'lowest');
                      setCurrentPage(1);
                    }}
                    MenuProps={{
                      slotProps: {
                        paper: {
                          sx: {
                            bgcolor: '#141418',
                            border: '1px solid rgba(255,255,255,0.12)',
                            color: '#e5e5e5',
                          },
                        },
                      },
                    }}
                    sx={{
                      fontFamily: 'monospace',
                      fontSize: '0.75rem',
                      color: '#e5e5e5',
                      bgcolor: 'rgba(255,255,255,0.05)',
                      borderRadius: '4px',
                      px: 1.25,
                      py: 0.25,
                      '& .MuiSelect-icon': { color: '#a3a3a3' },
                    }}
                  >
                    <MenuItem value="newest" sx={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>
                      Más recientes
                    </MenuItem>
                    <MenuItem value="highest" sx={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>
                      Calificación más alta
                    </MenuItem>
                    <MenuItem value="lowest" sx={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>
                      Calificación más baja
                    </MenuItem>
                  </Select>
                </Stack>
              </div>

              {/* Feed de reseñas a ancho completo con única línea sutil entre reseñas */}
              <Box className="w-full">
                {displayedReviews.length > 0 ? (
                  displayedReviews.map((rev, idx) => (
                    <Box key={rev.id}>
                      <Box component="article" sx={{ py: 2.5 }}>
                        <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                            <Avatar
                              sx={{
                                width: 32,
                                height: 32,
                                bgcolor: 'rgba(255,255,255,0.08)',
                                border: '1px solid rgba(255,255,255,0.12)',
                                color: '#e5e5e5',
                                fontSize: '0.8rem',
                                fontFamily: 'serif',
                                fontWeight: 600,
                              }}
                            >
                              {rev.userName.charAt(0).toUpperCase()}
                            </Avatar>
                            <Box>
                              <Typography sx={{ fontSize: '0.875rem', fontWeight: 500, color: '#e5e5e5' }}>
                                {rev.userName}
                              </Typography>
                              <Typography sx={{ fontSize: '0.72rem', fontFamily: 'monospace', color: '#737373' }}>
                                {rev.createdAt} · Cosecha {rev.vintageYear}
                              </Typography>
                            </Box>
                          </Stack>

                          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                            <Rating
                              value={rev.rating}
                              precision={0.5}
                              readOnly
                              size="small"
                              sx={{
                                color: '#fbbf24',
                                '& .MuiRating-iconEmpty': { color: 'rgba(255,255,255,0.16)' },
                              }}
                            />
                            <Typography sx={{ fontFamily: 'monospace', fontSize: '0.75rem', fontWeight: 600, color: '#e5e5e5' }}>
                              {rev.rating.toFixed(1)}
                            </Typography>
                          </Stack>
                        </Stack>

                        {rev.comment && (
                          <Typography sx={{ mt: 1.5, fontSize: '0.875rem', color: '#d4d4d4', lineHeight: 1.65 }}>
                            {rev.comment}
                          </Typography>
                        )}
                      </Box>
                      {idx < displayedReviews.length - 1 && (
                        <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.05)' }} />
                      )}
                    </Box>
                  ))
                ) : (
                  <Typography
                    sx={{
                      py: 5,
                      textAlign: 'center',
                      fontFamily: 'monospace',
                      fontSize: '0.75rem',
                      color: '#737373',
                    }}
                  >
                    No hay reseñas registradas para el filtro seleccionado.
                  </Typography>
                )}
              </Box>

              {/* Paginación */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-white/5 text-xs font-mono">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    disabled={currentPage === 1}
                    className={`transition-colors cursor-pointer ${
                      currentPage === 1
                        ? 'text-neutral-700 cursor-not-allowed'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    ← Anterior
                  </button>
                  <div className="flex items-center gap-2">
                    {Array.from({ length: totalPages }, (_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentPage(idx + 1)}
                        className={`w-7 h-7 flex items-center justify-center transition-colors cursor-pointer rounded-sm ${
                          currentPage === idx + 1
                            ? 'bg-rose-900/60 border border-rose-700/60 text-white font-bold'
                            : 'text-neutral-500 hover:text-white'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className={`transition-colors cursor-pointer rounded-sm px-2 py-1 ${
                      currentPage === totalPages
                        ? 'text-neutral-700 cursor-not-allowed'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    Siguiente →
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
        )}

        {/* Modal de resolución de etiqueta existente o nueva variedad */}
        {confirmAddVintage && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-add-vintage-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
          >
            <div className="relative w-full max-w-2xl rounded-2xl border border-neutral-800 bg-[#121216] p-6 sm:p-7 shadow-2xl shadow-black/90 animate-in zoom-in-95 duration-150 text-neutral-200">
              <button
                type="button"
                onClick={() => setConfirmAddVintage(null)}
                disabled={isAddingVintage || isSaving}
                className="absolute top-5 right-5 text-neutral-400 hover:text-white p-1.5 rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer disabled:opacity-50"
                aria-label="Cerrar modal"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-rose-800/50 bg-rose-950/40 text-rose-300">
                  <AlertCircle className="h-6 w-6" />
                </div>

                <div className="flex-1 min-w-0 pr-6">
                  <h2
                    id="confirm-add-vintage-title"
                    className="text-xl font-serif font-semibold text-zinc-100 tracking-tight"
                  >
                    Etiqueta existente
                  </h2>
                  <p className="mt-2 text-sm text-neutral-400 font-sans leading-relaxed">
                    Ya tenés «{confirmAddVintage.name}» en tu catálogo. ¿Querés agregar la cosecha {confirmAddVintage.year} a ese vino?
                  </p>

                  {/* Listado de cosechas existentes */}
                  {confirmAddVintage.existingVintages && confirmAddVintage.existingVintages.length > 0 && (
                    <div className="mt-4 rounded-xl border border-neutral-800 bg-[#0e0e11] p-3.5">
                      <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider block mb-2">
                        Cosechas registradas en tu bodega:
                      </span>
                      <ul className="space-y-1.5 text-xs font-mono text-neutral-300">
                        {confirmAddVintage.existingVintages.map((v, i) => (
                          <li
                            key={`${v.year ?? 'sa'}-${v.mainGrapeId ?? i}`}
                            className="flex items-center gap-2"
                          >
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-400/80" />
                            <span>
                              {v.year != null ? v.year : 'S/A'} · {v.mainGrapeName || 'Variedad no especificada'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Sugerencia según variedad */}
                  {isDifferentVariety && (
                    <div className="mt-3 flex items-center gap-2 text-xs font-mono text-rose-200 bg-rose-950/30 border border-rose-800/40 rounded-lg px-3 py-2">
                      <Sparkles className="w-4 h-4 shrink-0 text-amber-300" />
                      <span>Parece una variedad distinta</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Botones de acción del mismo tamaño con la estética de la ficha de vino */}
              <div className="mt-6 pt-5 border-t border-neutral-800/80 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmAddVintage(null)}
                  disabled={isAddingVintage || isSaving}
                  className="h-11 px-4 rounded-xl border border-neutral-800 bg-neutral-900/60 hover:bg-neutral-800/80 text-neutral-300 hover:text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center text-center"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmAddVintage()}
                  disabled={isAddingVintage || isSaving}
                  className="h-11 px-4 rounded-xl border border-dashed border-rose-500/60 text-rose-300 hover:bg-rose-950/40 hover:text-rose-200 bg-rose-950/20 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 text-center"
                >
                  {isAddingVintage ? (
                    <Loader2 className="w-4 h-4 animate-spin text-rose-300" />
                  ) : (
                    <Plus className="w-3.5 h-3.5 text-rose-300" />
                  )}
                  <span>Agregar cosecha</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCreateNewLabel()}
                  disabled={isAddingVintage || isSaving}
                  className="h-11 px-4 rounded-xl bg-[#6e1a24] hover:bg-[#85222e] text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-black/40 border border-rose-500/30 hover:scale-[1.01] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-center"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-amber-300" />
                  )}
                  <span>Crear etiqueta nueva</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Cava para Vino Real */}
        {isRealWine && (
          <QuickAddBottleModal
            isOpen={isCellarModalOpen}
            initialName={cellarInitialName}
            initialWine={cellarActiveWine}
            showToast={(msg) => showToast(msg)}
            onClose={closeQuickAdd}
            onAddBottle={async (payload) => {
              if (outletCtx?.refreshStock) {
                await outletCtx.refreshStock();
              } else if (outletCtx?.setStockCount) {
                outletCtx.setStockCount((prev) => prev + payload.units);
              }
              showToast(
                `¡"${payload.name} (${payload.vintage})" guardado en tu Cava!`,
                'Ver en mi Cava',
                '/cava'
              );
            }}
          />
        )}

        {/* Confirmación al publicar con datos incompletos (solo en alta) */}
        {isIncompleteDataDialogOpen && (
          <Dialog
            open={isIncompleteDataDialogOpen}
            onClose={() => setIsIncompleteDataDialogOpen(false)}
            aria-labelledby="incomplete-data-dialog-title"
            slotProps={{
              transition: { timeout: 0 },
              paper: {
                sx: {
                  bgcolor: '#121216',
                  color: '#e5e5e5',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 3,
                },
              },
            }}
          >
            <DialogTitle id="incomplete-data-dialog-title" sx={{ fontFamily: 'serif', fontWeight: 600 }}>
              Datos incompletos
            </DialogTitle>
            <DialogContent>
              <Typography sx={{ fontSize: '0.875rem', color: '#d4d4d4', lineHeight: 1.6 }}>
                {`Todavía falta cargar: ${missingWineData.map((d) => d.label).join(', ')}. Podés completarlos ahora o publicar igual y seguir después: el vino va a quedar marcado como incompleto en tu catálogo.`}
              </Typography>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
              <Button
                variant="outlined"
                onClick={() => {
                  setIsIncompleteDataDialogOpen(false);
                  const hasPendingSensory = missingWineData.some(
                    (d) => d.key === 'oak' || d.key === 'persistence'
                  );
                  if (hasPendingSensory) {
                    setShowSensoryPendingAlert(true);
                    sensorySectionRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
                  }
                }}
                sx={{ color: '#e5e5e5', borderColor: 'rgba(255,255,255,0.2)' }}
              >
                Completar ahora
              </Button>
              <Button
                variant="contained"
                onClick={() => {
                  setIsIncompleteDataDialogOpen(false);
                  void handlePublish({ skipIncompleteDataCheck: true });
                }}
                sx={{ bgcolor: '#6e1a24', '&:hover': { bgcolor: '#85222e' } }}
              >
                Publicar igual
              </Button>
            </DialogActions>
          </Dialog>
        )}

        {/* Modales de Confirmación de Eliminación (ownerMode) */}
        {ownerMode && isRealWine && !isNewMode && (
          <>
            <ConfirmDialog
              open={isDeleteWineOpen}
              title="¿Eliminar vino?"
              message={`¿Estás seguro de que deseás eliminar el vino "${wine.name}"? Esta acción borrará la etiqueta y todas sus añadas asociadas. Si tiene reseñas, marcas o cava no se podrá eliminar.`}
              confirmLabel="Eliminar"
              tone="danger"
              isLoading={isDeletingWine}
              onConfirm={() => void handleConfirmDeleteWine()}
              onCancel={() => {
                if (!isDeletingWine) setIsDeleteWineOpen(false);
              }}
            />

            <ConfirmDialog
              open={isDeleteVintageOpen}
              title="¿Eliminar añada?"
              message={`¿Estás seguro de que deseás eliminar la añada ${activeVintage.year} de "${wine.name}"? Si tiene reseñas o está guardada en cavas no se podrá eliminar.`}
              confirmLabel="Eliminar"
              tone="danger"
              isLoading={isDeletingVintage}
              onConfirm={() => void handleConfirmDeleteVintage()}
              onCancel={() => {
                if (!isDeletingVintage) setIsDeleteVintageOpen(false);
              }}
            />

            <ConfirmDialog
              open={isDetachVintageOpen}
              title="¿Desvincular cosecha de tu vino?"
              message={`La añada ${activeVintage.year || ''} de "${wine.name}" se separará como un vino comunitario independiente. Tu etiqueta oficial quedará limpia y los usuarios conservarán sus botellas y reseñas intactas.`}
              confirmLabel="Desvincular"
              tone="default"
              isLoading={isDetachingVintage}
              onConfirm={() => void handleConfirmDetachVintage()}
              onCancel={() => {
                if (!isDetachingVintage) setIsDetachVintageOpen(false);
              }}
            />
          </>
        )}

        {/* Notificación Toast Flotante */}
        {toast && (
          <aside
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 bg-neutral-900/90 backdrop-blur-md border border-neutral-800 text-white text-xs px-5 py-3.5 shadow-2xl flex items-center gap-3 font-mono rounded-sm animate-in slide-in-from-bottom-5 duration-200"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toast.message}</span>
            {toast.actionLabel && toast.actionTo && (
              <Link
                to={toast.actionTo}
                className="ml-2 text-[#ffb2b8] hover:text-white underline font-semibold transition-colors"
              >
                {toast.actionLabel} &rarr;
              </Link>
            )}
          </aside>
        )}
      </div>
    </main>
  );
}
