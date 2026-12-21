using AyVino.Api.Features.Wineries.Enums;
using AyVino.Api.Features.Wines.Enums;

namespace AyVino.Api.Features.WineryInsights.Models;

public record WineryInsightsOwnerWinery(int Id, WineryStatus Status)
{
    public WineryInsightsOwnerWinery() : this(0, WineryStatus.Pending) { }
}

public record WineryRatingsSummaryRow(
    decimal RatingSum,
    int TotalReviews,
    int ReviewsLast30Days,
    int ReviewedWines)
{
    public WineryRatingsSummaryRow() : this(0m, 0, 0, 0) { }
}

public record RatingDistributionRow(
    int Stars,
    int Count)
{
    public RatingDistributionRow() : this(0, 0) { }
}

public record WeeklyReviewCountRow(
    DateOnly WeekStart,
    int Count)
{
    public WeeklyReviewCountRow() : this(default, 0) { }
}

public record WineryRankedWineRow(
    int WineId,
    string Name,
    WineType WineType,
    int? Year,
    Guid? ImageId,
    decimal RatingSum,
    int ReviewCount)
{
    public WineryRankedWineRow() : this(0, string.Empty, WineType.Red, null, null, 0m, 0) { }
}

public record WineryLatestReviewRow(
    int ReviewId,
    string UserName,
    decimal Rating,
    string? Comment,
    DateTime CreatedAt,
    int WineId,
    string WineName,
    int? VintageYear)
{
    public WineryLatestReviewRow() : this(0, string.Empty, 0m, null, default, 0, string.Empty, null) { }
}

public record WineryCellarWineRow(
    int WineId,
    string Name,
    WineType WineType,
    int? Year,
    Guid? ImageId,
    int UsersCount,
    int BottlesCount)
{
    public WineryCellarWineRow() : this(0, string.Empty, WineType.Red, null, null, 0, 0) { }
}
