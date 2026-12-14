import { describe, it, expect } from 'vitest';
import {
  buildCellarVsRatingPoints,
  buildWineTypePerformance,
  computeRecentFourWeeksComparison,
  formatWeekAxisLabel,
  formatWeekTooltip,
  getAxisMax,
  getLeaderIndexes,
  resolveRankingTab,
} from '@/features/winery/utils/ratingsHelpers';
import type { WineryCatalogResponseDto, WineryRatingsOverviewDto } from '@/features/winery/types';

const baseOverview: WineryRatingsOverviewDto = {
  summary: {
    averageRating: 4.3,
    totalReviews: 14,
    reviewsLast30Days: 6,
    reviewedWines: 3,
  },
  distribution: [],
  reviewsByWeek: [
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
  ],
  topRated: [
    {
      wineId: 1,
      name: 'Malbec Reserva',
      wineType: 'Red',
      year: 2021,
      imageId: null,
      averageRating: 4.6,
      reviewCount: 8,
    },
  ],
  mostReviewed: [
    {
      wineId: 1,
      name: 'Malbec Reserva',
      wineType: 'Red',
      year: 2021,
      imageId: null,
      averageRating: 4.6,
      reviewCount: 8,
    },
    {
      wineId: 2,
      name: 'Torrontés Altura',
      wineType: 'White',
      year: 2023,
      imageId: null,
      averageRating: null,
      reviewCount: 3,
    },
  ],
  latestReviews: [],
  mostInCellars: [
    {
      wineId: 1,
      name: 'Malbec Reserva',
      wineType: 'Red',
      year: 2021,
      imageId: null,
      usersCount: 10,
      bottlesCount: 24,
    },
    {
      wineId: 2,
      name: 'Torrontés Altura',
      wineType: 'White',
      year: 2023,
      imageId: null,
      usersCount: 4,
      bottlesCount: 6,
    },
  ],
};

const sampleCatalog: WineryCatalogResponseDto = {
  wineryId: 9,
  wineryStatus: 'Approved',
  totals: {
    labels: 4,
    vintages: 5,
    vintagesApproved: 5,
    vintagesPending: 0,
    vintagesRejected: 0,
    labelsIncomplete: 0,
  },
  hasMore: false,
  wines: [
    {
      id: 1,
      name: 'Malbec Reserva',
      description: null,
      wineType: 'Red',
      sourceType: 'Winery',
      averageRating: 4.6,
      reviewCount: 8,
      vintages: [],
      missingData: [],
      isComplete: true,
    },
    {
      id: 2,
      name: 'Torrontés Altura',
      description: null,
      wineType: 'White',
      sourceType: 'Winery',
      averageRating: null,
      reviewCount: 3,
      vintages: [],
      missingData: [],
      isComplete: true,
    },
    {
      id: 3,
      name: 'Cabernet Franc',
      description: null,
      wineType: 'Red',
      sourceType: 'Winery',
      averageRating: 4.0,
      reviewCount: 5,
      vintages: [],
      missingData: [],
      isComplete: true,
    },
  ],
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
    it('formatea fechas ISO UTC a español corto', () => {
      expect(formatWeekAxisLabel('2026-10-14')).toBe('14 oct');
      expect(formatWeekTooltip('2026-12-07')).toBe('Semana del 7 dic');
    });
  });

  describe('computeRecentFourWeeksComparison', () => {
    it('devuelve null si hay menos de 8 semanas', () => {
      expect(computeRecentFourWeeksComparison(baseOverview.reviewsByWeek.slice(0, 6))).toBeNull();
    });

    it('compara las últimas 4 semanas contra las 4 anteriores', () => {
      expect(computeRecentFourWeeksComparison(baseOverview.reviewsByWeek)).toEqual({
        current4Weeks: 8,
        previous4Weeks: 2,
        delta: 6,
      });
    });
  });

  describe('buildWineTypePerformance', () => {
    it('consolida reseñas, cavas y promedio ponderado usando el catálogo completo', () => {
      const result = buildWineTypePerformance(baseOverview, sampleCatalog);
      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({
        wineType: 'Red',
        label: 'Tinto',
        winesCount: 2,
        reviewCount: 13,
        weightedRating: 4.4,
        cellarsCount: 10,
        bottlesCount: 24,
      });
      expect(result[1]).toMatchObject({
        wineType: 'White',
        label: 'Blanco',
        winesCount: 1,
        reviewCount: 3,
        weightedRating: null,
        cellarsCount: 4,
        bottlesCount: 6,
      });
    });

    it('funciona como respaldo cuando catalog es null', () => {
      const result = buildWineTypePerformance(baseOverview, null);
      expect(result.map((item) => item.label)).toEqual(['Tinto', 'Blanco']);
    });
  });

  describe('buildCellarVsRatingPoints', () => {
    it('usa modo "rating" cuando existen vinos con promedio publicado', () => {
      const dataset = buildCellarVsRatingPoints(baseOverview, sampleCatalog);
      expect(dataset.mode).toBe('rating');
      expect(dataset.points.map((p) => p.wineId)).toEqual([1, 3]);
      expect(dataset.points[0]).toMatchObject({
        name: 'Malbec Reserva',
        usersCount: 10,
        bottlesCount: 24,
        yValue: 4.6,
      });
    });

    it('cae en modo "reviews" cuando ninguna etiqueta alcanzó todavía 5 reseñas', () => {
      const unratedOverview: WineryRatingsOverviewDto = {
        ...baseOverview,
        topRated: [],
        mostReviewed: [
          {
            wineId: 2,
            name: 'Torrontés Altura',
            wineType: 'White',
            year: 2023,
            imageId: null,
            averageRating: null,
            reviewCount: 3,
          },
        ],
        mostInCellars: [
          {
            wineId: 2,
            name: 'Torrontés Altura',
            wineType: 'White',
            year: 2023,
            imageId: null,
            usersCount: 4,
            bottlesCount: 6,
          },
        ],
      };

      const dataset = buildCellarVsRatingPoints(unratedOverview, null);
      expect(dataset.mode).toBe('reviews');
      expect(dataset.points).toHaveLength(1);
      expect(dataset.points[0]).toMatchObject({
        wineId: 2,
        usersCount: 4,
        reviewCount: 3,
        yValue: 3,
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
