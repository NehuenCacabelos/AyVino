using AyVino.Api.Features.Wines.Enums;
using AyVino.Api.Features.Wines.Models;

namespace AyVino.Api.Features.Wines.DTOs;

public static class WineVintageMappingExtensions
{
    public static WineVintage ToEntity(this CreateWineVintageRequestDto dto, int userId, int wineId = 0, ApprovalStatus approvalStatus = ApprovalStatus.Pending) => new()
    {
        WineId = wineId,
        Year = dto.Year,
        AlcoholContent = dto.AlcoholContent,
        ServingTemperature = dto.ServingTemperature,
        ServingTemperatureMax = dto.ServingTemperatureMax,
        AgingAdvice = dto.AgingAdvice,
        ApprovalStatus = approvalStatus,
        UploadedByUserId = userId,
        RegisterDate = DateTime.UtcNow
    };

    public static WineVintage ToEntity(this UpdateWineVintageRequestDto dto, int id, int wineId) => new()
    {
        Id = id,
        WineId = wineId,
        Year = dto.Year,
        AlcoholContent = dto.AlcoholContent,
        ServingTemperature = dto.ServingTemperature,
        ServingTemperatureMax = dto.ServingTemperatureMax,
        AgingAdvice = dto.AgingAdvice
    };

    public static WineVintageResponseDto ToResponseDto(this WineVintage vintage, IEnumerable<WineGrape> grapes) => new(
        vintage.Id,
        vintage.WineId,
        vintage.Year,
        vintage.AlcoholContent,
        vintage.ServingTemperature,
        vintage.AgingAdvice,
        vintage.ImageId,
        vintage.ApprovalStatus.ToString(),
        vintage.UploadedByUserId,
        vintage.RegisterDate,
        vintage.ReviewCount >= 5 ? Math.Round(vintage.RatingSum / vintage.ReviewCount, 1) : null,
        vintage.ReviewCount,
        grapes.Select(g => new WineGrapeResponseDto(g.GrapeId, g.Percentage)),
        vintage.ServingTemperatureMax);
}
