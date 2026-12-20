using System.Data;
using AyVino.Api.Features.Wines.Enums;
using AyVino.Api.Features.Wines.Models;

namespace AyVino.Api.Features.Wines.Repositories;

public interface IWineVintageRepository
{
    Task<WineVintage?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<WineVintage?> GetByIdAsync(int id, int? currentUserId, bool isAdmin, CancellationToken ct = default) =>
        GetByIdAsync(id, ct);

    Task<IEnumerable<WineVintage>> GetAllByWineIdAsync(int wineId, CancellationToken ct = default);
    Task<IEnumerable<WineVintage>> GetAllByWineIdAsync(int wineId, int? currentUserId, bool isAdmin, CancellationToken ct = default) =>
        GetAllByWineIdAsync(wineId, ct);

    Task<IEnumerable<WineGrape>> GetGrapesByVintageIdAsync(int vintageId, CancellationToken ct = default);
    Task<IEnumerable<WineGrape>> GetGrapesByVintageIdsAsync(IEnumerable<int> vintageIds, CancellationToken ct = default);
    Task<WineVintage> CreateAsync(WineVintage vintage, IEnumerable<WineGrape> grapes, CancellationToken ct = default);
    Task<bool> UpdateAsync(WineVintage vintage, IEnumerable<WineGrape> grapes, CancellationToken ct = default);
    Task<bool> UpdateImageIdAsync(int vintageId, Guid? imageId, IDbConnection connection, IDbTransaction? transaction = null, CancellationToken ct = default) => Task.FromResult(true);
    Task<bool> UpdateImageIdAsync(int vintageId, Guid? imageId, CancellationToken ct = default) => Task.FromResult(true);
    Task<bool> UpdateStatusAsync(int id, int status, CancellationToken ct = default);
    Task<bool> DeleteAsync(int id, CancellationToken ct = default);
    Task<bool> ExistsByIdAsync(int id, CancellationToken ct = default);
    Task<WineVintageUsageCounts> GetUsageCountsAsync(int id, CancellationToken ct = default);
    Task<IEnumerable<AdminWineVintageListRow>> GetPagedForAdminAsync(int pageNumber, int pageSize, int? status, CancellationToken ct = default) =>
        Task.FromResult(Enumerable.Empty<AdminWineVintageListRow>());
    Task<IEnumerable<AdminWineVintageListRow>> GetPagedForAdminAsync(int pageNumber, int pageSize, int? status, string? search, CancellationToken ct = default) =>
        GetPagedForAdminAsync(pageNumber, pageSize, status, ct);
    Task<int> CountForAdminAsync(int? status, CancellationToken ct = default) =>
        Task.FromResult(0);
    Task<int> CountForAdminAsync(int? status, string? search, CancellationToken ct = default) =>
        CountForAdminAsync(status, ct);
    Task<IEnumerable<AdminWineVintageListRow>> GetPendingByWineryIdAsync(int wineryId, CancellationToken ct = default) =>
        Task.FromResult(Enumerable.Empty<AdminWineVintageListRow>());
    Task<int> DetachToCommunityWineAsync(int sourceWineId, int vintageId, Wine newCommunityWine, ApprovalStatus targetStatus, CancellationToken ct = default) =>
        Task.FromResult(0);
}
