namespace AyVino.Api.Features.Wines.DTOs;

public record DetachWineVintageResultDto(
    int DetachedWineId,
    int VintageId,
    string ApprovalStatus);
