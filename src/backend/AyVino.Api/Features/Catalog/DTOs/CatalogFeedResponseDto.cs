using AyVino.Api.Features.Wines.DTOs;

namespace AyVino.Api.Features.Catalog.DTOs;

public record CatalogFeedBlockDto(
    string Key,
    int? WineryId,
    string Name,
    string Region,
    Guid? LogoImageId,
    bool IsCommunity,
    int TotalWines,
    IReadOnlyList<CatalogWineItemDto> Wines);

public record CatalogFeedResponseDto(
    string Seed,
    int PageNumber,
    int PageSize,
    int TotalWineries,
    bool HasMore,
    IReadOnlyList<CatalogFeedBlockDto> Blocks);
