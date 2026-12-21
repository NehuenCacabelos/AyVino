using AyVino.Api.Features.Locations.Models;

namespace AyVino.Api.Features.Locations.Repositories;

public interface ILocationRepository
{
    Task<Location?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<Location?> GetByCityIdAsync(int cityId, CancellationToken ct = default);
    Task<int> CreateAsync(Location location, CancellationToken ct = default);
    Task<bool> ExistsByIdAsync(int id, CancellationToken ct = default);
    Task<IEnumerable<Location>> GetAllAsync(int pageNumber, int pageSize, CancellationToken ct = default);
    Task<IEnumerable<Location>> GetByStateAsync(int stateId, int pageNumber, int pageSize, CancellationToken ct = default) =>
        Task.FromResult<IEnumerable<Location>>([]);
}
