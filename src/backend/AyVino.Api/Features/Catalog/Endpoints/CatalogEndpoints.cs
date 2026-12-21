using AyVino.Api.Features.Catalog.Services;

namespace AyVino.Api.Features.Catalog.Endpoints;

public static class CatalogEndpoints
{
    public static IEndpointRouteBuilder MapCatalogEndpoints(this IEndpointRouteBuilder app)
    {
        var catalogGroup = app.MapGroup("/api/catalog")
            .WithTags("Catalog")
            .RequireRateLimiting("SearchLimit");

        catalogGroup.MapGet("/filters", async (ICatalogService service, CancellationToken ct) =>
            Results.Ok(await service.GetFiltersAsync(ct)))
            .AllowAnonymous()
            .WithName("GetCatalogFilters")
            .WithSummary("Obtiene los filtros de uvas, provincias y bodegas con cantidad de vinos visibles.");

        catalogGroup.MapGet("/feed", async (
            string? seed,
            int? pageNumber,
            int? pageSize,
            int? winesPerBlock,
            ICatalogService service,
            CancellationToken ct) =>
            Results.Ok(await service.GetFeedAsync(
                seed,
                pageNumber.GetValueOrDefault(1),
                pageSize.GetValueOrDefault(4),
                winesPerBlock.GetValueOrDefault(12),
                ct)))
            .AllowAnonymous()
            .WithName("GetCatalogFeed")
            .WithSummary("Obtiene el feed paginado de bodegas rotadas aleatoriamente por seed, incluyendo el bloque fijo de Vinos de la Comunidad en la página 1.");

        var searchGroup = app.MapGroup("/api/search")
            .WithTags("Search")
            .RequireRateLimiting("SearchLimit");

        searchGroup.MapGet("/suggestions", async (
            string? q,
            int? grapeId,
            int? stateId,
            int? wineryId,
            ICatalogService service,
            CancellationToken ct) =>
            Results.Ok(await service.GetSuggestionsAsync(q, grapeId, stateId, wineryId, ct)))
            .AllowAnonymous()
            .WithName("GetSearchSuggestions")
            .WithSummary("Devuelve sugerencias agrupadas de vinos, bodegas, uvas y regiones.");

        return app;
    }
}
