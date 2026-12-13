import { REAL_WINE_TYPES } from './wineTypeUtils';

export type RealWineTypeValue = (typeof REAL_WINE_TYPES)[number]['value'];

export interface ServingTemperatureRange {
  min: number;
  max: number;
}

export interface ServingTemperatureOverride {
  min: string;
  max: string;
}

export interface EffectiveServingTemperature {
  min: string;
  max: string;
  isSuggested: boolean;
}

export interface ServingTemperatureValidation {
  isValid: boolean;
  minNum: number | null;
  maxNum: number | null;
  minError: string | null;
  maxError: string | null;
}

const SUGGESTED_TEMPERATURES: Record<RealWineTypeValue, ServingTemperatureRange> = {
  Red: { min: 16, max: 18 },
  White: { min: 8, max: 10 },
  Rose: { min: 8, max: 10 },
  Sparkling: { min: 6, max: 8 },
  Orange: { min: 10, max: 12 },
};

const VALID_TYPE_VALUES = new Set<string>(REAL_WINE_TYPES.map((t) => t.value));

/**
 * Sugiere el rango de temperatura de servicio (°C) según el tipo de vino.
 * Si no hay tipo elegido o no corresponde a un tipo real conocido, devuelve null.
 */
export function getSuggestedServingTemperature(
  wineType: string | null | undefined
): ServingTemperatureRange | null {
  if (!wineType || !VALID_TYPE_VALUES.has(wineType)) {
    return null;
  }
  return SUGGESTED_TEMPERATURES[wineType as RealWineTypeValue];
}

/**
 * Deriva en render los valores efectivos de Mín. y Máx. a mostrar/guardar:
 * - Si hay override manual o guardado (`servingOverride !== null`), usa exactamente ese override.
 * - Si es `null`, usa la sugerencia del tipo elegido (si existe).
 */
export function resolveServingTemperatureDraft(
  servingOverride: ServingTemperatureOverride | null,
  wineType: string | null | undefined
): EffectiveServingTemperature {
  if (servingOverride !== null) {
    return {
      min: servingOverride.min,
      max: servingOverride.max,
      isSuggested: false,
    };
  }

  const suggested = getSuggestedServingTemperature(wineType);
  if (suggested) {
    return {
      min: String(suggested.min),
      max: String(suggested.max),
      isSuggested: true,
    };
  }

  return {
    min: '',
    max: '',
    isSuggested: false,
  };
}

/**
 * Valida los campos enteros de temperatura de servicio (0–30 °C).
 * Mín. es obligatorio si se indica Máx.; Máx. es opcional; Máx. < Mín. es error.
 */
export function validateServingTemperature(
  minStr: string,
  maxStr: string
): ServingTemperatureValidation {
  const minTrimmed = minStr.trim();
  const maxTrimmed = maxStr.trim();

  if (minTrimmed === '' && maxTrimmed === '') {
    return { isValid: true, minNum: null, maxNum: null, minError: null, maxError: null };
  }

  let minNum: number | null = null;
  let maxNum: number | null = null;
  let minError: string | null = null;
  let maxError: string | null = null;

  if (minTrimmed === '') {
    minError = 'Ingresá la temperatura mínima.';
  } else if (!/^\d+$/.test(minTrimmed)) {
    minError = 'Usá un entero entre 0 y 30 °C.';
  } else {
    const parsedMin = Number(minTrimmed);
    if (parsedMin < 0 || parsedMin > 30) {
      minError = 'Debe estar entre 0 y 30 °C.';
    } else {
      minNum = parsedMin;
    }
  }

  if (maxTrimmed !== '') {
    if (!/^\d+$/.test(maxTrimmed)) {
      maxError = 'Usá un entero entre 0 y 30 °C.';
    } else {
      const parsedMax = Number(maxTrimmed);
      if (parsedMax < 0 || parsedMax > 30) {
        maxError = 'Debe estar entre 0 y 30 °C.';
      } else {
        maxNum = parsedMax;
      }
    }
  }

  if (!minError && !maxError && minNum !== null && maxNum !== null && maxNum < minNum) {
    maxError = 'Máx. no puede ser menor que Mín.';
  }

  return {
    isValid: minError === null && maxError === null,
    minNum,
    maxNum,
    minError,
    maxError,
  };
}
