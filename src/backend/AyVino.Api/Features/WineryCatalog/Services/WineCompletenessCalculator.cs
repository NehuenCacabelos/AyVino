using AyVino.Api.Features.WineryCatalog.Models;
using AyVino.Api.Features.Wines.Enums;

namespace AyVino.Api.Features.WineryCatalog.Services;

/// <summary>
/// Calculadora pura y determinista de datos faltantes para vinos y cosechas del catálogo de bodega.
/// </summary>
public static class WineCompletenessCalculator
{
    public const string YearKey = "year";
    public const string GrapesKey = "grapes";
    public const string DescriptionKey = "description";
    public const string ImageKey = "image";
    public const string AlcoholKey = "alcohol";
    public const string ServingKey = "serving";
    public const string AgingKey = "aging";
    public const string PairingsKey = "pairings";
    public const string OakKey = "oak";
    public const string PersistenceKey = "persistence";

    private static readonly string[] OrderedKeys =
    [
        YearKey,
        GrapesKey,
        DescriptionKey,
        ImageKey,
        AlcoholKey,
        ServingKey,
        AgingKey,
        PairingsKey,
        OakKey,
        PersistenceKey,
    ];

    public static IReadOnlyList<string> ComputeVintageMissingData(
        WineryCatalogVintageRow vintage,
        int grapesCount,
        WineryCatalogVintageSensoryFlagsRow? sensoryFlags)
    {
        // Las cosechas rechazadas no cuentan ni aportan faltantes al catálogo activo de la bodega.
        if (vintage.ApprovalStatus == ApprovalStatus.Rejected)
        {
            return Array.Empty<string>();
        }

        var missing = new List<string>(8);

        if (!vintage.Year.HasValue)
            missing.Add(YearKey);

        if (grapesCount <= 0)
            missing.Add(GrapesKey);

        if (!vintage.ImageId.HasValue)
            missing.Add(ImageKey);

        if (!vintage.AlcoholContent.HasValue)
            missing.Add(AlcoholKey);

        if (!vintage.ServingTemperature.HasValue)
            missing.Add(ServingKey);

        if (string.IsNullOrWhiteSpace(vintage.AgingAdvice))
            missing.Add(AgingKey);

        if (sensoryFlags is null || !sensoryFlags.HasOak)
            missing.Add(OakKey);

        if (sensoryFlags is null || !sensoryFlags.HasPersistence)
            missing.Add(PersistenceKey);

        return missing;
    }

    public static IReadOnlyList<string> ComputeWineMissingData(
        WineryCatalogWineRow wine,
        int pairingsCount,
        IEnumerable<(WineryCatalogVintageRow Vintage, IReadOnlyList<string> MissingData)> vintages)
    {
        var missingSet = new HashSet<string>(StringComparer.Ordinal);

        if (string.IsNullOrWhiteSpace(wine.Description))
            missingSet.Add(DescriptionKey);

        if (pairingsCount <= 0)
            missingSet.Add(PairingsKey);

        foreach (var (vintage, vintageMissing) in vintages)
        {
            if (vintage.ApprovalStatus == ApprovalStatus.Rejected)
                continue;

            foreach (var key in vintageMissing)
            {
                missingSet.Add(key);
            }
        }

        if (missingSet.Count == 0)
        {
            return Array.Empty<string>();
        }

        var ordered = new List<string>(missingSet.Count);
        foreach (var key in OrderedKeys)
        {
            if (missingSet.Contains(key))
            {
                ordered.Add(key);
            }
        }

        return ordered;
    }
}
