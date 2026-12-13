using AyVino.Api.Features.WineryInsights.DTOs;

namespace AyVino.Api.Features.WineryInsights.Services;

public interface IWineryInsightsService
{
    Task<WineryRatingsOverviewDto> GetRatingsOverviewAsync(int userId, CancellationToken ct = default);
}
