using System.Text.Json.Serialization;
using AyVino.Api.Common.Extensions;

namespace AyVino.Api.Features.WineryCatalog.DTOs;

public record WineryCatalogTotalsDto(
    int Labels,
    int Vintages,
    int VintagesApproved,
    int VintagesPending,
    int VintagesRejected,
    int LabelsIncomplete = 0);

public record WineryCatalogGrapeDto(
    int GrapeId,
    string GrapeName,
    decimal? Percentage);

public record WineryCatalogVintageDto(
    int Id,
    int? Year,
    decimal? AlcoholContent,
    int? ServingTemperature,
    string? AgingAdvice,
    Guid? ImageId,
    string ApprovalStatus,
    [property: JsonConverter(typeof(NullableDecimalOnePlaceJsonConverter))] decimal? AverageRating,
    int ReviewCount,
    DateTime RegisterDate,
    IReadOnlyList<WineryCatalogGrapeDto> Grapes,
    int? ServingTemperatureMax = null,
    IReadOnlyList<string>? MissingData = null)
{
    public IReadOnlyList<string> MissingData { get; init; } = MissingData ?? Array.Empty<string>();
}

public record WineryCatalogWineDto(
    int Id,
    string Name,
    string? Description,
    string WineType,
    string SourceType,
    [property: JsonConverter(typeof(NullableDecimalOnePlaceJsonConverter))] decimal? AverageRating,
    int ReviewCount,
    IReadOnlyList<WineryCatalogVintageDto> Vintages,
    IReadOnlyList<string>? MissingData = null,
    bool IsComplete = true)
{
    public IReadOnlyList<string> MissingData { get; init; } = MissingData ?? Array.Empty<string>();
}

public record WineryCatalogResponseDto(
    int WineryId,
    string WineryStatus,
    WineryCatalogTotalsDto Totals,
    bool HasMore,
    IReadOnlyList<WineryCatalogWineDto> Wines);
