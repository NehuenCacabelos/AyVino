using AyVino.Api.Features.Locations.DTOs;

namespace AyVino.Api.Features.Locations.Services;

public interface ILocationService
{
    Task<LocationResponseDto> GetByIdAsync(int id, CancellationToken ct = default);
    Task<LocationResponseDto> CreateAsync(CreateLocationRequestDto dto, CancellationToken ct = default);
    Task<IEnumerable<LocationResponseDto>> GetAllAsync(int pageNumber, int pageSize, CancellationToken ct = default);
    Task<IEnumerable<LocationResponseDto>> GetAllAsync(int pageNumber, int pageSize, int? stateId, CancellationToken ct = default) =>
        GetAllAsync(pageNumber, pageSize, ct);
    Task<ResolvedLocationResponseDto> ResolveCoordinatesAsync(decimal latitude, decimal longitude, CancellationToken ct = default);
}
