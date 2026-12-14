using System.Reflection;
using System.Text.Json;
using System.Text.Json.Serialization;
using AyVino.Api.Common.Exceptions;
using AyVino.Api.Features.Wineries.Enums;
using AyVino.Api.Features.WineryInsights.DTOs;
using AyVino.Api.Features.WineryInsights.Models;
using AyVino.Api.Features.WineryInsights.Repositories;
using AyVino.Api.Features.WineryInsights.Services;
using AyVino.Api.Features.Wines.Enums;
using NSubstitute;
using Xunit;

namespace AyVino.UnitTests;

public class WineryInsightsTests
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly IWineryInsightsRepository _repository = Substitute.For<IWineryInsightsRepository>();
    private readonly WineryInsightsService _service;

    public WineryInsightsTests()
    {
        _service = new WineryInsightsService(_repository);
    }

    private void SetupEmptyDefaults(int wineryId)
    {
        _repository.GetSummaryAsync(wineryId, Arg.Any<CancellationToken>())
            .Returns(new WineryRatingsSummaryRow(0m, 0, 0, 0));
        _repository.GetDistributionAsync(wineryId, Arg.Any<CancellationToken>())
            .Returns(Array.Empty<RatingDistributionRow>());
        _repository.GetReviewsByWeekAsync(wineryId, Arg.Any<CancellationToken>())
            .Returns(Array.Empty<WeeklyReviewCountRow>());
        _repository.GetTopRatedWinesAsync(wineryId, 5, 10, Arg.Any<CancellationToken>())
            .Returns(Array.Empty<WineryRankedWineRow>());
        _repository.GetMostReviewedWinesAsync(wineryId, 10, Arg.Any<CancellationToken>())
            .Returns(Array.Empty<WineryRankedWineRow>());
        _repository.GetLatestReviewsAsync(wineryId, 10, Arg.Any<CancellationToken>())
            .Returns(Array.Empty<WineryLatestReviewRow>());
        _repository.GetMostInCellarsAsync(wineryId, 10, Arg.Any<CancellationToken>())
            .Returns(Array.Empty<WineryCellarWineRow>());
    }

    [Fact]
    public async Task GetRatingsOverviewAsync_UserWithoutWinery_ThrowsNotFoundException()
    {
        _repository.GetWineryByUserIdAsync(42, Arg.Any<CancellationToken>())
            .Returns((WineryInsightsOwnerWinery?)null);

        await Assert.ThrowsAsync<NotFoundException>(() => _service.GetRatingsOverviewAsync(42));
    }

    [Fact]
    public async Task GetRatingsOverviewAsync_WineryWithoutReviewsOrPending_ReturnsZerosAndEmptyLists()
    {
        _repository.GetWineryByUserIdAsync(7, Arg.Any<CancellationToken>())
            .Returns(new WineryInsightsOwnerWinery(10, WineryStatus.Pending));
        SetupEmptyDefaults(10);

        var startWeek = new DateOnly(2026, 9, 28);
        var weeks = Enumerable.Range(0, 12)
            .Select(i => new WeeklyReviewCountRow(startWeek.AddDays(i * 7), 0))
            .ToList();
        _repository.GetReviewsByWeekAsync(10, Arg.Any<CancellationToken>()).Returns(weeks);

        var result = await _service.GetRatingsOverviewAsync(7);

        Assert.Null(result.Summary.AverageRating);
        Assert.Equal(0, result.Summary.TotalReviews);
        Assert.Equal(0, result.Summary.ReviewsLast30Days);
        Assert.Equal(0, result.Summary.ReviewedWines);

        Assert.Equal([5, 4, 3, 2, 1], result.Distribution.Select(d => d.Stars).ToArray());
        Assert.All(result.Distribution, d => Assert.Equal(0, d.Count));

        Assert.Equal(12, result.ReviewsByWeek.Count);
        Assert.All(result.ReviewsByWeek, w => Assert.Equal(0, w.Count));

        Assert.Empty(result.TopRated);
        Assert.Empty(result.MostReviewed);
        Assert.Empty(result.LatestReviews);
        Assert.Empty(result.MostInCellars);
    }

    [Fact]
    public async Task GetRatingsOverviewAsync_LessThanFiveReviews_ReturnsNullAverageRating()
    {
        _repository.GetWineryByUserIdAsync(7, Arg.Any<CancellationToken>())
            .Returns(new WineryInsightsOwnerWinery(10, WineryStatus.Approved));
        SetupEmptyDefaults(10);

        _repository.GetSummaryAsync(10, Arg.Any<CancellationToken>())
            .Returns(new WineryRatingsSummaryRow(18.0m, 4, 4, 2));
        _repository.GetDistributionAsync(10, Arg.Any<CancellationToken>())
            .Returns(new List<RatingDistributionRow> { new(5, 2), new(4, 2) });

        var result = await _service.GetRatingsOverviewAsync(7);

        Assert.Null(result.Summary.AverageRating);
        Assert.Equal(4, result.Summary.TotalReviews);
        Assert.Equal(4, result.Summary.ReviewsLast30Days);
        Assert.Equal(2, result.Summary.ReviewedWines);

        Assert.Equal([2, 2, 0, 0, 0], result.Distribution.Select(d => d.Count).ToArray());
    }

    [Fact]
    public async Task GetRatingsOverviewAsync_FiveOrMoreReviews_ComputesAverageAndOrdersListsWithLimitTen()
    {
        _repository.GetWineryByUserIdAsync(9, Arg.Any<CancellationToken>())
            .Returns(new WineryInsightsOwnerWinery(20, WineryStatus.Approved));
        SetupEmptyDefaults(20);

        _repository.GetSummaryAsync(20, Arg.Any<CancellationToken>())
            .Returns(new WineryRatingsSummaryRow(23.7m, 5, 3, 2));

        _repository.GetDistributionAsync(20, Arg.Any<CancellationToken>())
            .Returns(new List<RatingDistributionRow>
            {
                new(5, 3),
                new(4, 1),
                new(3, 1)
            });

        var baseWeek = new DateOnly(2026, 9, 28);
        var unorderedWeeks = Enumerable.Range(0, 12)
            .Reverse()
            .Select(i => new WeeklyReviewCountRow(baseWeek.AddDays(i * 7), i == 11 ? 3 : 0))
            .ToList();
        _repository.GetReviewsByWeekAsync(20, Arg.Any<CancellationToken>()).Returns(unorderedWeeks);

        // 12 candidatos para verificar filtro >= 5, orden y límite de 10
        var topCandidates = Enumerable.Range(1, 11)
            .Select(i => new WineryRankedWineRow(
                WineId: i,
                Name: $"Vino {i:00}",
                WineType: WineType.Red,
                Year: 2020 + (i % 3),
                ImageId: Guid.NewGuid(),
                RatingSum: 20m + i * 0.5m,
                ReviewCount: 5))
            .Append(new WineryRankedWineRow(99, "Poco Reseñado", WineType.White, 2023, null, 20m, 4))
            .ToList();
        _repository.GetTopRatedWinesAsync(20, 5, 10, Arg.Any<CancellationToken>()).Returns(topCandidates);

        var mostReviewedCandidates = new List<WineryRankedWineRow>
        {
            new(201, "Vino Cuatro Reseñas", WineType.Rose, 2022, null, 18.0m, 4),
            new(202, "Vino Seis Reseñas", WineType.Red, 2021, Guid.NewGuid(), 27.6m, 6),
        };
        _repository.GetMostReviewedWinesAsync(20, 10, Arg.Any<CancellationToken>()).Returns(mostReviewedCandidates);

        var latestReviews = Enumerable.Range(1, 12)
            .Select(i => new WineryLatestReviewRow(
                ReviewId: i,
                UserName: $"catador{i}",
                Rating: 4.5m,
                Comment: i % 2 == 0 ? $"Nota {i}" : null,
                CreatedAt: new DateTime(2026, 12, 1, 12, 0, 0, DateTimeKind.Utc).AddMinutes(i),
                WineId: 100 + i,
                WineName: $"Etiqueta {i}",
                VintageYear: 2021))
            .ToList();
        _repository.GetLatestReviewsAsync(20, 10, Arg.Any<CancellationToken>()).Returns(latestReviews);

        var cellars = new List<WineryCellarWineRow>
        {
            new(301, "Cava B", WineType.White, 2020, null, 4, 12),
            new(302, "Cava A", WineType.Red, 2021, Guid.NewGuid(), 8, 10),
        };
        _repository.GetMostInCellarsAsync(20, 10, Arg.Any<CancellationToken>()).Returns(cellars);

        var result = await _service.GetRatingsOverviewAsync(9);

        Assert.Equal(4.7m, result.Summary.AverageRating);
        Assert.Equal([3, 1, 1, 0, 0], result.Distribution.Select(d => d.Count).ToArray());

        Assert.Equal(12, result.ReviewsByWeek.Count);
        Assert.True(result.ReviewsByWeek.Zip(result.ReviewsByWeek.Skip(1), (a, b) => a.WeekStart <= b.WeekStart).All(x => x));

        Assert.Equal(10, result.TopRated.Count);
        Assert.DoesNotContain(result.TopRated, w => w.WineId == 99);
        Assert.Equal(11, result.TopRated[0].WineId);

        Assert.Equal(2, result.MostReviewed.Count);
        Assert.Equal(202, result.MostReviewed[0].WineId);
        Assert.Equal(4.6m, result.MostReviewed[0].AverageRating);
        Assert.Equal(201, result.MostReviewed[1].WineId);
        Assert.Null(result.MostReviewed[1].AverageRating);

        Assert.Equal(10, result.LatestReviews.Count);
        Assert.Equal(12, result.LatestReviews[0].ReviewId);

        Assert.Equal(2, result.MostInCellars.Count);
        Assert.Equal(302, result.MostInCellars[0].WineId);
        Assert.Equal(8, result.MostInCellars[0].UsersCount);
        Assert.Equal(10, result.MostInCellars[0].BottlesCount);
    }

    [Fact]
    public void SerializationContract_UsesCamelCaseAndNeverExposesCellarUserIdentifiers()
    {
        var imageId = Guid.Parse("11111111-2222-3333-4444-555555555555");
        var dto = new WineryRatingsOverviewDto(
            Summary: new WineryRatingsSummaryDto(4.5m, 10, 4, 2),
            Distribution: [new(5, 6), new(4, 4), new(3, 0), new(2, 0), new(1, 0)],
            ReviewsByWeek: [new(new DateOnly(2026, 12, 7), 4)],
            TopRated: [new(1, "Malbec Reserva", "Red", 2021, imageId, 4.5m, 6)],
            MostReviewed: [new(2, "Torrontés", "White", 2023, null, null, 4)],
            LatestReviews: [new(99, "sommelier", 4.0m, "Gran cuerpo", new DateTime(2026, 12, 10, 18, 0, 0, DateTimeKind.Utc), 1, "Malbec Reserva", 2021)],
            MostInCellars: [new(1, "Malbec Reserva", "Red", 2021, imageId, 12, 27)]);

        var json = JsonSerializer.Serialize(dto, JsonOptions);
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;

        Assert.True(root.TryGetProperty("summary", out var summaryEl));
        Assert.Equal(4.5m, summaryEl.GetProperty("averageRating").GetDecimal());
        Assert.True(root.TryGetProperty("distribution", out _));
        Assert.True(root.TryGetProperty("reviewsByWeek", out var weeksEl));
        Assert.Equal("2026-12-07", weeksEl[0].GetProperty("weekStart").GetString());
        Assert.True(root.TryGetProperty("topRated", out _));
        Assert.True(root.TryGetProperty("mostReviewed", out var mostReviewedEl));
        Assert.Equal(JsonValueKind.Null, mostReviewedEl[0].GetProperty("averageRating").ValueKind);
        Assert.True(root.TryGetProperty("latestReviews", out _));
        Assert.True(root.TryGetProperty("mostInCellars", out var cellarsEl));

        var cellarItem = cellarsEl[0];
        var cellarKeys = cellarItem.EnumerateObject().Select(p => p.Name).ToHashSet(StringComparer.OrdinalIgnoreCase);
        Assert.DoesNotContain("userId", cellarKeys);
        Assert.DoesNotContain("userName", cellarKeys);
        Assert.DoesNotContain("ownerId", cellarKeys);
        Assert.Contains("usersCount", cellarKeys);
        Assert.Contains("bottlesCount", cellarKeys);

        // Validar también por reflexión que el tipo DTO de cavas no tenga propiedades de identidad de usuario
        var cellarDtoProps = typeof(WineryCellarWineDto)
            .GetProperties(BindingFlags.Public | BindingFlags.Instance)
            .Select(p => p.Name)
            .ToArray();
        Assert.DoesNotContain(cellarDtoProps, name =>
            name.Contains("UserId", StringComparison.OrdinalIgnoreCase) ||
            name.Contains("UserName", StringComparison.OrdinalIgnoreCase) ||
            name.Contains("Owner", StringComparison.OrdinalIgnoreCase));
    }
}
