using AyVino.Api.Common.Exceptions;
using AyVino.Api.Features.WineryCatalog.Constants;
using AyVino.Api.Features.WineryInsights.DTOs;
using AyVino.Api.Features.WineryInsights.Repositories;

namespace AyVino.Api.Features.WineryInsights.Services;

public class WineryInsightsService(IWineryInsightsRepository repository) : IWineryInsightsService
{
    private const int RankingLimit = 10;
    private static readonly int[] DistributionStarsOrder = [5, 4, 3, 2, 1];

    public async Task<WineryRatingsOverviewDto> GetRatingsOverviewAsync(int userId, CancellationToken ct = default)
    {
        var winery = await repository.GetWineryByUserIdAsync(userId, ct)
            ?? throw new NotFoundException($"Winery for user {userId} not found.");

        var summaryRow = await repository.GetSummaryAsync(winery.Id, ct);
        var distributionRows = await repository.GetDistributionAsync(winery.Id, ct);
        var weeklyRows = await repository.GetReviewsByWeekAsync(winery.Id, ct);
        var topRatedRows = await repository.GetTopRatedWinesAsync(winery.Id, WineryCatalogConstants.MinReviewsForAverage, RankingLimit, ct);
        var mostReviewedRows = await repository.GetMostReviewedWinesAsync(winery.Id, RankingLimit, ct);
        var latestReviewsRows = await repository.GetLatestReviewsAsync(winery.Id, RankingLimit, ct);
        var mostInCellarsRows = await repository.GetMostInCellarsAsync(winery.Id, RankingLimit, ct);

        // El promedio general respeta el mismo umbral mínimo de reseñas que el catálogo oficial.
        decimal? averageRating = summaryRow.TotalReviews >= WineryCatalogConstants.MinReviewsForAverage
            ? Math.Round(summaryRow.RatingSum / summaryRow.TotalReviews, 1)
            : null;

        var summary = new WineryRatingsSummaryDto(
            AverageRating: averageRating,
            TotalReviews: summaryRow.TotalReviews,
            ReviewsLast30Days: summaryRow.ReviewsLast30Days,
            ReviewedWines: summaryRow.ReviewedWines);

        var countsByStar = distributionRows
            .GroupBy(r => r.Stars)
            .ToDictionary(g => g.Key, g => g.Sum(x => x.Count));

        var distribution = DistributionStarsOrder
            .Select(stars => new RatingDistributionItemDto(
                Stars: stars,
                Count: countsByStar.TryGetValue(stars, out var count) ? count : 0))
            .ToList();

        var reviewsByWeek = weeklyRows
            .OrderBy(w => w.WeekStart)
            .Select(w => new WeeklyReviewCountDto(w.WeekStart, w.Count))
            .ToList();

        var topRated = topRatedRows
            .Where(w => w.ReviewCount >= WineryCatalogConstants.MinReviewsForAverage)
            .OrderByDescending(w => (double)w.RatingSum / w.ReviewCount)
            .ThenByDescending(w => w.ReviewCount)
            .ThenBy(w => w.Name, StringComparer.OrdinalIgnoreCase)
            .ThenBy(w => w.WineId)
            .Take(RankingLimit)
            .Select(w => new WineryRankedWineDto(
                WineId: w.WineId,
                Name: w.Name,
                WineType: w.WineType.ToString(),
                Year: w.Year,
                ImageId: w.ImageId,
                AverageRating: Math.Round(w.RatingSum / w.ReviewCount, 1),
                ReviewCount: w.ReviewCount))
            .ToList();

        var mostReviewed = mostReviewedRows
            .Where(w => w.ReviewCount > 0)
            .OrderByDescending(w => w.ReviewCount)
            .ThenByDescending(w => (double)w.RatingSum / w.ReviewCount)
            .ThenBy(w => w.Name, StringComparer.OrdinalIgnoreCase)
            .ThenBy(w => w.WineId)
            .Take(RankingLimit)
            .Select(w => new WineryRankedWineDto(
                WineId: w.WineId,
                Name: w.Name,
                WineType: w.WineType.ToString(),
                Year: w.Year,
                ImageId: w.ImageId,
                AverageRating: w.ReviewCount >= WineryCatalogConstants.MinReviewsForAverage
                    ? Math.Round(w.RatingSum / w.ReviewCount, 1)
                    : null,
                ReviewCount: w.ReviewCount))
            .ToList();

        var latestReviews = latestReviewsRows
            .OrderByDescending(r => r.CreatedAt)
            .ThenByDescending(r => r.ReviewId)
            .Take(RankingLimit)
            .Select(r => new WineryLatestReviewDto(
                ReviewId: r.ReviewId,
                UserName: r.UserName,
                Rating: r.Rating,
                Comment: r.Comment,
                CreatedAt: r.CreatedAt,
                WineId: r.WineId,
                WineName: r.WineName,
                VintageYear: r.VintageYear))
            .ToList();

        var mostInCellars = mostInCellarsRows
            .OrderByDescending(c => c.UsersCount)
            .ThenByDescending(c => c.BottlesCount)
            .ThenBy(c => c.Name, StringComparer.OrdinalIgnoreCase)
            .ThenBy(c => c.WineId)
            .Take(RankingLimit)
            .Select(c => new WineryCellarWineDto(
                WineId: c.WineId,
                Name: c.Name,
                WineType: c.WineType.ToString(),
                Year: c.Year,
                ImageId: c.ImageId,
                UsersCount: c.UsersCount,
                BottlesCount: c.BottlesCount))
            .ToList();

        return new WineryRatingsOverviewDto(
            Summary: summary,
            Distribution: distribution,
            ReviewsByWeek: reviewsByWeek,
            TopRated: topRated,
            MostReviewed: mostReviewed,
            LatestReviews: latestReviews,
            MostInCellars: mostInCellars);
    }
}
