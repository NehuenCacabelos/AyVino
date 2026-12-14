import { describe, it, expect } from 'vitest';
import {
  computeRecentFourWeeksComparison,
  formatWeekAxisLabel,
  formatWeekTooltip,
  getAxisMax,
  getLeaderIndexes,
  resolveRankingTab,
} from '@/features/winery/utils/ratingsHelpers';

const sampleWeeks = [
  { weekStart: '2026-09-21', count: 0 },
  { weekStart: '2026-09-28', count: 1 },
  { weekStart: '2026-10-05', count: 0 },
  { weekStart: '2026-10-12', count: 1 },
  { weekStart: '2026-10-19', count: 1 },
  { weekStart: '2026-10-26', count: 0 },
  { weekStart: '2026-11-02', count: 1 },
  { weekStart: '2026-11-09', count: 0 },
  { weekStart: '2026-11-16', count: 2 },
  { weekStart: '2026-11-23', count: 1 },
  { weekStart: '2026-11-30', count: 2 },
  { weekStart: '2026-12-07', count: 3 },
];

describe('ratingsHelpers', () => {
  describe('resolveRankingTab', () => {
    it('respeta la elección explícita del usuario independientemente de los datos', () => {
      expect(resolveRankingTab('most', [{ wineId: 1 }])).toBe('most');
      expect(resolveRankingTab('top', [])).toBe('top');
      expect(resolveRankingTab('cellars', [{ wineId: 1 }])).toBe('cellars');
    });

    it('selecciona "top" cuando selected es null y topRated tiene elementos', () => {
      expect(resolveRankingTab(null, [{ wineId: 1 }])).toBe('top');
    });

    it('selecciona "most" cuando selected es null y topRated está vacío', () => {
      expect(resolveRankingTab(null, [])).toBe('most');
    });

    it('cae en "cellars" si no hay reseñas pero sí hay presencia en cavas', () => {
      expect(resolveRankingTab(null, [], [], [{ wineId: 1 }])).toBe('cellars');
    });
  });

  describe('formatWeekAxisLabel y formatWeekTooltip', () => {
    it('formatea fechas ISO UTC a español corto', () => {
      expect(formatWeekAxisLabel('2026-10-14')).toBe('14 oct');
      expect(formatWeekTooltip('2026-12-07')).toBe('Semana del 7 dic');
    });
  });

  describe('computeRecentFourWeeksComparison', () => {
    it('devuelve null si hay menos de 8 semanas', () => {
      expect(computeRecentFourWeeksComparison(sampleWeeks.slice(0, 6))).toBeNull();
    });

    it('compara las últimas 4 semanas contra las 4 anteriores', () => {
      expect(computeRecentFourWeeksComparison(sampleWeeks)).toEqual({
        current4Weeks: 8,
        previous4Weeks: 2,
        delta: 6,
      });
    });
  });

  describe('getAxisMax y getLeaderIndexes', () => {
    it('calcula máximos y detecta empates correctamente', () => {
      expect(getAxisMax([], 0.2)).toBe(1);
      expect(getAxisMax([10, 4], 0.2)).toBeCloseTo(12);
      expect(getLeaderIndexes([8, 4, 8, 2])).toEqual([0, 2]);
    });
  });
});
