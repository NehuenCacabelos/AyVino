using System.Text.Json.Serialization;
using AyVino.Api.Common.Extensions;

namespace AyVino.Api.Features.WineryInsights.DTOs;

public record WineryRatingsSummaryDto(
    [property: JsonConverter(typeof(NullableDecimalOnePlaceJsonConverter))] decimal? AverageRating,
    int TotalReviews,
    int ReviewsLast30Days,
    int ReviewedWines);

public record RatingDistributionItemDto(
    int Stars,
    int Count);

public record WeeklyReviewCountDto(
    DateOnly WeekStart,
    int Count);

public record WineryRankedWineDto(
    int WineId,
    string Name,
    string WineType,
    int? Year,
    Guid? ImageId,
    [property: JsonConverter(typeof(NullableDecimalOnePlaceJsonConverter))] decimal? AverageRating,
    int ReviewCount);

public record WineryLatestReviewDto(
    int ReviewId,
    string UserName,
    [property: JsonConverter(typeof(DecimalOnePlaceJsonConverter))] decimal Rating,
    string? Comment,
    DateTime CreatedAt,
    int WineId,
    string WineName,
    int? VintageYear);

public record WineryCellarWineDto(
    int WineId,
    string Name,
    string WineType,
    int? Year,
    Guid? ImageId,
    int UsersCount,
    int BottlesCount);

public record WineryRatingsOverviewDto(
    WineryRatingsSummaryDto Summary,
    IReadOnlyList<RatingDistributionItemDto> Distribution,
    IReadOnlyList<WeeklyReviewCountDto> ReviewsByWeek,
    IReadOnlyList<WineryRankedWineDto> TopRated,
    IReadOnlyList<WineryRankedWineDto> MostReviewed,
    IReadOnlyList<WineryLatestReviewDto> LatestReviews,
    IReadOnlyList<WineryCellarWineDto> MostInCellars);
