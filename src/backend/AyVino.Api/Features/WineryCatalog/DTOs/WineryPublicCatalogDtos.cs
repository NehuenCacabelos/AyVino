using System.Text.Json.Serialization;
using AyVino.Api.Common.Extensions;

namespace AyVino.Api.Features.WineryCatalog.DTOs;

public record WineryPublicLocationDto(
    string? StateName,
    string? RegionName);

public record WineryPublicTotalsDto(
    int Labels,
    int Vintages);

public record WineryPublicProfileResponseDto(
    int Id,
    string Name,
    string? Description,
    int? FoundationYear,
    string? Website,
    string Status,
    DateTime RegisterDate,
    decimal? Latitude,
    decimal? Longitude,
    Guid? LogoImageId,
    Guid? BannerImageId,
    WineryPublicLocationDto? Location,
    int FollowersCount,
    bool? IsFollowedByMe,
    WineryPublicTotalsDto Totals,
    [property: JsonConverter(typeof(NullableDecimalOnePlaceJsonConverter))] decimal? AverageRating,
    int ReviewCount,
    bool IsPreview,
    bool IsOwner = false,
    string? Address = null);

public record WineryPublicGrapeFilterDto(
    int Id,
    string Name);

public record WineryPublicCatalogFiltersDto(
    IReadOnlyList<string> WineTypes,
    IReadOnlyList<WineryPublicGrapeFilterDto> Grapes,
    IReadOnlyList<int> Years);

public record WineryPublicCatalogGrapeDto(
    int GrapeId,
    string GrapeName,
    decimal? Percentage);

public record WineryPublicCatalogVintageDto(
    int Id,
    int? Year,
    decimal? AlcoholContent,
    int? ServingTemperature,
    string? AgingAdvice,
    Guid? ImageId,
    string ApprovalStatus,
    [property: JsonConverter(typeof(NullableDecimalOnePlaceJsonConverter))] decimal? AverageRating,
    int ReviewCount,
    IReadOnlyList<WineryPublicCatalogGrapeDto> Grapes,
    int? ServingTemperatureMax = null);

public record WineryPublicCatalogWineDto(
    int Id,
    string Name,
    string? Description,
    string WineType,
    string SourceType,
    [property: JsonConverter(typeof(NullableDecimalOnePlaceJsonConverter))] decimal? AverageRating,
    int ReviewCount,
    IReadOnlyList<WineryPublicCatalogVintageDto> Vintages);

public record WineryPublicCatalogResponseDto(
    IReadOnlyList<WineryPublicCatalogWineDto> Items,
    WineryPublicCatalogFiltersDto Filters,
    int PageNumber,
    int PageSize,
    int TotalCount,
    int TotalPages,
    bool HasPreviousPage,
    bool HasNextPage)
{
    public IReadOnlyList<WineryPublicCatalogWineDto> Wines => Items;
}
