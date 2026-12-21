using AyVino.Api.Features.WineryCatalog.Models;
using AyVino.Api.Features.WineryCatalog.Services;
using AyVino.Api.Features.Wines.Enums;

namespace AyVino.UnitTests;

public class WineCompletenessCalculatorTests
{
    private static WineryCatalogWineRow CompleteWine(int id = 1, string? description = "Gran reserva mendocino.") =>
        new(id, "Malbec Test", description, WineType.Red, SourceType.Official, 0m, 0);

    private static WineryCatalogVintageRow CompleteVintage(
        int id = 10,
        int wineId = 1,
        ApprovalStatus status = ApprovalStatus.Approved,
        int? year = 2021,
        Guid? imageId = null,
        decimal? alcohol = 14.5m,
        int? serving = 16,
        string? aging = "12 meses") =>
        new(
            id,
            wineId,
            year,
            alcohol,
            serving,
            aging,
            imageId ?? Guid.NewGuid(),
            status,
            DateTime.UtcNow,
            0m,
            0,
            18);

    [Fact]
    public void ComputeVintageAndWine_AllFieldsPresent_ReturnsEmptyMissingData()
    {
        var wine = CompleteWine();
        var vintage = CompleteVintage();
        var flags = new WineryCatalogVintageSensoryFlagsRow(vintage.Id, HasOak: true, HasPersistence: true);

        var vintageMissing = WineCompletenessCalculator.ComputeVintageMissingData(vintage, grapesCount: 1, flags);
        var wineMissing = WineCompletenessCalculator.ComputeWineMissingData(wine, pairingsCount: 2, [(vintage, vintageMissing)]);

        Assert.Empty(vintageMissing);
        Assert.Empty(wineMissing);
    }

    [Fact]
    public void ComputeVintageMissingData_IdentifiesEveryKey_IgnoringBodyTanninsAcidityFruit()
    {
        var emptyVintage = new WineryCatalogVintageRow(
            Id: 10,
            WineId: 1,
            Year: null,
            AlcoholContent: null,
            ServingTemperature: null,
            AgingAdvice: "   ",
            ImageId: null,
            ApprovalStatus: ApprovalStatus.Pending,
            RegisterDate: DateTime.UtcNow,
            RatingSum: 0m,
            ReviewCount: 0,
            ServingTemperatureMax: null);

        var missing = WineCompletenessCalculator.ComputeVintageMissingData(
            emptyVintage,
            grapesCount: 0,
            sensoryFlags: new WineryCatalogVintageSensoryFlagsRow(10, HasOak: false, HasPersistence: false));

        Assert.Equal(
            [
                WineCompletenessCalculator.YearKey,
                WineCompletenessCalculator.GrapesKey,
                WineCompletenessCalculator.ImageKey,
                WineCompletenessCalculator.AlcoholKey,
                WineCompletenessCalculator.ServingKey,
                WineCompletenessCalculator.AgingKey,
                WineCompletenessCalculator.OakKey,
                WineCompletenessCalculator.PersistenceKey,
            ],
            missing);
    }

    [Fact]
    public void Compute_RejectedVintage_IsIgnoredAndDoesNotPolluteWineMissingData()
    {
        var wine = CompleteWine();
        var approvedComplete = CompleteVintage(id: 10, status: ApprovalStatus.Approved);
        var rejectedEmpty = new WineryCatalogVintageRow(
            Id: 11,
            WineId: 1,
            Year: null,
            AlcoholContent: null,
            ServingTemperature: null,
            AgingAdvice: null,
            ImageId: null,
            ApprovalStatus: ApprovalStatus.Rejected,
            RegisterDate: DateTime.UtcNow,
            RatingSum: 0m,
            ReviewCount: 0);

        var approvedMissing = WineCompletenessCalculator.ComputeVintageMissingData(
            approvedComplete,
            grapesCount: 1,
            new WineryCatalogVintageSensoryFlagsRow(10, HasOak: true, HasPersistence: true));
        var rejectedMissing = WineCompletenessCalculator.ComputeVintageMissingData(
            rejectedEmpty,
            grapesCount: 0,
            sensoryFlags: null);

        Assert.Empty(rejectedMissing);

        var wineMissing = WineCompletenessCalculator.ComputeWineMissingData(
            wine,
            pairingsCount: 1,
            [(approvedComplete, approvedMissing), (rejectedEmpty, ["year", "image"])]);

        Assert.Empty(wineMissing);
    }

    [Fact]
    public void ComputeWineMissingData_DeduplicatesAcrossVintages_AndUsesStableCanonicalOrder()
    {
        var wine = CompleteWine(description: "  ");
        var v1 = new WineryCatalogVintageRow(10, 1, null, 14m, 16, null, null, ApprovalStatus.Approved, DateTime.UtcNow, 0m, 0);
        var v2 = new WineryCatalogVintageRow(11, 1, 2022, null, null, "10 meses", Guid.NewGuid(), ApprovalStatus.Pending, DateTime.UtcNow, 0m, 0);

        var m1 = WineCompletenessCalculator.ComputeVintageMissingData(v1, grapesCount: 0, sensoryFlags: new(10, HasOak: false, HasPersistence: true));
        var m2 = WineCompletenessCalculator.ComputeVintageMissingData(v2, grapesCount: 1, sensoryFlags: new(11, HasOak: true, HasPersistence: false));

        var wineMissing = WineCompletenessCalculator.ComputeWineMissingData(
            wine,
            pairingsCount: 0,
            [(v1, m1), (v2, m2)]);

        Assert.Equal(
            [
                WineCompletenessCalculator.YearKey,
                WineCompletenessCalculator.GrapesKey,
                WineCompletenessCalculator.DescriptionKey,
                WineCompletenessCalculator.ImageKey,
                WineCompletenessCalculator.AlcoholKey,
                WineCompletenessCalculator.ServingKey,
                WineCompletenessCalculator.AgingKey,
                WineCompletenessCalculator.PairingsKey,
                WineCompletenessCalculator.OakKey,
                WineCompletenessCalculator.PersistenceKey,
            ],
            wineMissing);
    }

    [Fact]
    public void ComputeWineMissingData_WineWithoutVintages_EvaluatesDescriptionAndPairingsOnly()
    {
        var missingWine = WineCompletenessCalculator.ComputeWineMissingData(
            CompleteWine(description: null),
            pairingsCount: 0,
            []);

        Assert.Equal([WineCompletenessCalculator.DescriptionKey, WineCompletenessCalculator.PairingsKey], missingWine);

        var completeWine = WineCompletenessCalculator.ComputeWineMissingData(
            CompleteWine(description: "Descripción válida"),
            pairingsCount: 1,
            []);

        Assert.Empty(completeWine);
    }
}
