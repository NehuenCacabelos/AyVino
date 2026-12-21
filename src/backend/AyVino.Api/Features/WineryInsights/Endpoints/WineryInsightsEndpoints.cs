using System.Security.Claims;
using AyVino.Api.Common.Constants;
using AyVino.Api.Features.WineryInsights.Services;

namespace AyVino.Api.Features.WineryInsights.Endpoints;

public static class WineryInsightsEndpoints
{
    public static IEndpointRouteBuilder MapWineryInsightsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/wineries").WithTags("Winery Insights");

        group.MapGet("/me/ratings-overview", async (ClaimsPrincipal user, IWineryInsightsService service, CancellationToken ct) =>
        {
            var actor = user.GetActor();
            var overview = await service.GetRatingsOverviewAsync(actor.UserId, ct);
            return Results.Ok(overview);
        })
        .RequireAuthorization(AppPolicies.RequireWinery)
        .WithName("GetMyWineryRatingsOverview")
        .WithSummary("Devuelve el análisis de puntajes, reseñas y presencia en cavas de la bodega autenticada.");

        return app;
    }
}
