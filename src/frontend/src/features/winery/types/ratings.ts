export interface WineryRatingsSummaryDto {
  averageRating: number | null;
  totalReviews: number;
  reviewsLast30Days: number;
  reviewedWines: number;
}

export interface RatingDistributionItemDto {
  stars: number;
  count: number;
}

export interface WeeklyReviewCountDto {
  weekStart: string;
  count: number;
}

export interface WineryRankedWineDto {
  wineId: number;
  name: string;
  wineType: string;
  year: number | null;
  imageId: string | null;
  averageRating: number | null;
  reviewCount: number;
}

export interface WineryLatestReviewDto {
  reviewId: number;
  userName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  wineId: number;
  wineName: string;
  vintageYear: number | null;
}

export interface WineryCellarWineDto {
  wineId: number;
  name: string;
  wineType: string;
  year: number | null;
  imageId: string | null;
  usersCount: number;
  bottlesCount: number;
}

export interface WineryRatingsOverviewDto {
  summary: WineryRatingsSummaryDto;
  distribution: RatingDistributionItemDto[];
  reviewsByWeek: WeeklyReviewCountDto[];
  topRated: WineryRankedWineDto[];
  mostReviewed: WineryRankedWineDto[];
  latestReviews: WineryLatestReviewDto[];
  mostInCellars: WineryCellarWineDto[];
}
