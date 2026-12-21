import { describe, it, expect } from 'vitest';
import {
  getTypeSensoryFallback,
  buildSensoryAttributes,
  getPendingSensoryAxes,
} from '@/features/wines/utils/sensoryUtils';
import type { VintageSensoryDto } from '@/features/wines/api/sensoryApi';

describe('sensoryUtils', () => {
  describe('getTypeSensoryFallback (exclusivo para vinos editoriales de demostración)', () => {
    it('devuelve el perfil de Tinto (Red)', () => {
      const result = getTypeSensoryFallback('Red');
      const map = Object.fromEntries(result.map((a) => [a.key, a.value]));

      expect(map).toEqual({
        body: 4.7,
        tannins: 4.8,
        acidity: 4.3,
        fruit: 4.4,
        oak: 4.1,
        persistence: 4.9,
      });
    });

    it('devuelve el perfil de Blanco (White) y Naranjo (Orange) idénticos', () => {
      const whiteResult = getTypeSensoryFallback('White');
      const orangeResult = getTypeSensoryFallback('Orange');
      expect(orangeResult.map((a) => a.value)).toEqual(whiteResult.map((a) => a.value));
    });

    it('devuelve el perfil de Rosado (Rose) y Espumoso (Sparkling)', () => {
      const roseMap = Object.fromEntries(getTypeSensoryFallback('Rose').map((a) => [a.key, a.value]));
      const sparklingMap = Object.fromEntries(
        getTypeSensoryFallback('Sparkling').map((a) => [a.key, a.value])
      );
      expect(roseMap.body).toBe(2.8);
      expect(sparklingMap.acidity).toBe(4.5);
    });
  });

  describe('buildSensoryAttributes (sin fallback por tipo)', () => {
    it('en lectura: usa el valor del servidor si Source != None, y si es None devuelve value null sin inventar', () => {
      const mockServer: VintageSensoryDto = {
        axes: [
          { key: 'body', value: 4.2, source: 'Winery', calculatedValue: 3.8 },
          { key: 'tannins', value: 3.5, source: 'Calculated', calculatedValue: 3.5 },
          { key: 'acidity', value: null, source: 'None', calculatedValue: null },
          { key: 'fruit', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
          { key: 'oak', value: null, source: 'None', calculatedValue: null },
          { key: 'persistence', value: null, source: 'None', calculatedValue: null },
        ],
      };

      const attributes = buildSensoryAttributes({
        type: 'Red',
        server: mockServer,
        isEditingOrNew: false,
      });

      const map = Object.fromEntries(attributes.map((a) => [a.key, { value: a.value, source: a.source }]));

      expect(map.body).toEqual({ value: 4.2, source: 'Winery' });
      expect(map.tannins).toEqual({ value: 3.5, source: 'Calculated' });
      expect(map.acidity).toEqual({ value: null, source: 'None' });
      expect(map.fruit).toEqual({ value: 4.0, source: 'Calculated' });
      expect(map.oak).toEqual({ value: null, source: 'None' });
      expect(map.persistence).toEqual({ value: null, source: 'None' });
    });

    it('en edición/alta: prioridad 1 manual (Winery), prioridad 2 preview (Calculated), sin dato -> null (None)', () => {
      const mockPreview: VintageSensoryDto = {
        axes: [
          { key: 'body', value: 3.8, source: 'Calculated', calculatedValue: 3.8 },
          { key: 'tannins', value: 3.6, source: 'Calculated', calculatedValue: 3.6 },
          { key: 'acidity', value: 3.2, source: 'Calculated', calculatedValue: 3.2 },
          { key: 'fruit', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
          { key: 'oak', value: null, source: 'None', calculatedValue: null },
          { key: 'persistence', value: null, source: 'None', calculatedValue: null },
        ],
      };

      const manual = {
        body: 4.9,
      };

      const attributes = buildSensoryAttributes({
        type: 'Red',
        manual,
        preview: mockPreview,
        isEditingOrNew: true,
      });

      const map = Object.fromEntries(
        attributes.map((a) => [
          a.key,
          { value: a.value, source: a.source, isManual: a.isManual, calculatedValue: a.calculatedValue },
        ])
      );

      expect(map.body).toEqual({ value: 4.9, source: 'Winery', isManual: true, calculatedValue: 3.8 });
      expect(map.tannins).toEqual({ value: 3.6, source: 'Calculated', isManual: false, calculatedValue: 3.6 });
      expect(map.acidity).toEqual({ value: 3.2, source: 'Calculated', isManual: false, calculatedValue: 3.2 });
      expect(map.fruit).toEqual({ value: 4.0, source: 'Calculated', isManual: false, calculatedValue: 4.0 });
      expect(map.oak).toEqual({ value: null, source: 'None', isManual: false, calculatedValue: null });
      expect(map.persistence).toEqual({ value: null, source: 'None', isManual: false, calculatedValue: null });
    });

    it('en edición/alta sin preview ni manual deja los 6 ejes en null (None) independientemente del tipo', () => {
      const attributes = buildSensoryAttributes({
        type: 'Red',
        manual: null,
        preview: null,
        isEditingOrNew: true,
      });

      expect(attributes).toHaveLength(6);
      expect(attributes.every((a) => a.value === null && a.source === 'None')).toBe(true);
    });
  });

  describe('getPendingSensoryAxes', () => {
    it('devuelve únicamente los ejes sin valor manual ni calculado', () => {
      const attributes = buildSensoryAttributes({
        type: 'Red',
        manual: { oak: 3.5 },
        preview: {
          axes: [
            { key: 'body', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
            { key: 'tannins', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
            { key: 'acidity', value: 3.0, source: 'Calculated', calculatedValue: 3.0 },
            { key: 'fruit', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
            { key: 'oak', value: null, source: 'None', calculatedValue: null },
            { key: 'persistence', value: null, source: 'None', calculatedValue: null },
          ],
        },
        isEditingOrNew: true,
      });

      const pending = getPendingSensoryAxes(attributes);
      expect(pending.map((a) => a.label)).toEqual(['Persistencia']);

      const complete = buildSensoryAttributes({
        type: 'Red',
        manual: { oak: 3.5, persistence: 4.2 },
        preview: {
          axes: [
            { key: 'body', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
            { key: 'tannins', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
            { key: 'acidity', value: 3.0, source: 'Calculated', calculatedValue: 3.0 },
            { key: 'fruit', value: 4.0, source: 'Calculated', calculatedValue: 4.0 },
            { key: 'oak', value: null, source: 'None', calculatedValue: null },
            { key: 'persistence', value: null, source: 'None', calculatedValue: null },
          ],
        },
        isEditingOrNew: true,
      });

      expect(getPendingSensoryAxes(complete)).toEqual([]);
    });
  });
});
