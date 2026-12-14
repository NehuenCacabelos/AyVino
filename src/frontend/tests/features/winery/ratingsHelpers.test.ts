import { describe, it, expect } from 'vitest';
import {
  computeLatestWeekComparison,
  formatWeekAxisLabel,
  formatWeekTooltip,
  getAxisMax,
  getLeaderIndexes,
  getStableRankingRowHeightPx,
  resolveRankingTab,
} from '@/features/winery/utils/ratingsHelpers';
import type { WineryRatingsOverviewDto } from '@/features/winery/types';

const sampleWeeks = [
  { weekStart: '2026-11-30', count: 2 },
  { weekStart: '2026-12-07', count: 5 },
];

const emptyOverview: WineryRatingsOverviewDto = {
  summary: {
    averageRating: null,
    totalReviews: 0,
    reviewsLast30Days: 0,
    reviewedWines: 0,
  },
  distribution: [],
  reviewsByWeek: [],
  topRated: [],
  mostReviewed: [],
  latestReviews: [],
  mostInCellars: [],
};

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
    it('formatea fechas ISO UTC en eje compacto D/M y tooltip legible', () => {
      expect(formatWeekAxisLabel('2026-09-28')).toBe('28/9');
      expect(formatWeekAxisLabel('2026-12-14')).toBe('14/12');
      expect(formatWeekTooltip('2026-12-07')).toBe('Semana del 7 dic');
    });
  });

  describe('computeLatestWeekComparison', () => {
    it('devuelve null si hay menos de 2 semanas', () => {
      expect(computeLatestWeekComparison(sampleWeeks.slice(0, 1))).toBeNull();
    });

    it('compara la última semana frente a la semana anterior', () => {
      expect(computeLatestWeekComparison(sampleWeeks)).toEqual({
        currentWeek: 5,
        previousWeek: 2,
        delta: 3,
      });
    });
  });

  describe('getStableRankingRowHeightPx', () => {
    it('mantiene altura mínima y tope usando la pestaña más larga para no cambiar al alternar solapas', () => {
      expect(getStableRankingRowHeightPx(emptyOverview)).toBe(380);

      const withSixReviewedAndFourCellars: WineryRatingsOverviewDto = {
        ...emptyOverview,
        mostReviewed: Array.from({ length: 6 }, (_, i) => ({
          wineId: i + 1,
          name: `Vino ${i}`,
          wineType: 'Red',
          year: 2022,
          imageId: null,
          averageRating: null,
          reviewCount: 1,
        })),
        mostInCellars: Array.from({ length: 4 }, (_, i) => ({
          wineId: i + 1,
          name: `Vino ${i}`,
          wineType: 'Red',
          year: 2022,
          imageId: null,
          usersCount: 2,
          bottlesCount: 3,
        })),
      };

      expect(getStableRankingRowHeightPx(withSixReviewedAndFourCellars)).toBe(640);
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
