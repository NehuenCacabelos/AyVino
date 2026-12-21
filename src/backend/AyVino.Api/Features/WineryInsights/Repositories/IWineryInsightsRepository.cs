using AyVino.Api.Features.WineryInsights.Models;

namespace AyVino.Api.Features.WineryInsights.Repositories;

public interface IWineryInsightsRepository
{
    Task<WineryInsightsOwnerWinery?> GetWineryByUserIdAsync(int userId, CancellationToken ct = default);
    Task<WineryRatingsSummaryRow> GetSummaryAsync(int wineryId, CancellationToken ct = default);
    Task<IReadOnlyList<RatingDistributionRow>> GetDistributionAsync(int wineryId, CancellationToken ct = default);
    Task<IReadOnlyList<WeeklyReviewCountRow>> GetReviewsByWeekAsync(int wineryId, CancellationToken ct = default);
    Task<IReadOnlyList<WineryRankedWineRow>> GetTopRatedWinesAsync(int wineryId, int minReviews, int limit, CancellationToken ct = default);
    Task<IReadOnlyList<WineryRankedWineRow>> GetMostReviewedWinesAsync(int wineryId, int limit, CancellationToken ct = default);
    Task<IReadOnlyList<WineryLatestReviewRow>> GetLatestReviewsAsync(int wineryId, int limit, CancellationToken ct = default);
    Task<IReadOnlyList<WineryCellarWineRow>> GetMostInCellarsAsync(int wineryId, int limit, CancellationToken ct = default);
}
