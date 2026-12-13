/**
 * Utilidades puras de conversión bidireccional y validación para los campos técnicos
 * de una cosecha de vino entre los tipos de API y la ficha editorial.
 */

export type AgingUnit = 'months' | 'years';

export interface ParsedAging {
  amount: number;
  unit: AgingUnit;
}

export function formatAlcohol(value: number | null | undefined): string {
  if (value == null || isNaN(value)) {
    return '—';
  }
  return `${String(value).replace('.', ',')} % vol.`;
}

export function parseAlcohol(text: string | null | undefined): number | null {
  if (!text) return null;
  const match = text.replace(',', '.').match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const parsed = parseFloat(match[1]);
  return isNaN(parsed) ? null : parsed;
}

export function validateAlcoholInput(raw: string): {
  isValid: boolean;
  value: number | null;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { isValid: true, value: null, error: null };
  }

  const normalized = trimmed.replace(',', '.');
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return {
      isValid: false,
      value: null,
      error: 'Ingresá entre 0 y 99,99 (máx. 2 decimales).',
    };
  }

  const num = Number(normalized);
  if (Number.isNaN(num) || num < 0 || num > 99.99) {
    return {
      isValid: false,
      value: null,
      error: 'Debe estar entre 0 y 99,99 % vol.',
    };
  }

  return { isValid: true, value: num, error: null };
}

export function formatServingTemperature(
  min: number | null | undefined,
  max?: number | null | undefined
): string {
  if (min == null || isNaN(min)) {
    return '—';
  }
  if (max != null && !isNaN(max) && max !== min) {
    return `${min}–${max} °C`;
  }
  return `${min} °C`;
}

export function parseServingTemperature(text: string | null | undefined): number | null {
  if (!text) return null;
  const match = text.match(/(\d+)/);
  if (!match) return null;
  const parsed = parseInt(match[1], 10);
  return isNaN(parsed) ? null : parsed;
}

export function formatCanonicalAging(amount: number, unit: AgingUnit): string {
  if (unit === 'months') {
    return amount === 1 ? '1 mes' : `${amount} meses`;
  }
  return amount === 1 ? '1 año' : `${amount} años`;
}

export function parseCanonicalAging(text: string | null | undefined): ParsedAging | null {
  if (!text) return null;
  const trimmed = text.trim();
  const match = trimmed.match(/^(\d+)\s+(mes|meses|año|años)$/i);
  if (!match) return null;

  const amount = Number(match[1]);
  if (!Number.isInteger(amount) || amount < 1 || amount > 99) {
    return null;
  }

  const rawUnit = match[2].toLowerCase();
  const unit: AgingUnit = rawUnit.startsWith('mes') ? 'months' : 'years';
  return { amount, unit };
}

export function validateAgingAmountInput(raw: string): {
  isValid: boolean;
  value: number | null;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { isValid: true, value: null, error: null };
  }

  if (!/^\d+$/.test(trimmed)) {
    return { isValid: false, value: null, error: 'Usá un entero entre 1 y 99.' };
  }

  const amount = Number(trimmed);
  if (amount < 1 || amount > 99) {
    return { isValid: false, value: null, error: 'Debe estar entre 1 y 99.' };
  }

  return { isValid: true, value: amount, error: null };
}

export function formatYear(value: number | null | undefined): string {
  if (value == null || isNaN(value)) {
    return String(new Date().getFullYear());
  }
  return String(value);
}

export function parseYear(text: string | number | null | undefined): number | null {
  if (text == null) return null;
  if (typeof text === 'number') return isNaN(text) ? null : text;
  const match = text.trim().match(/^(\d{4})$/);
  if (!match) return null;
  const parsed = parseInt(match[1], 10);
  return isNaN(parsed) ? null : parsed;
}
