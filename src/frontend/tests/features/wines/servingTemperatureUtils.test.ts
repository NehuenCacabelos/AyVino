import { describe, it, expect } from 'vitest';
import {
  getSuggestedServingTemperature,
  resolveServingTemperatureDraft,
  validateServingTemperature,
} from '@/features/wines/utils/servingTemperatureUtils';

describe('servingTemperatureUtils', () => {
  it('devuelve las temperaturas sugeridas por tipo de vino y null sin tipo', () => {
    expect(getSuggestedServingTemperature('Red')).toEqual({ min: 16, max: 18 });
    expect(getSuggestedServingTemperature('White')).toEqual({ min: 8, max: 10 });
    expect(getSuggestedServingTemperature('Rose')).toEqual({ min: 8, max: 10 });
    expect(getSuggestedServingTemperature('Sparkling')).toEqual({ min: 6, max: 8 });
    expect(getSuggestedServingTemperature('Orange')).toEqual({ min: 10, max: 12 });
    expect(getSuggestedServingTemperature('')).toBeNull();
    expect(getSuggestedServingTemperature(undefined)).toBeNull();
  });

  it('usa sugerencia cuando override es null y mantiene override cuando está definido', () => {
    expect(resolveServingTemperatureDraft(null, 'Red')).toEqual({
      min: '16',
      max: '18',
      isSuggested: true,
    });

    expect(resolveServingTemperatureDraft(null, '')).toEqual({
      min: '',
      max: '',
      isSuggested: false,
    });

    expect(resolveServingTemperatureDraft({ min: '15', max: '' }, 'Red')).toEqual({
      min: '15',
      max: '',
      isSuggested: false,
    });
  });

  it('valida rango de temperatura 0–30, mínimo obligatorio si hay máximo y max >= min', () => {
    expect(validateServingTemperature('', '')).toEqual({
      isValid: true,
      minNum: null,
      maxNum: null,
      minError: null,
      maxError: null,
    });

    expect(validateServingTemperature('16', '')).toEqual({
      isValid: true,
      minNum: 16,
      maxNum: null,
      minError: null,
      maxError: null,
    });

    expect(validateServingTemperature('16', '18')).toEqual({
      isValid: true,
      minNum: 16,
      maxNum: 18,
      minError: null,
      maxError: null,
    });

    const missingMin = validateServingTemperature('', '18');
    expect(missingMin.isValid).toBe(false);
    expect(missingMin.minError).toBeTruthy();

    const maxLessThanMin = validateServingTemperature('18', '16');
    expect(maxLessThanMin.isValid).toBe(false);
    expect(maxLessThanMin.maxError).toBeTruthy();

    expect(validateServingTemperature('31', '').isValid).toBe(false);
    expect(validateServingTemperature('10', '35').isValid).toBe(false);
    expect(validateServingTemperature('10.5', '12').isValid).toBe(false);
  });
});
