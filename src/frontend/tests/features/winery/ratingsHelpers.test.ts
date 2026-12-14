import { describe, it, expect } from 'vitest';
import {
  getAxisMax,
  getLeaderIndexes,
  resolveRankingTab,
} from '@/features/winery/utils/ratingsHelpers';

describe('ratingsHelpers', () => {
  describe('resolveRankingTab', () => {
    it('respeta la elección explícita del usuario independientemente de topRated', () => {
      expect(resolveRankingTab('most', [{ wineId: 1 }])).toBe('most');
      expect(resolveRankingTab('top', [])).toBe('top');
    });

    it('selecciona "top" cuando selected es null y topRated tiene elementos', () => {
      expect(resolveRankingTab(null, [{ wineId: 1 }])).toBe('top');
    });

    it('selecciona "most" cuando selected es null y topRated está vacío', () => {
      expect(resolveRankingTab(null, [])).toBe('most');
    });
  });

  describe('getAxisMax', () => {
    it('devuelve mínimo 1 cuando el arreglo está vacío o contiene solo ceros/negativos', () => {
      expect(getAxisMax([], 0.2)).toBe(1);
      expect(getAxisMax([0, 0, 0], 0.2)).toBe(1);
      expect(getAxisMax([-5, 0], 0.35)).toBe(1);
    });

    it('aplica el margen al valor mayor y respeta mínimo 1', () => {
      expect(getAxisMax([10, 4, 2], 0.2)).toBeCloseTo(12);
      expect(getAxisMax([10, 4], 0.35)).toBeCloseTo(13.5);
      expect(getAxisMax([0.5], 0.2)).toBe(1);
    });
  });

  describe('getLeaderIndexes', () => {
    it('devuelve [] cuando está vacío o todos los valores son cero', () => {
      expect(getLeaderIndexes([])).toEqual([]);
      expect(getLeaderIndexes([0, 0, 0])).toEqual([]);
    });

    it('devuelve el índice único del líder cuando hay un solo máximo', () => {
      expect(getLeaderIndexes([3, 12, 5, 1])).toEqual([1]);
    });

    it('devuelve todos los índices empatados cuando hay empate en el máximo positivo', () => {
      expect(getLeaderIndexes([8, 4, 8, 2, 8])).toEqual([0, 2, 4]);
    });
  });
});
