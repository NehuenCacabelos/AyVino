using AyVino.Api.Features.Locations.DTOs;
using AyVino.Api.Features.Locations.Services;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;

namespace AyVino.Api.Features.Locations.Endpoints;

public static class LocationEndpoints
{
    public static IEndpointRouteBuilder MapLocationEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/locations").WithTags("Locations");

        group.MapGet("/resolve", async (decimal lat, decimal lon, ILocationService locationService, CancellationToken ct) =>
            Results.Ok(await locationService.ResolveCoordinatesAsync(lat, lon, ct)))
            .AllowAnonymous()
            .RequireRateLimiting("MapResolveLimit")
            .WithName("ResolveLocationByCoordinates")
            .WithSummary("Resolves geographic coordinates (lat/lon) into official Argentine Province, Department and Location.");

        group.MapPost("/", async (CreateLocationRequestDto request, ILocationService locationService, CancellationToken ct) =>
        {
            var created = await locationService.CreateAsync(request, ct);
            return Results.Created($"/api/locations/{created.Id}", created);
        })
        .RequireAuthorization()
        .WithName("CreateLocation")
        .WithSummary("Creates a new location from an existing CityId");

        group.MapGet("/{id:int}", async (int id, ILocationService locationService, CancellationToken ct) =>
            Results.Ok(await locationService.GetByIdAsync(id, ct)))
            .WithName("GetLocationById")
            .WithSummary("Gets a location with its city/state names");

        group.MapGet("/", async (ILocationService locationService, CancellationToken ct, int pageNumber = 1, int pageSize = 10, int? stateId = null) =>
            Results.Ok(await locationService.GetAllAsync(pageNumber, pageSize, stateId, ct)))
            .WithName("GetAllLocations")
            .WithSummary("Gets a paginated list of locations with resolved city/state names, optionally filtered by stateId");    

        return app;
    }
}
