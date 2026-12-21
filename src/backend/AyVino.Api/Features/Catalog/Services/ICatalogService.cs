using AyVino.Api.Features.Catalog.DTOs;

namespace AyVino.Api.Features.Catalog.Services;

public interface ICatalogService
{
    Task<CatalogFiltersResponseDto> GetFiltersAsync(CancellationToken ct = default);

    Task<SearchSuggestionsResponseDto> GetSuggestionsAsync(
        string? q,
        int? grapeId = null,
        int? stateId = null,
        int? wineryId = null,
        CancellationToken ct = default);

    Task<CatalogFeedResponseDto> GetFeedAsync(
        string? seed,
        int pageNumber = 1,
        int pageSize = 4,
        int winesPerBlock = 12,
        CancellationToken ct = default);
}
