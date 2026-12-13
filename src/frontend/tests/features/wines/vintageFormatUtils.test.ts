import { describe, it, expect } from 'vitest';
import {
  formatAlcohol,
  parseAlcohol,
  validateAlcoholInput,
  formatServingTemperature,
  parseServingTemperature,
  formatCanonicalAging,
  parseCanonicalAging,
  validateAgingAmountInput,
  formatYear,
  parseYear,
} from '@/features/wines/utils/vintageFormatUtils';

describe('vintageFormatUtils', () => {
  describe('formatAlcohol, parseAlcohol y validateAlcoholInput', () => {
    it('formatea graduación alcohólica con coma decimal o "—" si es nulo', () => {
      expect(formatAlcohol(14.5)).toBe('14,5 % vol.');
      expect(formatAlcohol(13)).toBe('13 % vol.');
      expect(formatAlcohol(null)).toBe('—');
      expect(formatAlcohol(undefined)).toBe('—');
    });

    it('parsea strings de alcohol extrayendo el número decimal', () => {
      expect(parseAlcohol('14.5% Vol.')).toBe(14.5);
      expect(parseAlcohol('13.8%')).toBe(13.8);
      expect(parseAlcohol('14,2 % vol.')).toBe(14.2);
      expect(parseAlcohol('15')).toBe(15);
      expect(parseAlcohol('')).toBeNull();
      expect(parseAlcohol('Invalido')).toBeNull();
    });

    it('valida input decimal aceptando coma o punto hasta 2 decimales entre 0 y 99,99', () => {
      expect(validateAlcoholInput('')).toEqual({ isValid: true, value: null, error: null });
      expect(validateAlcoholInput('14,5')).toEqual({ isValid: true, value: 14.5, error: null });
      expect(validateAlcoholInput('14.25')).toEqual({ isValid: true, value: 14.25, error: null });
      expect(validateAlcoholInput('0')).toEqual({ isValid: true, value: 0, error: null });
      expect(validateAlcoholInput('99,99')).toEqual({ isValid: true, value: 99.99, error: null });

      expect(validateAlcoholInput('14.555').isValid).toBe(false);
      expect(validateAlcoholInput('100').isValid).toBe(false);
      expect(validateAlcoholInput('-1').isValid).toBe(false);
      expect(validateAlcoholInput('abc').isValid).toBe(false);
    });
  });

  describe('formatServingTemperature y parseServingTemperature', () => {
    it('formatea temperatura única, rango o "—" si es nulo', () => {
      expect(formatServingTemperature(16)).toBe('16 °C');
      expect(formatServingTemperature(16, null)).toBe('16 °C');
      expect(formatServingTemperature(16, 16)).toBe('16 °C');
      expect(formatServingTemperature(16, 18)).toBe('16–18 °C');
      expect(formatServingTemperature(null)).toBe('—');
      expect(formatServingTemperature(undefined, 18)).toBe('—');
    });

    it('parsea strings de temperatura extrayendo el entero', () => {
      expect(parseServingTemperature('16°C – 18°C')).toBe(16);
      expect(parseServingTemperature('17 °C')).toBe(17);
      expect(parseServingTemperature('15')).toBe(15);
      expect(parseServingTemperature('')).toBeNull();
    });
  });

  describe('formatCanonicalAging, parseCanonicalAging y validateAgingAmountInput', () => {
    it('formatea guarda canónica respetando singular y plural', () => {
      expect(formatCanonicalAging(1, 'months')).toBe('1 mes');
      expect(formatCanonicalAging(6, 'months')).toBe('6 meses');
      expect(formatCanonicalAging(1, 'years')).toBe('1 año');
      expect(formatCanonicalAging(10, 'years')).toBe('10 años');
    });

    it('parsea formato canónico y devuelve null para texto libre', () => {
      expect(parseCanonicalAging('1 mes')).toEqual({ amount: 1, unit: 'months' });
      expect(parseCanonicalAging('18 meses')).toEqual({ amount: 18, unit: 'months' });
      expect(parseCanonicalAging('1 año')).toEqual({ amount: 1, unit: 'years' });
      expect(parseCanonicalAging('10 años')).toEqual({ amount: 10, unit: 'years' });

      expect(parseCanonicalAging('10 a 15 años')).toBeNull();
      expect(parseCanonicalAging('Conservar en lugar oscuro hasta 2035.')).toBeNull();
      expect(parseCanonicalAging('0 años')).toBeNull();
      expect(parseCanonicalAging('100 años')).toBeNull();
      expect(parseCanonicalAging(null)).toBeNull();
    });

    it('valida enteros de 1 a 99 para la guarda', () => {
      expect(validateAgingAmountInput('')).toEqual({ isValid: true, value: null, error: null });
      expect(validateAgingAmountInput('1')).toEqual({ isValid: true, value: 1, error: null });
      expect(validateAgingAmountInput('99')).toEqual({ isValid: true, value: 99, error: null });
      expect(validateAgingAmountInput('0').isValid).toBe(false);
      expect(validateAgingAmountInput('100').isValid).toBe(false);
      expect(validateAgingAmountInput('2.5').isValid).toBe(false);
    });
  });

  describe('formatYear y parseYear', () => {
    it('formatea año a string', () => {
      expect(formatYear(2021)).toBe('2021');
    });

    it('parsea año validando 4 dígitos', () => {
      expect(parseYear('2022')).toBe(2022);
      expect(parseYear(2020)).toBe(2020);
      expect(parseYear('20')).toBeNull();
      expect(parseYear('abc')).toBeNull();
    });
  });
});
