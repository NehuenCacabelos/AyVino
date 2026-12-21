import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import CloseIcon from '@mui/icons-material/Close';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import RemoveIcon from '@mui/icons-material/Remove';
import StarIcon from '@mui/icons-material/Star';
import WineBarIcon from '@mui/icons-material/WineBar';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormHelperText,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Rating,
  Select,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { apiClient } from '../../../services/apiClient';
import { createReview } from '../../wines/api/reviewsApi';
import type { BottleKind, DashboardWine } from '../../../types/wine';
import type { GrapeResponseDto } from '../../winery/types';
import { fetchGrapesCatalogOnce, filterGrapesForWineType, isGrapeCompatibleWithWineType } from '../api/grapesCatalogCache';
import { getWineTypeLabel } from '../../admin/utils/wineTypeLabels';
import type { QuickAddBottlePayload } from '../types';
import { resizeImageToMax } from '../utils/imageResize';

interface MatchedWineData {
  id: number;
  name: string;
  wineryNameText?: string;
  wineryId?: number | null;
  wineType: string;
  sourceType: string;
  averageRating?: number | null;
  reviewCount: number;
  existingYears: number[];
}

interface CatalogSearchItem {
  id: number;
  name: string;
  wineryId?: number | null;
  wineryName?: string | null;
  wineryNameText?: string | null;
  wineType?: string | null;
  grapeName?: string | null;
  regionName?: string | null;
  stateName?: string | null;
  vintage?: number | null;
  defaultVintageYear?: number | null;
}

function resolveSearchItemVintage(item: CatalogSearchItem): number | null {
  return item.vintage ?? item.defaultVintageYear ?? null;
}

interface WinerySuggestItem {
  id: number;
  name: string;
}

interface CellarItemQuickAddResponse {
  wineVintageId: number;
  wineId: number;
  name: string;
  wineType: string;
  year?: number | null;
  quantity: number;
}

const WINE_TYPES: Array<{ value: string; label: string; defaultBottle: BottleKind }> = [
  { value: 'Red', label: 'Tinto', defaultBottle: 'red-burgundy' },
  { value: 'White', label: 'Blanco', defaultBottle: 'white' },
  { value: 'Rose', label: 'Rosado', defaultBottle: 'red-burgundy' },
  { value: 'Sparkling', label: 'Espumante', defaultBottle: 'sparkling' },
  { value: 'Orange', label: 'Naranjo', defaultBottle: 'white' },
];

export type QuickAddModalMode = 'cava' | 'catalog';

export interface QuickAddBottleModalProps {
  isOpen: boolean;
  mode?: QuickAddModalMode;
  onClose: () => void;
  onAddBottle?: (bottle: QuickAddBottlePayload) => Promise<void> | void;
  initialName?: string;
  initialWine?: DashboardWine | null;
  showToast?: (message: string) => void;
}

