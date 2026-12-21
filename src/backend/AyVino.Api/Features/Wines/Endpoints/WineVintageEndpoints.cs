using System.Security.Claims;
using AyVino.Api.Common.Constants;
using AyVino.Api.Common.Extensions;
using AyVino.Api.Common.Security.Jwt;
using AyVino.Api.Features.Audit.Endpoints;
using AyVino.Api.Features.Audit.Enums;
using AyVino.Api.Features.Images.Services;
using AyVino.Api.Features.Wines.DTOs;
using AyVino.Api.Features.Wines.Services;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;

namespace AyVino.Api.Features.Wines.Endpoints;

public static class WineVintageEndpoints
{
    public static IEndpointRouteBuilder MapWineVintageEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/wines/{wineId:int}/vintages").WithTags("Wine Vintages");

        group.MapGet("/", async (int wineId, ClaimsPrincipal? user, IWineVintageService service, CancellationToken ct) =>
            Results.Ok(await service.GetAllByWineIdAsync(wineId, user.GetActorOrNull(), ct)))
            .WithName("GetWineVintages")
            .WithSummary("Lists all vintages of a wine label with their own rating (the 'other vintages' list, like Vivino).");

        group.MapGet("/{vintageId:int}", async (int wineId, int vintageId, ClaimsPrincipal? user, IWineVintageService service, CancellationToken ct) =>
            Results.Ok(await service.GetByIdAsync(wineId, vintageId, user.GetActorOrNull(), ct)))
            .WithName("GetWineVintageById")
            .WithSummary("Gets a single vintage with its grape blend and rating.");

        group.MapPost("/", async (int wineId, CreateWineVintageRequestDto request, ClaimsPrincipal user, IWineVintageService service, CancellationToken ct) =>
        {
            var created = await service.CreateAsync(wineId, request, user.GetActor(), ct);
            return Results.Created($"/api/wines/{wineId}/vintages/{created.Id}", created);
        })
            .RequireAuthorization()
            .WithName("CreateWineVintage")
            .WithSummary("Adds a new vintage (starts as Pending) to an existing wine label.");

        group.MapPut("/{vintageId:int}", async (int wineId, int vintageId, UpdateWineVintageRequestDto request, ClaimsPrincipal user, IWineVintageService service, CancellationToken ct) =>
            Results.Ok(await service.UpdateAsync(wineId, vintageId, request, user.GetActor(), ct)))
            .RequireAuthorization()
            .WithName("UpdateWineVintage")
            .WithSummary("Updates a vintage's data and replaces its grape blend.");

        group.MapPatch("/{vintageId:int}/status", async (int wineId, int vintageId, ChangeWineVintageStatusRequestDto request, ClaimsPrincipal user, IWineVintageService service, CancellationToken ct) =>
            Results.Ok(await service.ChangeStatusAsync(wineId, vintageId, request, user.GetActor(), ct)))
            .RequireAuthorization()
            .WithName("ChangeWineVintageStatus")
            .WithSummary("Changes a vintage's moderation status (Pending/Approved/Rejected) by an admin or the owning approved winery.")
            .WithAudit(AuditAction.VintageStatusChanged, "Vintage", idRouteKey: "vintageId", details: (ctx, res) => ctx.Arguments.OfType<ChangeWineVintageStatusRequestDto>().FirstOrDefault()?.Status);

        group.MapDelete("/{vintageId:int}", async (int wineId, int vintageId, ClaimsPrincipal user, IWineVintageService service, CancellationToken ct) =>
        {
            await service.DeleteAsync(wineId, vintageId, user.GetActor(), ct);
            return Results.NoContent();
        })
            .RequireAuthorization()
            .WithName("DeleteWineVintage")
            .WithSummary("Deletes a single vintage.")
            .WithAudit(AuditAction.VintageDeleted, "Vintage", idRouteKey: "vintageId");

        group.MapPost("/{vintageId:int}/detach", async (int wineId, int vintageId, ClaimsPrincipal user, IWineVintageService service, CancellationToken ct) =>
            Results.Ok(await service.DetachToCommunityAsync(wineId, vintageId, user.GetActor(), ct)))
            .RequireAuthorization()
            .WithName("DetachWineVintage")
            .WithSummary("Detaches a community or rejected vintage from an official winery wine into an independent community wine.")
            .WithAudit(AuditAction.VintageDetached, "Vintage", idRouteKey: "vintageId");

        group.MapPut("/{vintageId:int}/image", async (int wineId, int vintageId, IFormFile file, ClaimsPrincipal user, IImageOrchestrator imageOrchestrator, CancellationToken ct) =>
        {
            var actor = user.GetActor();
            var imageId = await imageOrchestrator.UploadVintageImageAsync(wineId, vintageId, file, actor, ct);
            return Results.Ok(new { imageId });
        })
            .RequireAuthorization()
            .DisableAntiforgery()
            .RequireRateLimiting("UploadLimit")
            .WithMetadata(new RequestSizeLimitAttribute(6 * 1024 * 1024))
            .WithName("UploadVintageImage")
            .WithSummary("Sube o reemplaza la imagen de una cosecha.");

        group.MapDelete("/{vintageId:int}/image", async (int wineId, int vintageId, ClaimsPrincipal user, IImageOrchestrator imageOrchestrator, CancellationToken ct) =>
        {
            var actor = user.GetActor();
            await imageOrchestrator.DeleteVintageImageAsync(wineId, vintageId, actor, ct);
            return Results.NoContent();
        })
            .RequireAuthorization()
            .WithName("DeleteVintageImage")
            .WithSummary("Elimina la imagen de una cosecha.");

        var adminGroup = app.MapGroup("/api/wine-vintages")
            .WithTags("Admin - Wine Vintages")
            .RequireAuthorization(AppPolicies.RequireAdmin);

        adminGroup.MapGet("/", async (HttpResponse response, IWineVintageService service, CancellationToken ct, int pageNumber = 1, int pageSize = 10, string? status = null, string? search = null) =>
        {
            var result = await service.GetPagedForAdminWithCountAsync(pageNumber, pageSize, status, search, ct);
            return response.OkWithTotalCount(result.Items, result.TotalCount);
        })
            .WithName("GetWineVintagesForAdmin")
            .WithSummary("Lists all wine vintages with optional moderation status filter for administrative review.");

        return app;
    }
}
