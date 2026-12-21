using AyVino.Api.Common.Exceptions;
using AyVino.Api.Common.Models;
using AyVino.Api.Common.Security;
using AyVino.Api.Common.Text;
using AyVino.Api.Features.Grapes.Repositories;
using AyVino.Api.Features.Locations.Repositories;
using AyVino.Api.Features.Wineries.Enums;
using AyVino.Api.Features.Wineries.Models;
using AyVino.Api.Features.Wineries.Repositories;
using AyVino.Api.Features.Wineries.Rules;
using AyVino.Api.Features.Wines.DTOs;
using AyVino.Api.Features.Wines.Enums;
using AyVino.Api.Features.Wines.Models;
using AyVino.Api.Features.Images.Services;
using AyVino.Api.Features.Wines.Repositories;

namespace AyVino.Api.Features.Wines.Services;

public class WineService(
    IWineRepository wineRepository,
    IWineryRepository wineryRepository,
    ILocationRepository locationRepository,
    IGrapeRepository grapeRepository,
    IWineVintageRepository? wineVintageRepository = null) : IWineService
{
    public async Task<WineResponseDto> GetByIdAsync(int id, Actor? actor = null, CancellationToken ct = default)
    {
        var wine = await wineRepository.GetVisibleByIdAsync(id, actor?.UserId, actor?.IsAdmin == true, ct)
            ?? throw new NotFoundException($"Wine with ID {id} not found.");

        return wine.ToResponseDto();
    }

    public async Task<IEnumerable<WineResponseDto>> GetAllAsync(int pageNumber, int pageSize, int? wineryId = null, int? grapeId = null, int? yearFrom = null, int? yearTo = null, Actor? actor = null, CancellationToken ct = default)
    {
        ValidateGetAllParameters(pageNumber, pageSize, yearFrom, yearTo);

        var wines = await wineRepository.GetAllAsync(pageNumber, pageSize, wineryId, grapeId, yearFrom, yearTo, actor?.UserId, actor?.IsAdmin == true, ct);
        return wines.Select(w => w.ToResponseDto());
    }

    public Task<PagedResult<WineResponseDto>> GetAllPagedAsync(int pageNumber, int pageSize, int? wineryId = null, int? grapeId = null, int? yearFrom = null, int? yearTo = null, Actor? actor = null, CancellationToken ct = default) =>
        GetAllPagedAsync(pageNumber, pageSize, wineryId, grapeId, yearFrom, yearTo, null, actor, ct);

    public async Task<PagedResult<WineResponseDto>> GetAllPagedAsync(int pageNumber, int pageSize, int? wineryId, int? grapeId, int? yearFrom, int? yearTo, string? origin, Actor? actor = null, CancellationToken ct = default)
    {
        ValidateGetAllParameters(pageNumber, pageSize, yearFrom, yearTo);
        var parsedOrigin = ParseOrigin(origin);

        var isAdmin = actor?.IsAdmin == true;
        var wines = parsedOrigin.HasValue
            ? await wineRepository.GetAllAsync(pageNumber, pageSize, wineryId, grapeId, yearFrom, yearTo, actor?.UserId, isAdmin, parsedOrigin, ct)
            : await wineRepository.GetAllAsync(pageNumber, pageSize, wineryId, grapeId, yearFrom, yearTo, actor?.UserId, isAdmin, ct);
        var totalCount = parsedOrigin.HasValue
            ? await wineRepository.CountAsync(wineryId, grapeId, yearFrom, yearTo, actor?.UserId, isAdmin, parsedOrigin, ct)
            : await wineRepository.CountAsync(wineryId, grapeId, yearFrom, yearTo, actor?.UserId, isAdmin, ct);
        return new PagedResult<WineResponseDto>(wines.Select(w => w.ToResponseDto()), totalCount);
    }

    private static void ValidateGetAllParameters(int pageNumber, int pageSize, int? yearFrom, int? yearTo)
    {
        if (pageNumber <= 0) throw new ValidationException("pageNumber debe ser mayor a 0.");
        if (pageSize is <= 0 or > 100) throw new ValidationException("pageSize debe estar entre 1 y 100.");
        if (yearFrom.HasValue && yearTo.HasValue && yearFrom > yearTo)
            throw new ValidationException("'yearFrom' cannot be greater than 'yearTo'.");
    }

    public async Task<WineResponseDto> CreateAsync(CreateWineRequestDto dto, Actor actor, CancellationToken ct = default)
    {
        dto = dto with
        {
            Name = TextNormalizer.ToTitleCase(dto.Name),
            WineryNameText = TextNormalizer.ToTitleCaseOrNull(dto.WineryNameText)
        };

        var wineType = await ValidateLabelAsync(dto.Name, dto.WineType, dto.WineryId, dto.LocationId, ct);

        ApprovalStatus approvalStatus;
        if (actor.IsAdmin)
        {
            approvalStatus = ApprovalStatus.Approved;
        }
        else if (dto.WineryId.HasValue)
        {
            var winery = await wineryRepository.GetByIdAsync(dto.WineryId.Value, ct)
                ?? throw new ValidationException($"Winery with ID {dto.WineryId} does not exist.");

            if (!WineryAccessRules.IsOwner(winery, actor))
                throw new ForbiddenException("Solo el dueño de la bodega puede publicar vinos oficiales a su nombre.");

            if (!WineryAccessRules.CanPublish(winery, actor))
                throw new ForbiddenException("La bodega debe estar aprobada o pendiente para publicar vinos oficiales.");

            approvalStatus = ApprovalStatus.Approved;
        }
        else
        {
            approvalStatus = ApprovalStatus.Pending;
        }

        if (dto.WineryId.HasValue)
            ValidateOfficialFirstVintage(dto.FirstVintage);

        WineVintageService.ValidateServingTemperatureRange(dto.FirstVintage.ServingTemperature, dto.FirstVintage.ServingTemperatureMax);
        await ValidateGrapesAsync(dto.FirstVintage.Grapes, requireExactSum100: dto.WineryId.HasValue, ct);
        var grapes = ToWineGrapes(dto.FirstVintage.Grapes);
        var sourceType = dto.WineryId.HasValue ? SourceType.Official : SourceType.Community;

        var wineEntity = dto.ToEntity(wineType, sourceType);
        var firstVintageEntity = dto.FirstVintage.ToEntity(actor.UserId, wineId: 0, approvalStatus: approvalStatus);

        var wine = await wineRepository.CreateWithFirstVintageAsync(wineEntity, firstVintageEntity, grapes, dto.ConfirmNewLabel, ct);
        return wine.ToResponseDto();
    }

    public async Task<WineResponseDto> UpdateAsync(int id, UpdateWineRequestDto dto, Actor actor, CancellationToken ct = default)
    {
        var existing = await wineRepository.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Wine with ID {id} not found.");

        if (!actor.IsAdmin)
        {
            if (existing.WineryId is null)
                throw new ForbiddenException("Solo un administrador puede editar vinos comunitarios.");

            var winery = await wineryRepository.GetByIdAsync(existing.WineryId.Value, ct);
            if (!WineryAccessRules.IsOwner(winery, actor))
                throw new ForbiddenException("No tenés permiso para editar este vino.");

            if (!WineryAccessRules.CanPublish(winery, actor))
                throw new ForbiddenException("La bodega debe estar aprobada o pendiente para editar vinos.");

            if (dto.WineryId != existing.WineryId)
                throw new ForbiddenException("Solo un administrador puede cambiar la bodega de un vino.");
        }

        dto = dto with
        {
            Name = TextNormalizer.ToTitleCase(dto.Name),
            WineryNameText = TextNormalizer.ToTitleCaseOrNull(dto.WineryNameText)
        };

        var wineType = await ValidateLabelAsync(dto.Name, dto.WineType, dto.WineryId, dto.LocationId, ct);
        var sourceType = dto.WineryId.HasValue ? SourceType.Official : SourceType.Community;
        var wineEntity = dto.ToEntity(id, wineType, sourceType);
        var updated = await wineRepository.UpdateAsync(wineEntity, ct);
        if (!updated) throw new NotFoundException($"Wine with ID {id} not found.");

        return await GetByIdAsync(id, actor, ct);
    }

    public async Task DeleteAsync(int id, Actor actor, CancellationToken ct = default)
    {
        var existing = await wineRepository.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Wine with ID {id} not found.");

        if (!actor.IsAdmin)
        {
            if (existing.WineryId is null)
                throw new ForbiddenException("No tenés permiso para eliminar este vino.");

            var winery = await wineryRepository.GetByIdAsync(existing.WineryId.Value, ct);
            if (!WineryAccessRules.IsOwner(winery, actor))
                throw new ForbiddenException("No tenés permiso para eliminar este vino.");
        }

        var usage = await wineRepository.GetUsageCountsAsync(id, ct);
        if (usage.HasBlockingUsage)
        {
            if (usage.HasUserHistory && usage.HasDuplicates)
            {
                throw new ConflictException(
                    $"No se puede eliminar el vino porque tiene historial de usuarios (reseñas: {usage.ReviewCount}, marcas: {usage.UserWineCount}, cava: {usage.CellarItemCount}) y vinos duplicados asociados ({usage.DuplicateWinesCount}). Si es un duplicado, usá la fusión.");
            }

            if (usage.HasUserHistory)
            {
                throw new ConflictException(
                    $"No se puede eliminar el vino porque tiene historial de usuarios (reseñas: {usage.ReviewCount}, marcas: {usage.UserWineCount}, cava: {usage.CellarItemCount}). Si es un duplicado, usá la fusión.");
            }

            throw new ConflictException(
                $"No se puede eliminar el vino porque tiene vinos duplicados apuntándole ({usage.DuplicateWinesCount}). Si es un duplicado, usá la fusión.");
        }

        var deleted = await wineRepository.DeleteAsync(id, ct);
        if (!deleted) throw new NotFoundException($"Wine with ID {id} not found.");
    }

    public async Task<IEnumerable<WineResponseDto>> GetClaimCandidatesAsync(int wineryId, Actor actor, CancellationToken ct = default)
    {
        var winery = await wineryRepository.GetByIdAsync(wineryId, ct)
            ?? throw new NotFoundException($"Winery with ID {wineryId} not found.");

        if (!actor.IsAdmin)
        {
            if (!WineryAccessRules.IsOwner(winery, actor))
                throw new ForbiddenException("Solo el dueño de la bodega puede reclamar vinos.");
            if (!WineryAccessRules.CanClaim(winery, actor))
                throw new ForbiddenException("La bodega debe estar aprobada para reclamar vinos.");
        }

        var candidates = await wineRepository.GetUnclaimedByNameLikeAsync(winery.Name, ct);
        return candidates.Select(w => w.ToResponseDto());
    }

    public async Task<IEnumerable<WineResponseDto>> ClaimWinesAsync(int wineryId, List<int> wineIds, Actor actor, CancellationToken ct = default)
    {
        var winery = await wineryRepository.GetByIdAsync(wineryId, ct)
            ?? throw new NotFoundException($"Winery with ID {wineryId} not found.");

        if (!actor.IsAdmin)
        {
            if (!WineryAccessRules.IsOwner(winery, actor))
                throw new ForbiddenException("Solo el dueño de la bodega puede reclamar vinos.");
            if (!WineryAccessRules.CanClaim(winery, actor))
                throw new ForbiddenException("La bodega debe estar aprobada para reclamar vinos.");
        }

        if (wineIds is not { Count: > 0 })
            throw new ValidationException("You must provide at least one wine ID to claim.");

        var distinctIds = wineIds.Distinct().ToList();
        var claimedCount = await wineRepository.ClaimWinesAsync(wineryId, distinctIds, ct);
        if (claimedCount == 0)
            throw new ValidationException("None of the provided wine IDs were valid, unclaimed wines.");

        var claimedWines = await wineRepository.GetByIdsAsync(distinctIds, ct);
        return claimedWines
            .Where(w => w.WineryId == wineryId)
            .Select(w => w.ToResponseDto())
            .ToList();
    }

    private async Task<WineType> ValidateLabelAsync(string name, string wineType, int? wineryId, int? locationId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ValidationException("The wine name is required.");
        if (name.Length > 150)
            throw new ValidationException("The wine name cannot exceed 150 characters.");

        if (!Enum.TryParse<WineType>(wineType, ignoreCase: true, out var parsedType))
            throw new ValidationException($"Invalid wine type: '{wineType}'.");

        if (wineryId.HasValue && !await wineryRepository.ExistsByIdAsync(wineryId.Value, ct))
            throw new ValidationException($"Winery with ID {wineryId} does not exist.");

        if (locationId.HasValue && !await locationRepository.ExistsByIdAsync(locationId.Value, ct))
            throw new ValidationException($"Location with ID {locationId} does not exist.");

        return parsedType;
    }

    // Exige año y al menos una uva únicamente para altas oficiales de bodega; el alta comunitaria conserva campos opcionales.
    private static void ValidateOfficialFirstVintage(CreateWineVintageRequestDto firstVintage)
    {
        if (!firstVintage.Year.HasValue)
            throw new ValidationException("El año de la primera cosecha es obligatorio para vinos oficiales.");

        if (firstVintage.Year.Value is < 1800 or > 2100)
            throw new ValidationException("El año de la primera cosecha debe estar entre 1800 y 2100.");

        if (firstVintage.Grapes is not { Count: > 0 })
            throw new ValidationException("Debe indicar al menos una uva para vinos oficiales.");
    }

    private async Task ValidateGrapesAsync(List<WineGrapeRequestDto>? grapes, bool requireExactSum100, CancellationToken ct)
    {
        if (grapes is not { Count: > 0 }) return;

        if (grapes.Select(g => g.GrapeId).Distinct().Count() != grapes.Count)
            throw new ValidationException("The same grape cannot be listed twice for a vintage.");

        foreach (var grape in grapes)
        {
            if (grape.Percentage is <= 0 or > 100)
                throw new ValidationException("Each grape's percentage must be between 0 (exclusive) and 100.");
            if (!await grapeRepository.ExistsByIdAsync(grape.GrapeId, ct))
                throw new ValidationException($"Grape with ID {grape.GrapeId} does not exist.");
        }

        var total = grapes.Sum(g => g.Percentage ?? 0);
        if (requireExactSum100)
        {
            if (Math.Abs(total - 100m) > 0.01m)
                throw new ValidationException("La suma de los porcentajes de las uvas debe ser 100% para vinos oficiales.");
        }
        else if (total > 100)
        {
            throw new ValidationException("The sum of the grape percentages cannot exceed 100%.");
        }
    }

    public async Task<IEnumerable<WineResponseDto>> SearchAsync(string? name, string? winery, int? year, string? wineType, int pageNumber, int pageSize, Actor? actor = null, CancellationToken ct = default)
    {
        if (pageNumber <= 0) throw new ValidationException("pageNumber debe ser mayor a 0.");
        if (pageSize is <= 0 or > 100) throw new ValidationException("pageSize debe estar entre 1 y 100.");
        if (string.IsNullOrWhiteSpace(name) && string.IsNullOrWhiteSpace(winery) && year is null && string.IsNullOrWhiteSpace(wineType))
            throw new ValidationException("At least one search criterion (name, winery, year, or type) is required.");

        WineType? parsedType = null;
        if (!string.IsNullOrWhiteSpace(wineType))
        {
            if (!Enum.TryParse<WineType>(wineType, ignoreCase: true, out var parsed))
                throw new ValidationException($"Invalid wine type: '{wineType}'.");
            parsedType = parsed;
        }

        var wines = await wineRepository.SearchAsync(name, winery, year, parsedType, pageNumber, pageSize, actor?.UserId, actor?.IsAdmin == true, ct);
        return wines.Select(w => w.ToResponseDto());
    }

    public async Task<IEnumerable<CatalogWineItemDto>> SearchCatalogAsync(string? search, string? name, string? winery, int? year, string? wineType, int pageNumber, int pageSize, Actor? actor = null, int? grapeId = null, int? stateId = null, int? wineryId = null, CancellationToken ct = default)
    {
        var parsedType = ValidateAndParseCatalogSearch(pageNumber, pageSize, wineType);
        return await wineRepository.SearchCatalogAsync(search, name, winery, year, parsedType, pageNumber, pageSize, actor?.UserId, actor?.IsAdmin == true, grapeId, stateId, wineryId, ct);
    }

    public Task<PagedResult<CatalogWineItemDto>> SearchCatalogPagedAsync(string? search, string? name, string? winery, int? year, string? wineType, int pageNumber, int pageSize, Actor? actor = null, int? grapeId = null, int? stateId = null, int? wineryId = null, CancellationToken ct = default) =>
        SearchCatalogPagedAsync(search, name, winery, year, wineType, pageNumber, pageSize, actor, grapeId, stateId, wineryId, null, ct);

    public Task<PagedResult<CatalogWineItemDto>> SearchCatalogPagedAsync(string? search, string? name, string? winery, int? year, string? wineType, int pageNumber, int pageSize, Actor? actor, int? grapeId, int? stateId, int? wineryId, string? origin, CancellationToken ct = default) =>
        SearchCatalogPagedAsync(search, name, winery, year, wineType, pageNumber, pageSize, actor, grapeId, stateId, wineryId, origin, null, ct: ct);

    public async Task<PagedResult<CatalogWineItemDto>> SearchCatalogPagedAsync(string? search, string? name, string? winery, int? year, string? wineType, int pageNumber, int pageSize, Actor? actor, int? grapeId, int? stateId, int? wineryId, string? origin, decimal? minRating, decimal? maxRating = null, CancellationToken ct = default)
    {
        if ((!string.IsNullOrWhiteSpace(search) && search.Trim().Length > 150) ||
            (!string.IsNullOrWhiteSpace(name) && name.Trim().Length > 150) ||
            (!string.IsNullOrWhiteSpace(winery) && winery.Trim().Length > 150))
        {
            throw new ValidationException("Los términos de búsqueda no pueden superar los 150 caracteres.");
        }

        if (minRating is < 0 or > 5)
        {
            throw new ValidationException("minRating debe estar entre 0 y 5.");
        }
        if (maxRating is < 0 or > 5)
        {
            throw new ValidationException("maxRating debe estar entre 0 y 5.");
        }

        var parsedType = ValidateAndParseCatalogSearch(pageNumber, pageSize, wineType);
        var parsedOrigin = ParseOrigin(origin);
        var isAdmin = actor?.IsAdmin == true;
        var useRatingFilter = minRating.HasValue || maxRating.HasValue;
        var items = useRatingFilter
            ? await wineRepository.SearchCatalogAsync(search, name, winery, year, parsedType, pageNumber, pageSize, actor?.UserId, isAdmin, grapeId, stateId, wineryId, parsedOrigin, minRating, maxRating, ct)
            : parsedOrigin.HasValue
                ? await wineRepository.SearchCatalogAsync(search, name, winery, year, parsedType, pageNumber, pageSize, actor?.UserId, isAdmin, grapeId, stateId, wineryId, parsedOrigin, ct)
                : await wineRepository.SearchCatalogAsync(search, name, winery, year, parsedType, pageNumber, pageSize, actor?.UserId, isAdmin, grapeId, stateId, wineryId, ct);
        var totalCount = useRatingFilter
            ? await wineRepository.CountSearchCatalogAsync(search, name, winery, year, parsedType, actor?.UserId, isAdmin, grapeId, stateId, wineryId, parsedOrigin, minRating, maxRating, ct)
            : parsedOrigin.HasValue
                ? await wineRepository.CountSearchCatalogAsync(search, name, winery, year, parsedType, actor?.UserId, isAdmin, grapeId, stateId, wineryId, parsedOrigin, ct)
                : await wineRepository.CountSearchCatalogAsync(search, name, winery, year, parsedType, actor?.UserId, isAdmin, grapeId, stateId, wineryId, ct);
        return new PagedResult<CatalogWineItemDto>(items, totalCount);
    }

    private static SourceType? ParseOrigin(string? origin)
    {
        if (string.IsNullOrWhiteSpace(origin))
        {
            return null;
        }

        if (!Enum.TryParse<SourceType>(origin.Trim(), ignoreCase: true, out var parsed) || !Enum.IsDefined(parsed))
        {
            throw new ValidationException($"Origen inválido: '{origin}'. Valores permitidos: Community, Official.");
        }

        return parsed;
    }

    private static WineType? ValidateAndParseCatalogSearch(int pageNumber, int pageSize, string? wineType)
    {
        if (pageNumber <= 0) throw new ValidationException("pageNumber debe ser mayor a 0.");
        if (pageSize is <= 0 or > 100) throw new ValidationException("pageSize debe estar entre 1 y 100.");

        if (!string.IsNullOrWhiteSpace(wineType) && !string.Equals(wineType, "Todos", StringComparison.OrdinalIgnoreCase))
        {
            if (!Enum.TryParse<WineType>(wineType, ignoreCase: true, out var parsed))
                throw new ValidationException($"Invalid wine type: '{wineType}'.");
            return parsed;
        }

        return null;
    }

    public Task<WineDuplicateCheckResponseDto> CheckDuplicateAsync(string? name, string? winery, CancellationToken ct = default) =>
        CheckDuplicateAsync(name, winery, null, null, ct);

    public async Task<WineDuplicateCheckResponseDto> CheckDuplicateAsync(string? name, string? winery, string? wineType, int? mainGrapeId = null, CancellationToken ct = default)
    {
        if ((!string.IsNullOrWhiteSpace(name) && name.Trim().Length > 150) ||
            (!string.IsNullOrWhiteSpace(winery) && winery.Trim().Length > 150))
        {
            throw new ValidationException("Los términos de búsqueda no pueden superar los 150 caracteres.");
        }

        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(winery))
        {
            return new WineDuplicateCheckResponseDto(false, null, Array.Empty<int>());
        }

        WineType? parsedType = null;
        if (!string.IsNullOrWhiteSpace(wineType))
        {
            if (!Enum.TryParse<WineType>(wineType, ignoreCase: true, out var parsed) || !Enum.IsDefined(parsed))
            {
                throw new ValidationException($"Invalid wine type: '{wineType}'.");
            }
            parsedType = parsed;
        }

        var candidate = await wineRepository.FindDuplicateCandidateAsync(name.Trim(), winery.Trim(), parsedType, mainGrapeId, ct);
        if (candidate is null)
        {
            return new WineDuplicateCheckResponseDto(false, null, Array.Empty<int>());
        }

        var years = new List<int>();
        if (wineVintageRepository is not null)
        {
            var vintages = await wineVintageRepository.GetAllByWineIdAsync(candidate.Id, ct);
            years = vintages
                .Where(v => v.Year.HasValue)
                .Select(v => v.Year!.Value)
                .Distinct()
                .OrderByDescending(y => y)
                .ToList();
        }

        return new WineDuplicateCheckResponseDto(true, candidate.ToResponseDto(), years);
    }

    public async Task<MergeWinesResultDto> MergeWinesAsync(int targetId, int duplicateId, Actor actor, CancellationToken ct = default)
    {
        if (!actor.IsAdmin)
        {
            throw new ForbiddenException("Solo un administrador puede fusionar vinos.");
        }

        if (targetId == duplicateId)
        {
            throw new ValidationException("No se puede fusionar un vino consigo mismo.");
        }

        var target = await wineRepository.GetByIdAsync(targetId, ct)
            ?? throw new NotFoundException($"El vino destino con ID {targetId} no existe.");

        var duplicate = await wineRepository.GetByIdAsync(duplicateId, ct)
            ?? throw new NotFoundException($"El vino a fusionar con ID {duplicateId} no existe.");

        if (target.DuplicateOfWineId != null)
        {
            throw new ConflictException($"El vino destino (ID {targetId}) ya es un vino duplicado y no puede recibir fusiones.");
        }

        if (duplicate.DuplicateOfWineId != null)
        {
            throw new ConflictException($"El vino origen (ID {duplicateId}) ya fue fusionado anteriormente.");
        }

        return await wineRepository.MergeWinesAsync(targetId, duplicateId, ct);
    }

    private static List<WineGrape> ToWineGrapes(List<WineGrapeRequestDto>? grapes) =>
        grapes?.Select(g => new WineGrape { GrapeId = g.GrapeId, Percentage = g.Percentage }).ToList() ?? [];
}