export default function QuickAddBottleModal({
  isOpen,
  mode = 'cava',
  onClose,
  onAddBottle,
  initialName,
  initialWine,
  showToast,
}: QuickAddBottleModalProps) {
  const isCatalogMode = mode === 'catalog';

  const [name, setName] = useState(initialWine?.name || initialName || '');
  const [winery, setWinery] = useState(initialWine?.winery || '');
  const [region, setRegion] = useState(initialWine?.region || 'Mendoza, Argentina');
  const [selectedWineType, setSelectedWineType] = useState<string>('Red');
  const [selectedGrapeId, setSelectedGrapeId] = useState<number | null>(1);
  const [selectedGrapeName, setSelectedGrapeName] = useState<string>(initialWine?.varietal || 'Malbec');
  const [vintage, setVintage] = useState<number>(
    initialWine?.vintage ? Number(initialWine.vintage) || 2021 : new Date().getFullYear() - 3,
  );
  const [saveToCellar, setSaveToCellar] = useState<boolean>(!isCatalogMode);
  const [units, setUnits] = useState<number>(1);
  const [bottleKind, setBottleKind] = useState<BottleKind>(initialWine?.bottle || 'red-burgundy');

  const [matchedWineId, setMatchedWineId] = useState<number | null>(
    initialWine?.id ? parseInt(initialWine.id, 10) : null,
  );
  const [isLocked, setIsLocked] = useState<boolean>(Boolean(initialWine?.id));
  const [showReviewSection, setShowReviewSection] = useState<boolean>(false);
  const [optionalRating, setOptionalRating] = useState<number | null>(null);
  const [optionalComment, setOptionalComment] = useState<string>('');

  // Sync mode default when opening
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen && !prevIsOpen) {
    setPrevIsOpen(true);
    setSaveToCellar(!isCatalogMode);
    if (!initialWine) {
      setName(initialName || '');
    }
  } else if (!isOpen && prevIsOpen) {
    setPrevIsOpen(false);
  }

  // Render-time prop sync for initialWine
  const [prevInitialWine, setPrevInitialWine] = useState(initialWine);
  if (isOpen && initialWine !== prevInitialWine) {
    setPrevInitialWine(initialWine);
    if (initialWine) {
      setName(initialWine.name);
      setWinery(initialWine.winery || '');
      setRegion(initialWine.region || 'Mendoza, Argentina');
      setSelectedGrapeName(initialWine.varietal || '');
      setVintage(Number(initialWine.vintage) || new Date().getFullYear() - 3);
      setBottleKind(initialWine.bottle || 'red-burgundy');
      const parsedId = initialWine.id ? parseInt(initialWine.id, 10) : null;
      setMatchedWineId(parsedId);
      setIsLocked(Boolean(parsedId));
      setShowReviewSection(false);
      setOptionalRating(null);
      setOptionalComment('');
    }
  }

  // Render-time prop sync for initialName
  const [prevInitialName, setPrevInitialName] = useState(initialName);
  if (isOpen && !initialWine && initialName !== prevInitialName) {
    setPrevInitialName(initialName);
    setName(initialName || '');
  }

  const [suggestions, setSuggestions] = useState<CatalogSearchItem[]>([]);
  const [isSearchingSuggestions, setIsSearchingSuggestions] = useState(false);

  const [winerySuggestions, setWinerySuggestions] = useState<WinerySuggestItem[]>([]);
  const [isSearchingWineries, setIsSearchingWineries] = useState(false);

  const [grapesCatalog, setGrapesCatalog] = useState<GrapeResponseDto[]>([]);
  const [existingYears, setExistingYears] = useState<number[]>([]);
  const [isLoadingYears, setIsLoadingYears] = useState(false);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [isResizingImage, setIsResizingImage] = useState(false);

  const [isChecking, setIsChecking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const [matchedCandidate, setMatchedCandidate] = useState<MatchedWineData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const effectiveSaveToCellar = !isCatalogMode || saveToCellar || isLocked;

  useEffect(() => {
    if (!isOpen) return;
    fetchGrapesCatalogOnce().then((list) => {
      setGrapesCatalog(list);
    });
  }, [isOpen]);

  const compatibleGrapes = useMemo(() => {
    return filterGrapesForWineType(grapesCatalog, selectedWineType);
  }, [grapesCatalog, selectedWineType]);

  const selectedGrapeOption = useMemo(() => {
    if (!selectedGrapeId) return null;
    return compatibleGrapes.find((g) => g.id === selectedGrapeId) ?? null;
  }, [compatibleGrapes, selectedGrapeId]);

  const currentYear = new Date().getFullYear();
  const isGrapeRequired = selectedWineType === 'Red' || selectedWineType === 'White';

  // Live wine label suggestions
  useEffect(() => {
    if (isLocked || !isOpen || name.trim().length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setIsSearchingSuggestions(true);
      apiClient
        .get<CatalogSearchItem[]>('/wines/search', {
          params: { search: name.trim(), pageSize: 10 },
          signal: controller.signal,
        })
        .then((res) => {
          const rawList = Array.isArray(res.data) ? res.data : [];
          const seenKeys = new Set<string>();
          const deduped: CatalogSearchItem[] = [];
          for (const item of rawList) {
            const wineryLabel = (item.wineryName || item.wineryNameText || '').trim().toLowerCase();
            const vintageVal = resolveSearchItemVintage(item);
            const dedupeKey = `${item.name.trim().toLowerCase()}|${wineryLabel}|${vintageVal ?? ''}`;
            if (!seenKeys.has(dedupeKey)) {
              seenKeys.add(dedupeKey);
              deduped.push(item);
            }
            if (deduped.length >= 5) break;
          }
          setSuggestions(deduped);
        })
        .catch(() => {})
        .finally(() => {
          setIsSearchingSuggestions(false);
        });
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [name, isLocked, isOpen]);

  // Live winery suggestions
  useEffect(() => {
    if (isLocked || !isOpen || winery.trim().length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setIsSearchingWineries(true);
      apiClient
        .get<WinerySuggestItem[]>('/wineries/suggest', {
          params: { q: winery.trim() },
          signal: controller.signal,
        })
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data.slice(0, 5) : [];
          setWinerySuggestions(list);
        })
        .catch(() => {})
        .finally(() => {
          setIsSearchingWineries(false);
        });
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [winery, isLocked, isOpen]);

  // Existing vintages for matched wine
  useEffect(() => {
    if (!matchedWineId) {
      return;
    }

    const controller = new AbortController();
    Promise.resolve()
      .then(() => setIsLoadingYears(true))
      .then(() =>
        apiClient.get<{ year?: number | null }[]>(`/wines/${matchedWineId}/vintages`, {
          signal: controller.signal,
        }),
      )
      .then((res) => {
        if (Array.isArray(res.data)) {
          const years = res.data
            .map((v) => v.year)
            .filter((y): y is number => typeof y === 'number' && y > 0)
            .sort((a, b) => b - a);
          setExistingYears(years);
          if (years.length > 0) {
            setVintage((prev) => (years.includes(prev) ? prev : years[0]));
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        setIsLoadingYears(false);
      });

    return () => {
      controller.abort();
    };
  }, [matchedWineId]);

  const handleResetAndClose = () => {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setName('');
    setWinery('');
    setRegion('Mendoza, Argentina');
    setSelectedWineType('Red');
    setSelectedGrapeId(1);
    setSelectedGrapeName('Malbec');
    setVintage(new Date().getFullYear() - 3);
    setSaveToCellar(!isCatalogMode);
    setUnits(1);
    setBottleKind('red-burgundy');
    setMatchedWineId(null);
    setIsLocked(false);
    setShowReviewSection(false);
    setOptionalRating(null);
    setOptionalComment('');
    setSuggestions([]);
    setWinerySuggestions([]);
    setExistingYears([]);
    setImageFile(null);
    setImagePreviewUrl(null);
    setImageBlob(null);
    setMatchedCandidate(null);
    setErrorMessage(null);
    setIsChecking(false);
    setIsSubmitting(false);
    isSubmittingRef.current = false;
    onClose();
  };

  const handleSelectSuggestion = (item: CatalogSearchItem) => {
    setName(item.name);
    setWinery(item.wineryName || item.wineryNameText || '');
    setRegion(item.regionName || item.stateName || 'Mendoza, Argentina');

    if (item.wineType) {
      const match = WINE_TYPES.find((t) => t.value.toLowerCase() === item.wineType?.toLowerCase());
      if (match) {
        setSelectedWineType(match.value);
        setBottleKind(match.defaultBottle);
      }
    }

    if (item.grapeName) {
      setSelectedGrapeName(item.grapeName);
      const matchedGrape = grapesCatalog.find(
        (g) => g.name.toLowerCase() === item.grapeName?.toLowerCase(),
      );
      if (matchedGrape) {
        setSelectedGrapeId(matchedGrape.id);
      }
    }

    const itemVintage = resolveSearchItemVintage(item);
    if (itemVintage) {
      setVintage(itemVintage);
    }

    setMatchedWineId(item.id);
    setIsLocked(true);
    setSuggestions([]);
  };

  const handleUnlockAndClear = () => {
    setIsLocked(false);
    setMatchedWineId(null);
    setExistingYears([]);
    setName('');
    setWinery('');
    setRegion('Mendoza, Argentina');
    setSelectedGrapeId(null);
    setSelectedGrapeName('');
    setVintage(new Date().getFullYear() - 3);
    setBottleKind('red-burgundy');
    handleRemoveImage();
  };

  const handleTypeChange = (newType: string | null) => {
    if (!newType) return;
    setSelectedWineType(newType);
    const typeMeta = WINE_TYPES.find((t) => t.value === newType);
    if (typeMeta) {
      setBottleKind(typeMeta.defaultBottle);
    }
    if (selectedGrapeId) {
      const currentGrape = grapesCatalog.find((g) => g.id === selectedGrapeId);
      if (currentGrape && !isGrapeCompatibleWithWineType(currentGrape, newType)) {
        setSelectedGrapeId(null);
        setSelectedGrapeName('');
      }
    }
  };

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Por favor seleccioná un archivo de imagen válido (JPEG, PNG o WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('La imagen no debe superar los 5 MB.');
      return;
    }

    setErrorMessage(null);
    setImageFile(file);
    const objectUrl = URL.createObjectURL(file);
    setImagePreviewUrl(objectUrl);

    setIsResizingImage(true);
    try {
      const resized = await resizeImageToMax(file, 1200);
      setImageBlob(resized);
    } catch {
      setImageBlob(file);
    } finally {
      setIsResizingImage(false);
    }
  };

  const handleRemoveImage = () => {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImageFile(null);
    setImagePreviewUrl(null);
    setImageBlob(null);
  };

  const executeSave = async (matchedWineIdToSave: number | null, forceSaveToCellar?: boolean) => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    const shouldSaveToCellar = forceSaveToCellar ?? effectiveSaveToCellar;

    try {
      const fileToUpload = imageBlob || imageFile;

      // Caso 1: Solo catálogo (sin sumar a cava) y vino nuevo
      if (!matchedWineIdToSave && !shouldSaveToCellar) {
        const winePayload = {
          name: name.trim(),
          wineType: selectedWineType,
          wineryNameText: winery.trim() || undefined,
          firstVintage: {
            year: Number(vintage) || 2021,
            grapes: selectedGrapeId ? [{ grapeId: selectedGrapeId, percentage: 100 }] : [],
          },
          confirmNewLabel: true,
        };

        const wineRes = await apiClient.post<{ id: number }>('/wines', winePayload);
        const createdWineId = wineRes?.data?.id;

        let imageUploadFailed = false;
        if (fileToUpload && createdWineId) {
          try {
            const vintagesRes = await apiClient.get<Array<{ id: number }>>(
              `/wines/${createdWineId}/vintages`,
            );
            const firstVintageId = vintagesRes?.data?.[0]?.id;
            if (firstVintageId) {
              const formData = new FormData();
              formData.append('file', fileToUpload, imageFile?.name || 'etiqueta.jpg');
              await apiClient.put(
                `/wines/${createdWineId}/vintages/${firstVintageId}/image`,
                formData,
                { headers: { 'Content-Type': 'multipart/form-data' } },
              );
            }
          } catch {
            imageUploadFailed = true;
          }
        }

        showToast?.(
          imageUploadFailed
            ? '¡Gracias! Tu vino fue enviado a revisión para sumarse al catálogo, pero la imagen no pudo subirse.'
            : '¡Gracias! Tu vino fue enviado a revisión para sumarse al catálogo.',
        );

        handleResetAndClose();
        return;
      }

      // Caso 2: Solo catálogo sobre vino existente (no duplicar)
      if (matchedWineIdToSave && !shouldSaveToCellar) {
        showToast?.(`"${name.trim()}" ya existe en el catálogo.`);
        handleResetAndClose();
        return;
      }

      // Caso 3: Sumar a cava personal (crea vino/añada una única vez si es nuevo o reutiliza matchedWineIdToSave)
      const payload = {
        name: name.trim(),
        wineryName: winery.trim(),
        wineType: selectedWineType,
        year: Number(vintage) || 2021,
        quantity: Math.max(1, Number(units) || 1),
        location: undefined,
        notes: undefined,
        matchedWineId: matchedWineIdToSave,
        mainGrapeId: selectedGrapeId ?? null,
      };

      const res = await apiClient.post<CellarItemQuickAddResponse>(
        '/cellars/me/quick-add',
        payload,
      );
      const createdItem = res?.data;

      let imageUploadFailed = false;
      if (fileToUpload && createdItem?.wineId && createdItem?.wineVintageId) {
        try {
          const formData = new FormData();
          formData.append('file', fileToUpload, imageFile?.name || 'etiqueta.jpg');
          await apiClient.put(
            `/wines/${createdItem.wineId}/vintages/${createdItem.wineVintageId}/image`,
            formData,
            { headers: { 'Content-Type': 'multipart/form-data' } },
          );
        } catch {
          imageUploadFailed = true;
        }
      }

      let reviewFailed = false;
      if (optionalRating && optionalRating > 0 && createdItem?.wineVintageId) {
        try {
          await createReview({
            wineVintageId: createdItem.wineVintageId,
            rating: optionalRating,
            comment: optionalComment.trim() || undefined,
          });
        } catch {
          reviewFailed = true;
        }
      }

      if (onAddBottle) {
        await onAddBottle({
          name: name.trim(),
          winery: winery.trim(),
          region: region.trim(),
          varietal: selectedGrapeName || 'Varietal',
          vintage: Number(vintage) || 2021,
          location: '',
          units: Math.max(1, Number(units) || 1),
          isJewel: false,
          bottle: bottleKind,
          matchedWineId: matchedWineIdToSave,
          wineType: selectedWineType,
          mainGrapeId: selectedGrapeId ?? null,
          imageFile,
        });
      }

      if (imageUploadFailed) {
        showToast?.(
          'Tu vino quedó cargado en tu cava y será revisado por AyVino, pero la imagen no pudo subirse.',
        );
      } else if (reviewFailed) {
        showToast?.(
          `"${name.trim()}" fue agregado a tu cava, pero no se pudo guardar la calificación (quizás ya calificaste esta añada).`,
        );
      } else if (!matchedWineIdToSave) {
        showToast?.('Tu vino quedó cargado en tu cava y será revisado por AyVino.');
      } else {
        showToast?.(`"${name.trim()}" fue agregado con éxito a tu cava.`);
      }

      handleResetAndClose();
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: { status?: number; data?: { detail?: string; message?: string } };
        message?: string;
      };
      if (axiosErr?.response?.status === 409) {
        const detail =
          axiosErr.response.data?.detail ||
          axiosErr.response.data?.message ||
          'Ya existe una etiqueta idéntica registrada en el catálogo.';
        setErrorMessage(detail);
        showToast?.(detail);
      } else {
        const msg =
          axiosErr?.response?.data?.detail ||
          axiosErr?.response?.data?.message ||
          axiosErr?.message ||
          'Error al guardar la botella.';
        setErrorMessage(msg);
        showToast?.(msg);
      }
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleInitialSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (isLocked && matchedWineId) {
      await executeSave(matchedWineId);
      return;
    }

    if (!name.trim()) {
      setErrorMessage('Por favor completá el nombre de la etiqueta.');
      return;
    }

    if (!winery.trim()) {
      setErrorMessage('Por favor indicá la bodega productora.');
      return;
    }

    if (isGrapeRequired && !selectedGrapeId) {
      setErrorMessage('La uva principal es obligatoria para vinos tintos y blancos.');
      return;
    }

    if (!vintage || Number(vintage) < 1900 || Number(vintage) > currentYear) {
      setErrorMessage(`La añada debe estar entre 1900 y ${currentYear}.`);
      return;
    }

    setErrorMessage(null);
    setIsChecking(true);

    try {
      const response = await apiClient.get<{
        hasMatch: boolean;
        matchedWine?: {
          id: number;
          name: string;
          wineryNameText?: string;
          wineryId?: number | null;
          wineType: string;
          sourceType: string;
          averageRating?: number | null;
          reviewCount: number;
        } | null;
        existingYears: number[];
      }>('/wines/check-duplicate', {
        params: {
          name: name.trim(),
          winery: winery.trim(),
          wineType: selectedWineType,
          mainGrapeId: selectedGrapeId ?? undefined,
        },
      });

      if (response.data.hasMatch && response.data.matchedWine) {
        setMatchedCandidate({
          ...response.data.matchedWine,
          existingYears: response.data.existingYears || [],
        });
        setIsChecking(false);
        return;
      }
    } catch {
      // Si la verificación falla por red/transitorio, procede a guardar
    } finally {
      setIsChecking(false);
    }

    await executeSave(null);
  };

  const isExactVintageMatch = Boolean(
    matchedCandidate && matchedCandidate.existingYears.includes(Number(vintage)),
  );
  const isOfficialUnmatchedVintage = Boolean(
    matchedCandidate && matchedCandidate.wineryId != null && !isExactVintageMatch,
  );

  const modalTitle = matchedCandidate
    ? 'Verificación de etiqueta existente'
    : isCatalogMode
      ? 'Cargar nuevo vino al catálogo'
      : 'Agregar botella a mi cava';

  const submitLabel = isCatalogMode
    ? effectiveSaveToCellar
      ? 'Cargar y sumar a cava'
      : 'Cargar vino'
    : 'Guardar en mi cava';

  return (
    <Dialog
      open={isOpen}
      onClose={isChecking || isSubmitting ? undefined : handleResetAndClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="quick-add-modal-title"
      slotProps={{
        paper: {
          sx: {
            bgcolor: '#141417',
            borderRadius: '8px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          },
        },
      }}
    >
      <DialogTitle
        id="quick-add-modal-title"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          py: 1.75,
          px: 3,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
          <WineBarIcon sx={{ fontSize: 20, color: '#d48a94' }} />
          <Typography component="span" variant="h4" sx={{ fontSize: '1.25rem', color: 'text.primary' }}>
            {modalTitle}
          </Typography>
        </Stack>

        <IconButton
          aria-label="Cerrar modal"
          onClick={handleResetAndClose}
          disabled={isChecking || isSubmitting}
          size="small"
          sx={{ color: 'text.secondary' }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      {/* Banner de vino seleccionado/bloqueado (solo cuando se eligió por autocompletado sin initialWine) */}
      {isLocked && !initialWine && !matchedCandidate && (
        <Box
          sx={{
            px: 3,
            py: 1.25,
            bgcolor: 'rgba(114, 47, 55, 0.16)',
            borderBottom: '1px solid rgba(212, 138, 148, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Typography variant="caption" sx={{ color: '#e5b8be' }}>
            Etiqueta existente seleccionada. Datos base protegidos.
          </Typography>
          <Button
            type="button"
            size="small"
            variant="text"
            onClick={handleUnlockAndClear}
            sx={{ fontSize: '0.75rem', color: 'text.primary', textDecoration: 'underline' }}
          >
            Cambiar vino
          </Button>
        </Box>
      )}

      {errorMessage && (
        <Box sx={{ px: 3, pt: 2 }}>
          <Alert severity="error" variant="outlined" sx={{ borderRadius: '6px' }}>
            {errorMessage}
          </Alert>
        </Box>
      )}

      {matchedCandidate ? (
        <>
          <DialogContent sx={{ py: 2.5, px: 3 }}>
            <Stack spacing={2}>
              <Box>
                <Chip
                  size="small"
                  label={isExactVintageMatch ? 'Etiqueta y añada ya registradas' : 'Coincidencia encontrada'}
                  sx={{
                    mb: 1,
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: '0.6875rem',
                    bgcolor: 'rgba(114, 47, 55, 0.22)',
                    color: '#e5b8be',
                  }}
                />
                <Typography variant="h4" sx={{ fontSize: '1.15rem', color: 'text.primary', mb: 0.5 }}>
                  {isExactVintageMatch
                    ? 'Este vino ya existe en el catálogo'
                    : isOfficialUnmatchedVintage
                      ? 'Esta etiqueta oficial aún no tiene esa añada'
                      : '¿Te referís a esta etiqueta ya registrada?'}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {isExactVintageMatch
                    ? 'Encontramos exactamente esta etiqueta, bodega y añada. Podés vincular tu carga al registro existente sin crear duplicados.'
                    : isOfficialUnmatchedVintage
                      ? `La bodega oficial todavía no publicó la añada ${vintage}. Tu botella se guardará como un aporte comunitario independiente sin modificar la ficha oficial.`
                      : 'Encontramos una etiqueta con nombre y bodega coincidentes. Podés asociar tu botella o crear una etiqueta nueva.'}
                </Typography>
              </Box>

              <Box
                sx={{
                  p: 2,
                  borderRadius: '8px',
                  bgcolor: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5 }}>
                  <Box>
                    <Typography
                      sx={{
                        fontFamily: '"JetBrains Mono", monospace',
                        fontSize: '0.6875rem',
                        color: 'text.secondary',
                        textTransform: 'uppercase',
                      }}
                    >
                      {matchedCandidate.wineryNameText || 'Bodega Registrada'} · {getWineTypeLabel(matchedCandidate.wineType)}
                    </Typography>
                    <Typography variant="h4" sx={{ fontSize: '1.05rem', color: 'text.primary', mt: 0.25 }}>
                      {matchedCandidate.name}
                    </Typography>
                  </Box>
                  <Chip
                    size="small"
                    label={matchedCandidate.sourceType === 'Community' ? 'Comunidad' : 'Oficial'}
                    variant="outlined"
                    sx={{ fontSize: '0.6875rem' }}
                  />
                </Stack>

                <Stack
                  direction="row"
                  sx={{
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mt: 1.5,
                    pt: 1.25,
                    borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                  }}
                >
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                    <StarIcon sx={{ fontSize: 15, color: '#c9a96e' }} />
                    <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.75rem' }}>
                      {matchedCandidate.averageRating ? matchedCandidate.averageRating.toFixed(1) : '—'}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      ({matchedCandidate.reviewCount} catas)
                    </Typography>
                  </Stack>

                  <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.72rem', color: 'text.secondary' }}>
                    {isExactVintageMatch
                      ? `Añada ${vintage} registrada`
                      : `Añada ${vintage} nueva para esta etiqueta`}
                  </Typography>
                </Stack>
              </Box>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
            <Button
              type="button"
              variant="text"
              startIcon={<ArrowBackIcon fontSize="small" />}
              onClick={() => setMatchedCandidate(null)}
              disabled={isSubmitting}
              sx={{ color: 'text.secondary', borderRadius: '6px' }}
            >
              Volver a editar
            </Button>

            <Stack direction="row" spacing={1}>
              {isOfficialUnmatchedVintage ? (
                <Button
                  type="button"
                  variant="contained"
                  color="primary"
                  onClick={() => executeSave(null)}
                  disabled={isSubmitting}
                  startIcon={
                    isSubmitting ? <CircularProgress size={16} color="inherit" /> : <CheckCircleOutlineIcon />
                  }
                  sx={{ borderRadius: '6px' }}
                >
                  {isSubmitting ? 'Guardando...' : 'Guardar como aporte comunitario'}
                </Button>
              ) : (
                <>
                  {!isExactVintageMatch && (
                    <Button
                      type="button"
                      variant="outlined"
                      onClick={() => executeSave(null)}
                      disabled={isSubmitting}
                      sx={{ borderRadius: '6px', borderColor: 'rgba(255, 255, 255, 0.18)', color: 'text.primary' }}
                    >
                      Crear como nuevo vino
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="contained"
                    color="primary"
                    onClick={() => executeSave(matchedCandidate.id, true)}
                    disabled={isSubmitting}
                    startIcon={
                      isSubmitting ? <CircularProgress size={16} color="inherit" /> : <CheckCircleOutlineIcon />
                    }
                    sx={{ borderRadius: '6px' }}
                  >
                    {isSubmitting
                      ? 'Guardando...'
                      : effectiveSaveToCellar
                        ? 'Vincular y guardar en cava'
                        : 'Vincular y sumar a mi cava'}
                  </Button>
                </>
              )}
            </Stack>
          </DialogActions>
        </>
      ) : (
        <Box component="form" noValidate onSubmit={handleInitialSubmit}>
          <DialogContent sx={{ py: 2.25, px: 3 }}>
            <Stack spacing={2}>
              {initialWine ? (
                <Box
                  sx={{
                    p: 1.75,
                    borderRadius: '8px',
                    bgcolor: 'rgba(114, 47, 55, 0.14)',
                    border: '1px solid rgba(212, 138, 148, 0.25)',
                  }}
                >
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.primary', lineHeight: 1.3 }}>
                    {initialWine.name}
                  </Typography>
                  {(initialWine.winery || initialWine.region) && (
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.25 }}>
                      {[initialWine.winery, initialWine.region].filter(Boolean).join(' · ')}
                    </Typography>
                  )}
                </Box>
              ) : (
                <>
                  {/* Nombre de etiqueta con Autocomplete */}
              <Autocomplete
                freeSolo
                disabled={isLocked}
                options={suggestions}
                filterOptions={(x) => x}
                loading={isSearchingSuggestions}
                inputValue={name}
                getOptionLabel={(opt) => (typeof opt === 'string' ? opt : opt.name)}
                getOptionKey={(opt) =>
                  typeof opt === 'string' ? opt : `${opt.id}-${resolveSearchItemVintage(opt) ?? 'na'}`
                }
                onInputChange={(_, val, reason) => {
                  if (reason === 'input' || reason === 'clear') {
                    setName(val);
                    if (val.trim().length < 2) setSuggestions([]);
                  }
                }}
                onChange={(_, val) => {
                  if (val && typeof val !== 'string') {
                    handleSelectSuggestion(val);
                  }
                }}
                renderOption={(props, opt) => {
                  const { key, ...rest } = props;
                  const vintageYear = resolveSearchItemVintage(opt);
                  return (
                    <Box
                      component="li"
                      key={key || `${opt.id}-${vintageYear ?? 'na'}`}
                      {...rest}
                      sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                          {opt.name}
                          {vintageYear ? ` · ${vintageYear}` : ''}
                        </Typography>
                        <Typography variant="caption" noWrap sx={{ color: 'text.secondary' }}>
                          {opt.wineryName || opt.wineryNameText || 'Bodega'} · {opt.regionName || opt.stateName || 'Argentina'}
                        </Typography>
                      </Box>
                      <Chip
                        size="small"
                        label={opt.grapeName || getWineTypeLabel(opt.wineType)}
                        sx={{ fontSize: '0.6875rem' }}
                      />
                    </Box>
                  );
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    required
                    size="small"
                    label="Nombre de la etiqueta"
                    placeholder="Ej. Adrianna Vineyard River Stones"
                  />
                )}
              />

              {/* Bodega y Región */}
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Autocomplete
                    freeSolo
                    disabled={isLocked}
                    options={winerySuggestions}
                    loading={isSearchingWineries}
                    inputValue={winery}
                    getOptionLabel={(opt) => (typeof opt === 'string' ? opt : opt.name)}
                    onInputChange={(_, val, reason) => {
                      if (reason === 'input' || reason === 'clear') {
                        setWinery(val);
                        if (val.trim().length < 2) setWinerySuggestions([]);
                      }
                    }}
                    onChange={(_, val) => {
                      if (val && typeof val !== 'string') {
                        setWinery(val.name);
                      }
                    }}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        required
                        size="small"
                        label="Bodega productora"
                        placeholder="Ej. Catena Zapata"
                      />
                    )}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    disabled={isLocked}
                    label="Región / Valle"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="Ej. Gualtallary, Valle de Uco"
                  />
                </Grid>
              </Grid>

              {/* Tipo de Vino con ToggleButtonGroup compacto de 1 clic */}
              <Box>
                <Typography
                  variant="caption"
                  sx={{ color: 'text.secondary', display: 'block', mb: 0.75, fontWeight: 500 }}
                >
                  Tipo de vino *
                </Typography>
                <ToggleButtonGroup
                  exclusive
                  fullWidth
                  size="small"
                  disabled={isLocked}
                  value={selectedWineType}
                  onChange={(_, val: string | null) => handleTypeChange(val)}
                  aria-label="Tipo de vino"
                  sx={{
                    '& .MuiToggleButton-root': {
                      borderRadius: '6px',
                      textTransform: 'none',
                      fontSize: '0.78rem',
                      py: 0.65,
                      borderColor: 'rgba(255, 255, 255, 0.14)',
                      color: 'text.secondary',
                      '&.Mui-selected': {
                        bgcolor: 'primary.main',
                        color: 'primary.contrastText',
                        borderColor: 'rgba(244, 63, 94, 0.45)',
                        '&:hover': {
                          bgcolor: 'primary.dark',
                        },
                      },
                    },
                  }}
                >
                  {WINE_TYPES.map((t) => (
                    <ToggleButton key={t.value} value={t.value}>
                      {t.label}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
              </Box>
                </>
              )}

              {/* Uva Principal y Añada */}
              <Grid container spacing={1.5}>
                {!initialWine && (
                  <Grid size={{ xs: 12, sm: 7 }}>
                    <Autocomplete
                      disabled={isLocked}
                      options={compatibleGrapes}
                      value={selectedGrapeOption}
                      getOptionLabel={(g) => g.name}
                      isOptionEqualToValue={(opt, val) => opt.id === val.id}
                      onChange={(_, val) => {
                        setSelectedGrapeId(val ? val.id : null);
                        setSelectedGrapeName(val ? val.name : '');
                      }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          required={isGrapeRequired}
                          label={isGrapeRequired ? 'Uva principal' : 'Uva principal (opcional)'}
                          placeholder="Buscar uva (ej. Malbec)..."
                        />
                      )}
                    />
                  </Grid>
                )}

                <Grid size={{ xs: 12, sm: initialWine ? 12 : 5 }}>
                  {isLocked && existingYears.length > 0 ? (
                    <FormControl fullWidth size="small">
                      <InputLabel id="quickadd-vintage-select-label">Añada</InputLabel>
                      <Select
                        labelId="quickadd-vintage-select-label"
                        value={vintage}
                        label="Añada"
                        onChange={(e) => setVintage(Number(e.target.value))}
                      >
                        {existingYears.map((y) => (
                          <MenuItem key={y} value={y}>
                            {y} (Registrada)
                          </MenuItem>
                        ))}
                        {!existingYears.includes(vintage) && (
                          <MenuItem value={vintage}>{vintage} (Nueva)</MenuItem>
                        )}
                      </Select>
                      {!isLoadingYears && !existingYears.includes(vintage) && (
                        <FormHelperText sx={{ color: 'text.secondary', fontSize: '0.72rem' }}>
                          Añada nueva: si pertenece a una bodega oficial se guardará como aporte comunitario independiente.
                        </FormHelperText>
                      )}
                    </FormControl>
                  ) : (
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label="Añada (Cosecha)"
                      value={vintage}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === '') {
                          setVintage(0);
                          return;
                        }
                        const parsed = Number(raw);
                        if (!Number.isNaN(parsed)) {
                          setVintage(parsed > currentYear ? currentYear : parsed);
                        }
                      }}
                      slotProps={{
                        htmlInput: { min: 1900, max: currentYear },
                        input: isLoadingYears
                          ? { endAdornment: <CircularProgress size={14} color="secondary" /> }
                          : undefined,
                      }}
                    />
                  )}
                </Grid>
              </Grid>

              {/* Switch de Sumar a Cava (solo en mode="catalog" cuando no está bloqueado) */}
              {isCatalogMode && !isLocked && (
                <FormControlLabel
                  control={
                    <Switch
                      checked={saveToCellar}
                      onChange={(e) => setSaveToCellar(e.target.checked)}
                      color="primary"
                      size="small"
                    />
                  }
                  label="Sumar también a mi cava personal"
                  sx={{
                    m: 0,
                    '& .MuiFormControlLabel-label': {
                      fontSize: '0.84rem',
                      color: 'text.primary',
                    },
                  }}
                />
              )}

              {/* Selector de Cantidad de Botellas (- 1 +) */}
              {effectiveSaveToCellar && (
                <Box
                  sx={{
                    px: 2,
                    py: 1.25,
                    borderRadius: '8px',
                    bgcolor: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" sx={{ fontWeight: 500, color: 'text.primary' }}>
                      Cantidad de botellas
                    </Typography>

                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <IconButton
                        type="button"
                        size="small"
                        aria-label="Disminuir cantidad de botellas"
                        disabled={units <= 1 || isSubmitting}
                        onClick={() => setUnits((prev) => Math.max(1, prev - 1))}
                        sx={{
                          border: '1px solid rgba(255, 255, 255, 0.14)',
                          borderRadius: '6px',
                        }}
                      >
                        <RemoveIcon fontSize="small" />
                      </IconButton>

                      <Typography
                        data-testid="quickadd-units-value"
                        sx={{
                          minWidth: 28,
                          textAlign: 'center',
                          fontFamily: '"JetBrains Mono", monospace',
                          fontWeight: 700,
                          fontSize: '0.95rem',
                          color: 'text.primary',
                        }}
                      >
                        {units}
                      </Typography>

                      <IconButton
                        type="button"
                        size="small"
                        aria-label="Aumentar cantidad de botellas"
                        disabled={units >= 120 || isSubmitting}
                        onClick={() => setUnits((prev) => Math.min(120, prev + 1))}
                        sx={{
                          border: '1px solid rgba(255, 255, 255, 0.14)',
                          borderRadius: '6px',
                        }}
                      >
                        <AddIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Stack>
                </Box>
              )}

              {/* Botón para habilitar calificación y comentario opcional */}
              {initialWine && (
                !showReviewSection ? (
                  <Button
                    type="button"
                    variant="outlined"
                    size="small"
                    disabled={isSubmitting}
                    onClick={() => setShowReviewSection(true)}
                    sx={{
                      alignSelf: 'flex-start',
                      textTransform: 'none',
                      borderRadius: '6px',
                      borderColor: 'rgba(255, 255, 255, 0.16)',
                      color: 'text.primary',
                      '&:hover': {
                        borderColor: 'rgba(251, 191, 36, 0.5)',
                        bgcolor: 'rgba(251, 191, 36, 0.08)',
                      },
                    }}
                  >
                    Calificar y comentar (opcional)
                  </Button>
                ) : (
                  <Box
                    sx={{
                      px: 2,
                      py: 1.5,
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      bgcolor: 'rgba(255, 255, 255, 0.02)',
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={1.5}
                      sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 500, color: 'text.primary' }}>
                        Tu calificación
                      </Typography>

                      <Button
                        type="button"
                        size="small"
                        variant="text"
                        disabled={isSubmitting}
                        onClick={() => {
                          setShowReviewSection(false);
                          setOptionalRating(null);
                          setOptionalComment('');
                        }}
                        sx={{ fontSize: '0.75rem', color: 'text.secondary', textTransform: 'none' }}
                      >
                        Ocultar
                      </Button>
                    </Stack>

                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
                      <Rating
                        name="quick-add-optional-rating"
                        value={optionalRating}
                        precision={0.5}
                        disabled={isSubmitting}
                        onChange={(_, newValue) =>
                          setOptionalRating(newValue != null && newValue > 0 ? Math.max(1, newValue) : null)
                        }
                        sx={{
                          color: '#fbbf24',
                          '& .MuiRating-iconEmpty': {
                            color: 'rgba(255, 255, 255, 0.28)',
                          },
                        }}
                      />
                      {optionalRating != null && optionalRating > 0 && (
                        <Typography
                          variant="caption"
                          sx={{ fontFamily: '"JetBrains Mono", monospace', color: '#fcd34d', fontWeight: 600 }}
                        >
                          {optionalRating.toFixed(1)}
                        </Typography>
                      )}
                    </Stack>

                    <TextField
                      fullWidth
                      size="small"
                      multiline
                      minRows={2}
                      maxRows={3}
                      label="Comentario de cata (opcional)"
                      placeholder="Contanos qué te pareció esta añada..."
                      value={optionalComment}
                      disabled={isSubmitting}
                      onChange={(e) => setOptionalComment(e.target.value)}
                      slotProps={{ htmlInput: { maxLength: 1000 } }}
                    />
                  </Box>
                )
              )}

              {/* Dropzone compacto de imagen con thumbnail */}
              {!isLocked && (
                <Box>
                  {imagePreviewUrl ? (
                    <Stack
                      direction="row"
                      spacing={1.5}
                      sx={{
                        alignItems: 'center',
                        p: 1.25,
                        borderRadius: '8px',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        bgcolor: 'rgba(255, 255, 255, 0.03)',
                      }}
                    >
                      <Box
                        component="img"
                        src={imagePreviewUrl}
                        alt="Vista previa de la etiqueta"
                        sx={{
                          width: 44,
                          height: 44,
                          objectFit: 'cover',
                          borderRadius: '6px',
                          border: '1px solid rgba(255, 255, 255, 0.14)',
                          flexShrink: 0,
                        }}
                      />
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography variant="body2" noWrap sx={{ fontSize: '0.8rem', fontWeight: 600 }}>
                          {imageFile?.name || 'etiqueta.jpg'}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: 'monospace' }}>
                          {isResizingImage
                            ? 'Optimizando imagen...'
                            : `${Math.round((imageBlob?.size || imageFile?.size || 0) / 1024)} KB · Lista`}
                        </Typography>
                      </Box>
                      <IconButton
                        type="button"
                        size="small"
                        onClick={handleRemoveImage}
                        aria-label="Eliminar imagen"
                        sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  ) : (
                    <Box
                      component="label"
                      htmlFor="wine-image-file"
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1.5,
                        px: 2,
                        py: 1.25,
                        borderRadius: '8px',
                        border: '1px dashed rgba(255, 255, 255, 0.16)',
                        bgcolor: 'rgba(255, 255, 255, 0.02)',
                        cursor: 'pointer',
                        transition: 'border-color 0.2s ease, background-color 0.2s ease',
                        '&:hover': {
                          borderColor: 'rgba(255, 255, 255, 0.3)',
                          bgcolor: 'rgba(255, 255, 255, 0.04)',
                        },
                      }}
                    >
                      <input
                        id="wine-image-file"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageChange}
                        style={{ display: 'none' }}
                      />
                      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                        <CloudUploadOutlinedIcon sx={{ fontSize: 18, color: '#d48a94' }} />
                        <Typography variant="body2" sx={{ fontSize: '0.8rem', color: 'text.primary' }}>
                          Foto de la etiqueta (opcional)
                        </Typography>
                      </Stack>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: 'monospace' }}>
                        JPEG/PNG/WebP · Máx 5 MB
                      </Typography>
                    </Box>
                  )}
                </Box>
              )}
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2.25, pt: 1.25, gap: 1, borderTop: '1px solid', borderColor: 'divider' }}>
            <Button
              type="button"
              variant="text"
              onClick={handleResetAndClose}
              disabled={isChecking || isSubmitting}
              sx={{ color: 'text.secondary', borderRadius: '6px' }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={isChecking || isSubmitting}
              startIcon={
                isChecking || isSubmitting ? (
                  <CircularProgress size={16} color="inherit" />
                ) : undefined
              }
              sx={{ borderRadius: '6px' }}
            >
              {isChecking ? 'Verificando...' : isSubmitting ? 'Guardando...' : submitLabel}
            </Button>
          </DialogActions>
        </Box>
      )}
    </Dialog>
  );
}
