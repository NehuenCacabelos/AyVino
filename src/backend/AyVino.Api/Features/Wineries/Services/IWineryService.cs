using AyVino.Api.Common.Models;
using AyVino.Api.Common.Security;
using AyVino.Api.Features.Wineries.DTOs;

namespace AyVino.Api.Features.Wineries.Services;

public interface IWineryService
{
    Task<WineryResponseDto> GetByIdAsync(int id, Actor? actor = null, CancellationToken ct = default);
    Task<WineryResponseDto> GetByUserIdAsync(int userId, CancellationToken ct = default);
    Task<IEnumerable<WineryResponseDto>> GetAllAsync(int pageNumber, int pageSize, string? status = null, int? locationId = null, Actor? actor = null, CancellationToken ct = default);
    Task<PagedResult<WineryResponseDto>> GetAllPagedAsync(int pageNumber, int pageSize, string? status = null, int? locationId = null, Actor? actor = null, CancellationToken ct = default) =>
        Task.FromResult(new PagedResult<WineryResponseDto>([], 0));
    Task<PagedResult<WineryResponseDto>> GetAllPagedAsync(int pageNumber, int pageSize, string? status, int? locationId, string? search, Actor? actor = null, CancellationToken ct = default) =>
        GetAllPagedAsync(pageNumber, pageSize, status, locationId, actor, ct);
    Task<WineryResponseDto> CreateAsync(CreateWineryRequestDto dto, CancellationToken ct = default);
    Task<WineryResponseDto> UpdateAsync(int id, UpdateWineryRequestDto dto, Actor actor, CancellationToken ct = default);
    Task<WineryResponseDto> UpdateLocationAsync(int id, UpdateWineryLocationRequestDto dto, Actor actor, CancellationToken ct = default) =>
        throw new NotImplementedException();
    Task DeleteAsync(int id, CancellationToken ct = default);
    Task<WineryResponseDto> ChangeStatusAsync(int id, ChangeWineryStatusRequestDto dto, CancellationToken ct = default);
    Task<RegisterWineryResponseDto> RegisterWineryAsync(RegisterWineryRequestDto dto, CancellationToken ct = default);
    Task<IReadOnlyList<WinerySuggestItemDto>> SuggestAsync(string? query, CancellationToken ct = default);
}
