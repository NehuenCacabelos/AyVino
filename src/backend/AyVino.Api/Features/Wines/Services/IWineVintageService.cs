using AyVino.Api.Common.Models;
using AyVino.Api.Common.Security;
using AyVino.Api.Features.Wines.DTOs;

namespace AyVino.Api.Features.Wines.Services;

public interface IWineVintageService
{
    Task<WineVintageResponseDto> GetByIdAsync(int wineId, int vintageId, Actor? actor = null, CancellationToken ct = default);
    Task<IEnumerable<WineVintageResponseDto>> GetAllByWineIdAsync(int wineId, Actor? actor = null, CancellationToken ct = default);
    Task<WineVintageResponseDto> CreateAsync(int wineId, CreateWineVintageRequestDto dto, Actor actor, CancellationToken ct = default);
    Task<WineVintageResponseDto> UpdateAsync(int wineId, int vintageId, UpdateWineVintageRequestDto dto, Actor actor, CancellationToken ct = default);
    Task<WineVintageResponseDto> ChangeStatusAsync(int wineId, int vintageId, ChangeWineVintageStatusRequestDto dto, CancellationToken ct = default);
    Task<WineVintageResponseDto> ChangeStatusAsync(int wineId, int vintageId, ChangeWineVintageStatusRequestDto dto, Actor actor, CancellationToken ct = default) =>
        ChangeStatusAsync(wineId, vintageId, dto, ct);
    Task DeleteAsync(int wineId, int vintageId, Actor actor, CancellationToken ct = default);
    Task<DetachWineVintageResultDto> DetachToCommunityAsync(int wineId, int vintageId, Actor actor, CancellationToken ct = default) =>
        throw new NotSupportedException();
    Task<IEnumerable<AdminWineVintageListItemDto>> GetClaimVintageCandidatesAsync(int wineryId, Actor actor, CancellationToken ct = default) =>
        Task.FromResult(Enumerable.Empty<AdminWineVintageListItemDto>());
    Task<IEnumerable<AdminWineVintageListItemDto>> GetPagedForAdminAsync(int pageNumber, int pageSize, string? status, CancellationToken ct = default);
    Task<PagedResult<AdminWineVintageListItemDto>> GetPagedForAdminWithCountAsync(int pageNumber, int pageSize, string? status, CancellationToken ct = default) =>
        Task.FromResult(new PagedResult<AdminWineVintageListItemDto>([], 0));
    Task<PagedResult<AdminWineVintageListItemDto>> GetPagedForAdminWithCountAsync(int pageNumber, int pageSize, string? status, string? search, CancellationToken ct = default) =>
        GetPagedForAdminWithCountAsync(pageNumber, pageSize, status, ct);
}
