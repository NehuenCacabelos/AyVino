using AyVino.Api.Common.Constants;
using AyVino.Api.Common.Exceptions;
using AyVino.Api.Common.Models;
using AyVino.Api.Common.Security;
using AyVino.Api.Features.Grapes.Repositories;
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

public class WineVintageService(
    IWineVintageRepository vintageRepository,
    IWineRepository wineRepository,
    IGrapeRepository grapeRepository,
    IWineryRepository wineryRepository) : IWineVintageService
{
    public async Task<WineVintageResponseDto> GetByIdAsync(int wineId, int vintageId, Actor? actor = null, CancellationToken ct = default)
    {
        var vintage = await GetOwnedVintageOrThrowAsync(wineId, vintageId, ct);

        var wine = await wineRepository.GetByIdAsync(wineId, ct);
        Winery? winery = null;
        if (wine?.WineryId is int wid && wineryRepository != null)
        {
            winery = await wineryRepository.GetByIdAsync(wid, ct);
            if (winery != null && winery.Status != WineryStatus.Approved)
            {
                var isOwnerOrAdmin = actor?.IsAdmin == true || (actor != null && WineryAccessRules.IsOwner(winery, actor));
                if (!isOwnerOrAdmin)
                    throw new NotFoundException($"Wine with ID {wineId} not found.");
            }
        }

        // Regla de visibilidad:
        // Una añada Pending/Rejected solo la ven el dueño, el uploader y los admin.
        if (vintage.ApprovalStatus != ApprovalStatus.Approved)
        {
            var isUploader = actor != null && vintage.UploadedByUserId == actor.UserId;
            var isAdmin = actor?.IsAdmin == true;
            var isWineryOwner = actor != null && WineryAccessRules.IsOwner(winery, actor);

            if (!isAdmin && !isUploader && !isWineryOwner)
            {
                throw new NotFoundException($"Vintage with ID {vintageId} not found for wine {wineId}.");
            }
        }

        var grapes = await vintageRepository.GetGrapesByVintageIdAsync(vintageId, ct);
        return vintage.ToResponseDto(grapes);
    }

    public async Task<IEnumerable<WineVintageResponseDto>> GetAllByWineIdAsync(int wineId, Actor? actor = null, CancellationToken ct = default)
    {
        var wine = await wineRepository.GetByIdAsync(wineId, ct);
        if (wine is null)
            throw new NotFoundException($"Wine with ID {wineId} not found.");

        Winery? winery = null;
        if (wine.WineryId is int wid && wineryRepository != null)
        {
            winery = await wineryRepository.GetByIdAsync(wid, ct);
            if (winery != null && winery.Status != WineryStatus.Approved)
            {
                var isOwnerOrAdmin = actor?.IsAdmin == true || (actor != null && WineryAccessRules.IsOwner(winery, actor));
                if (!isOwnerOrAdmin)
                    throw new NotFoundException($"Wine with ID {wineId} not found.");
            }
        }

        var vintages = (await vintageRepository.GetAllByWineIdAsync(wineId, ct)).ToList();
        if (vintages.Count == 0)
        {
            return [];
        }

        // Filtrar visibilidad de las cosechas:
        // Una cosecha Pending/Rejected solo la ven el dueño de la bodega, el uploader y los admin.
        var isWineryOwner = actor != null && WineryAccessRules.IsOwner(winery, actor);
        var isAdmin = actor?.IsAdmin == true;

        vintages = vintages.Where(v =>
            v.ApprovalStatus == ApprovalStatus.Approved
            || isAdmin
            || isWineryOwner
            || (actor != null && v.UploadedByUserId == actor.UserId)
        ).ToList();

        if (vintages.Count == 0)
        {
            return [];
        }

        var vintageIds = vintages.Select(v => v.Id).ToList();
        var allGrapes = await vintageRepository.GetGrapesByVintageIdsAsync(vintageIds, ct);
        var grapesByVintageId = allGrapes.ToLookup(g => g.WineVintageId);

        return vintages.Select(v => v.ToResponseDto(grapesByVintageId[v.Id]));
    }

    public async Task<WineVintageResponseDto> CreateAsync(int wineId, CreateWineVintageRequestDto dto, Actor actor, CancellationToken ct = default)
    {
        var wine = await wineRepository.GetByIdAsync(wineId, ct);
        if (wine is null)
            throw new NotFoundException($"Wine with ID {wineId} not found.");

        ApprovalStatus approvalStatus;
        if (actor.IsAdmin)
        {
            approvalStatus = ApprovalStatus.Approved;
        }
        else if (wine.WineryId is int wineryId)
        {
            var winery = await wineryRepository.GetByIdAsync(wineryId, ct)
                ?? throw new ValidationException($"Winery with ID {wineryId} does not exist.");

            if (!WineryAccessRules.IsOwner(winery, actor))
                throw new ForbiddenException("Solo el dueño de la bodega puede crear cosechas a su nombre.");

            if (!WineryAccessRules.CanPublish(winery, actor))
                throw new ForbiddenException("La bodega debe estar aprobada o pendiente para crear cosechas.");

            approvalStatus = ApprovalStatus.Approved;
        }
        else
        {
            approvalStatus = ApprovalStatus.Pending;
        }

        if (dto.Year.HasValue)
        {
            var existingVintages = await vintageRepository.GetAllByWineIdAsync(wineId, ct);
            var duplicateVintage = existingVintages.FirstOrDefault(v => v.Year == dto.Year.Value);
            if (duplicateVintage != null)
            {
                throw new ConflictException(
                    $"Ya existe una cosecha para el año {dto.Year.Value} en este vino.",
                    new Dictionary<string, object?>
                    {
                        ["code"] = "WINE_VINTAGE_DUPLICATE",
                        ["existingWineId"] = wineId,
                        ["existingVintageId"] = duplicateVintage.Id
                    });
            }
        }
        ValidateServingTemperatureRange(dto.ServingTemperature, dto.ServingTemperatureMax);
        await ValidateGrapesAsync(dto.Grapes, ct);
        var grapes = ToWineGrapes(dto.Grapes);

        var vintageEntity = dto.ToEntity(actor.UserId, wineId, approvalStatus);
        var vintage = await vintageRepository.CreateAsync(vintageEntity, grapes, ct);
        return vintage.ToResponseDto(grapes);
    }

    public Task<WineVintageResponseDto> CreateAsync(int wineId, CreateWineVintageRequestDto dto, int userId, CancellationToken ct = default) =>
        CreateAsync(wineId, dto, new Actor(userId, AppRoles.User), ct);

    public async Task<WineVintageResponseDto> UpdateAsync(int wineId, int vintageId, UpdateWineVintageRequestDto dto, Actor actor, CancellationToken ct = default)
    {
        var vintage = await GetOwnedVintageOrThrowAsync(wineId, vintageId, ct);

        if (!actor.IsAdmin)
        {
            var isUploader = vintage.UploadedByUserId == actor.UserId;

            if (!(isUploader && vintage.ApprovalStatus == ApprovalStatus.Pending))
            {
                var wine = await wineRepository.GetByIdAsync(wineId, ct)
                    ?? throw new NotFoundException($"Wine with ID {wineId} not found.");
                var winery = wine.WineryId is int wineryId
                    ? await wineryRepository.GetByIdAsync(wineryId, ct)
                    : null;

                if (!WineryAccessRules.IsOwner(winery, actor))
                    throw new ForbiddenException(isUploader
                        ? "No podés editar una cosecha que ya fue moderada."
                        : "No tenés permiso para editar esta cosecha.");

                if (!WineryAccessRules.CanPublish(winery, actor))
                    throw new ForbiddenException("La bodega debe estar aprobada o pendiente para editar cosechas.");
            }
        }

        if (dto.Year.HasValue && dto.Year != vintage.Year)
        {
            var existingVintages = await vintageRepository.GetAllByWineIdAsync(wineId, ct);
            if (existingVintages.Any(v => v.Id != vintageId && v.Year == dto.Year))
            {
                throw new ConflictException(
                    $"Ya existe la cosecha {dto.Year} para esta etiqueta.",
                    new Dictionary<string, object?>
                    {
                        ["code"] = "WINE_VINTAGE_DUPLICATE",
                        ["existingWineId"] = wineId,
                        ["year"] = dto.Year.Value
                    });
            }
        }

        ValidateServingTemperatureRange(dto.ServingTemperature, dto.ServingTemperatureMax);
        await ValidateGrapesAsync(dto.Grapes, ct);
        var grapes = ToWineGrapes(dto.Grapes);

        var vintageEntity = dto.ToEntity(vintageId, wineId);
        var updated = await vintageRepository.UpdateAsync(vintageEntity, grapes, ct);
        if (!updated) throw new NotFoundException($"Vintage with ID {vintageId} not found.");

        return await GetByIdAsync(wineId, vintageId, actor, ct);
    }

    public Task<WineVintageResponseDto> ChangeStatusAsync(int wineId, int vintageId, ChangeWineVintageStatusRequestDto dto, CancellationToken ct = default) =>
        ChangeStatusAsync(wineId, vintageId, dto, new Actor(0, AppRoles.Admin), ct);

    public async Task<WineVintageResponseDto> ChangeStatusAsync(int wineId, int vintageId, ChangeWineVintageStatusRequestDto dto, Actor actor, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(dto.Status) || !Enum.TryParse<ApprovalStatus>(dto.Status, ignoreCase: true, out var parsedStatus))
            throw new ValidationException($"Invalid status: '{dto.Status}'.");

        await GetOwnedVintageOrThrowAsync(wineId, vintageId, ct);

        if (!actor.IsAdmin)
        {
            var wine = await wineRepository.GetByIdAsync(wineId, ct)
                ?? throw new NotFoundException($"Wine with ID {wineId} not found.");

            if (wine.WineryId is null)
                throw new ForbiddenException("Solo un administrador puede moderar cosechas de vinos comunitarios sin bodega.");

            var winery = await wineryRepository.GetByIdAsync(wine.WineryId.Value, ct)
                ?? throw new NotFoundException($"Winery with ID {wine.WineryId.Value} not found.");

            if (!WineryAccessRules.IsOwner(winery, actor))
                throw new ForbiddenException("Solo el dueño de la bodega puede moderar cosechas de sus vinos.");

            if (winery.Status != WineryStatus.Approved)
                throw new ForbiddenException("La bodega debe estar aprobada para moderar cosechas.");

            var currentVintage = await vintageRepository.GetByIdAsync(vintageId, ct)
                ?? throw new NotFoundException($"Vintage with ID {vintageId} not found.");

            // Si la bodega rechaza una cosecha cargada por terceros y la etiqueta tiene más añadas,
            // se desvincula automáticamente hacia un vino comunitario independiente sin romper cavas ni reseñas.
            if (parsedStatus == ApprovalStatus.Rejected && currentVintage.UploadedByUserId != winery.UserId)
            {
                var allVintages = await vintageRepository.GetAllByWineIdAsync(wineId, ct);
                if (allVintages.Count() > 1)
                {
                    var communityWine = BuildDetachedCommunityWine(wine, winery);
                    var detachedWineId = await vintageRepository.DetachToCommunityWineAsync(
                        wineId,
                        vintageId,
                        communityWine,
                        ApprovalStatus.Pending,
                        ct);
                    if (detachedWineId > 0)
                    {
                        var detachedVintage = await vintageRepository.GetByIdAsync(vintageId, ct)
                            ?? throw new NotFoundException($"Vintage with ID {vintageId} not found.");
                        var detachedGrapes = await vintageRepository.GetGrapesByVintageIdAsync(vintageId, ct);
                        return detachedVintage.ToResponseDto(detachedGrapes);
                    }
                }
            }
        }

        var updated = await vintageRepository.UpdateStatusAsync(vintageId, (int)parsedStatus, ct);
        if (!updated) throw new NotFoundException($"Vintage with ID {vintageId} not found.");

        var vintage = await vintageRepository.GetByIdAsync(vintageId, ct)
            ?? throw new NotFoundException($"Vintage with ID {vintageId} not found.");
        var grapes = await vintageRepository.GetGrapesByVintageIdAsync(vintageId, ct);
        return vintage.ToResponseDto(grapes);
    }

    public async Task<DetachWineVintageResultDto> DetachToCommunityAsync(int wineId, int vintageId, Actor actor, CancellationToken ct = default)
    {
        var vintage = await GetOwnedVintageOrThrowAsync(wineId, vintageId, ct);
        var wine = await wineRepository.GetByIdAsync(wineId, ct)
            ?? throw new NotFoundException($"Wine with ID {wineId} not found.");

        if (!wine.WineryId.HasValue)
            throw new ValidationException("Solo se pueden desvincular cosechas de vinos asignados a una bodega.");

        var winery = await wineryRepository.GetByIdAsync(wine.WineryId.Value, ct);
        if (!actor.IsAdmin && !WineryAccessRules.IsOwner(winery, actor))
            throw new ForbiddenException("No tenés permiso para desvincular esta cosecha.");

        if (!actor.IsAdmin && winery != null && vintage.UploadedByUserId == winery.UserId && vintage.ApprovalStatus != ApprovalStatus.Rejected)
            throw new ValidationException("Solo podés desvincular cosechas cargadas por la comunidad o rechazadas. Para añadas propias usá Eliminar.");

        var allVintages = await vintageRepository.GetAllByWineIdAsync(wineId, ct);
        if (allVintages.Count() <= 1)
            throw new ConflictException("No se puede desvincular la única añada del vino.");

        var communityWine = BuildDetachedCommunityWine(wine, winery);
        var detachedWineId = await vintageRepository.DetachToCommunityWineAsync(
            wineId,
            vintageId,
            communityWine,
            ApprovalStatus.Pending,
            ct);

        if (detachedWineId <= 0)
            throw new NotFoundException($"Vintage with ID {vintageId} not found for wine {wineId}.");

        return new DetachWineVintageResultDto(detachedWineId, vintageId, ApprovalStatus.Pending.ToString());
    }

    private static Wine BuildDetachedCommunityWine(Wine sourceWine, Winery? winery) => new()
    {
        WineryId = null,
        WineryNameText = winery?.Name ?? sourceWine.WineryNameText,
        Name = sourceWine.Name,
        Description = sourceWine.Description,
        WineType = sourceWine.WineType,
        LocationId = sourceWine.LocationId,
        SourceType = SourceType.Community
    };

    public async Task<IEnumerable<AdminWineVintageListItemDto>> GetClaimVintageCandidatesAsync(int wineryId, Actor actor, CancellationToken ct = default)
    {
        var winery = await wineryRepository.GetByIdAsync(wineryId, ct)
            ?? throw new NotFoundException($"Winery with ID {wineryId} not found.");

        if (!actor.IsAdmin)
        {
            if (!WineryAccessRules.IsOwner(winery, actor))
                throw new ForbiddenException("Solo el dueño de la bodega puede ver las añadas pendientes de reclamo.");
            if (!WineryAccessRules.CanClaim(winery, actor))
                throw new ForbiddenException("La bodega debe estar aprobada para reclamar añadas.");
        }

        var rows = await vintageRepository.GetPendingByWineryIdAsync(wineryId, ct);
        return rows.ToListItemDtoList();
    }

    public async Task DeleteAsync(int wineId, int vintageId, Actor actor, CancellationToken ct = default)
    {
        await GetOwnedVintageOrThrowAsync(wineId, vintageId, ct);

        if (!actor.IsAdmin)
        {
            var wine = await wineRepository.GetByIdAsync(wineId, ct)
                ?? throw new NotFoundException($"Wine with ID {wineId} not found.");

            if (wine.WineryId is null)
                throw new ForbiddenException("No tenés permiso para eliminar esta añada.");

            var winery = await wineryRepository.GetByIdAsync(wine.WineryId.Value, ct);
            if (!WineryAccessRules.IsOwner(winery, actor))
                throw new ForbiddenException("No tenés permiso para eliminar esta añada.");
        }

        var allVintages = await vintageRepository.GetAllByWineIdAsync(wineId, ct);
        if (allVintages.Count() <= 1)
        {
            throw new ConflictException("No se puede eliminar la única añada del vino. Eliminá el vino completo.");
        }

        var usage = await vintageRepository.GetUsageCountsAsync(vintageId, ct);
        if (usage.HasUserHistory)
        {
            throw new ConflictException(
                $"No se puede eliminar la cosecha porque tiene historial de usuarios (reseñas: {usage.ReviewCount}, cava: {usage.CellarItemCount}). Podés rechazarla en lugar de eliminarla para preservar el historial.");
        }

        await vintageRepository.DeleteAsync(vintageId, ct);
    }

    public async Task<IEnumerable<AdminWineVintageListItemDto>> GetPagedForAdminAsync(int pageNumber, int pageSize, string? status, CancellationToken ct = default)
    {
        var statusValue = ValidateAndParseAdminFilters(pageNumber, pageSize, status);
        var rows = await vintageRepository.GetPagedForAdminAsync(pageNumber, pageSize, statusValue, ct);
        return rows.ToListItemDtoList();
    }

    public Task<PagedResult<AdminWineVintageListItemDto>> GetPagedForAdminWithCountAsync(int pageNumber, int pageSize, string? status, CancellationToken ct = default) =>
        GetPagedForAdminWithCountAsync(pageNumber, pageSize, status, null, ct);

    public async Task<PagedResult<AdminWineVintageListItemDto>> GetPagedForAdminWithCountAsync(int pageNumber, int pageSize, string? status, string? search, CancellationToken ct = default)
    {
        var statusValue = ValidateAndParseAdminFilters(pageNumber, pageSize, status);
        var normalizedSearch = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        var rows = normalizedSearch is not null
            ? await vintageRepository.GetPagedForAdminAsync(pageNumber, pageSize, statusValue, normalizedSearch, ct)
            : await vintageRepository.GetPagedForAdminAsync(pageNumber, pageSize, statusValue, ct);
        var totalCount = normalizedSearch is not null
            ? await vintageRepository.CountForAdminAsync(statusValue, normalizedSearch, ct)
            : await vintageRepository.CountForAdminAsync(statusValue, ct);
        return new PagedResult<AdminWineVintageListItemDto>(rows.ToListItemDtoList(), totalCount);
    }

    private static int? ValidateAndParseAdminFilters(int pageNumber, int pageSize, string? status)
    {
        if (pageNumber <= 0)
            throw new ValidationException("pageNumber debe ser mayor a 0.");
        if (pageSize is < 1 or > 100)
            throw new ValidationException("pageSize debe estar entre 1 y 100.");

        if (string.IsNullOrWhiteSpace(status))
        {
            return null;
        }

        if (!Enum.TryParse<ApprovalStatus>(status, ignoreCase: true, out var parsedStatus) || !Enum.IsDefined(parsedStatus))
            throw new ValidationException($"Invalid status: '{status}'.");

        return (int)parsedStatus;
    }

    // El "ownership check" (wineId de la URL vs. wine_id real del vintage) evita que alguien
    // pida /api/wines/5/vintages/99 cuando el vintage 99 en realidad es de otra etiqueta.
    private async Task<WineVintage> GetOwnedVintageOrThrowAsync(int wineId, int vintageId, CancellationToken ct)
    {
        var vintage = await vintageRepository.GetByIdAsync(vintageId, ct);
        if (vintage is null || vintage.WineId != wineId)
            throw new NotFoundException($"Vintage with ID {vintageId} not found for wine {wineId}.");
        return vintage;
    }

    internal static void ValidateServingTemperatureRange(int? min, int? max)
    {
        if (max.HasValue && !min.HasValue)
            throw new ValidationException("Debe indicarse la temperatura mínima de servicio cuando se especifica una máxima.");

        if (max.HasValue && min.HasValue && max.Value < min.Value)
            throw new ValidationException("La temperatura máxima de servicio no puede ser menor que la mínima.");
    }

    private async Task ValidateGrapesAsync(List<WineGrapeRequestDto>? grapes, CancellationToken ct)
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

        // Base legal (INV/UE/EEUU): <=100%, no exactamente 100%, por blends y uvas no declaradas.
        var total = grapes.Sum(g => g.Percentage ?? 0);
        if (total > 100)
            throw new ValidationException("The sum of the grape percentages cannot exceed 100%.");
    }

    private static List<WineGrape> ToWineGrapes(List<WineGrapeRequestDto>? grapes) =>
        grapes?.Select(g => new WineGrape { GrapeId = g.GrapeId, Percentage = g.Percentage }).ToList() ?? [];
}
