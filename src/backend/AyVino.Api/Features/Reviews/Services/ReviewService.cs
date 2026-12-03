using AyVino.Api.Common.Constants;
using AyVino.Api.Common.Exceptions;
using AyVino.Api.Common.Models;
using AyVino.Api.Common.Security;
using AyVino.Api.Features.Audit.Enums;
using AyVino.Api.Features.Audit.Services;
using AyVino.Api.Features.Reviews.DTOs;
using AyVino.Api.Features.Reviews.Repositories;
using AyVino.Api.Features.Reviews.Validation;
using AyVino.Api.Features.Wineries.Repositories;
using AyVino.Api.Features.Wineries.Rules;
using AyVino.Api.Features.Wines.Repositories;

namespace AyVino.Api.Features.Reviews.Services;

public class ReviewService(
    IReviewRepository reviewRepository,
    IWineVintageRepository wineVintageRepository,
    IAuditService? auditService = null,
    IWineRepository? wineRepository = null,
    IWineryRepository? wineryRepository = null) : IReviewService
{
    public async Task<ReviewResponseDto> CreateAsync(CreateReviewRequestDto request, Actor actor, CancellationToken ct = default)
    {
        ValidateRating(request.Rating);

        if (string.Equals(actor.Role, AppRoles.Winery, StringComparison.Ordinal))
        {
            var vintage = await wineVintageRepository.GetByIdAsync(request.WineVintageId, ct)
                ?? throw new NotFoundException($"Cosecha con ID {request.WineVintageId} no encontrada.");

            if (wineRepository is null || wineryRepository is null)
                throw new InvalidOperationException("No se configuraron los repositorios de vino/bodega para validar propiedad de reseña.");

            var wine = await wineRepository.GetByIdAsync(vintage.WineId, ct)
                ?? throw new NotFoundException($"Vino con ID {vintage.WineId} no encontrado.");

            if (!wine.WineryId.HasValue)
                throw new ForbiddenException("Una bodega solo puede reseñar sus propios vinos.");

            var winery = await wineryRepository.GetByIdAsync(wine.WineryId.Value, ct);
            if (!WineryAccessRules.IsOwner(winery, actor))
                throw new ForbiddenException("Una bodega solo puede reseñar sus propios vinos.");
        }
        else
        {
            if (!await wineVintageRepository.ExistsByIdAsync(request.WineVintageId, ct))
                throw new NotFoundException($"Cosecha con ID {request.WineVintageId} no encontrada.");
        }

        if (await reviewRepository.ExistsForUserAndVintageAsync(actor.UserId, request.WineVintageId, ct))
            throw new ConflictException("Ya reseñaste esta cosecha.");

        var id = await reviewRepository.CreateAsync(request.ToEntity(actor.UserId), ct);

        return await reviewRepository.GetResponseByIdAsync(id, ct)
            ?? throw new NotFoundException($"Review con ID {id} no encontrada.");
    }

    public Task<ReviewResponseDto> CreateAsync(CreateReviewRequestDto request, int userId, CancellationToken ct = default)
        => CreateAsync(request, new Actor(userId, AppRoles.User), ct);

    public async Task<ReviewResponseDto> UpdateAsync(int id, UpdateReviewRequestDto request, int userId, CancellationToken ct = default)
    {
        ValidateRating(request.Rating);

        var existing = await reviewRepository.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Review con ID {id} no encontrada.");

        if (existing.UserId != userId)
            throw new ForbiddenException("No podés editar la reseña de otro usuario.");

        var updated = existing with
        {
            Rating = request.Rating,
            Comment = request.Comment,
            UpdatedAt = DateTime.UtcNow
        };

        var success = await reviewRepository.UpdateAsync(updated, ct);
        if (!success) throw new NotFoundException($"Review con ID {id} no encontrada.");

        return await reviewRepository.GetResponseByIdAsync(id, ct)
            ?? throw new NotFoundException($"Review con ID {id} no encontrada.");
    }

    public async Task DeleteAsync(int id, Actor actor, CancellationToken ct = default)
    {
        var existing = await reviewRepository.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Review con ID {id} no encontrada.");

        if (existing.UserId != actor.UserId && !actor.IsAdmin)
            throw new ForbiddenException("No podés borrar la reseña de otro usuario.");

        var success = await reviewRepository.DeleteAsync(id, ct);
        if (!success) throw new NotFoundException($"Review con ID {id} no encontrada.");

        if (actor.IsAdmin && existing.UserId != actor.UserId && auditService != null)
        {
            var username = actor.Username ?? $"User#{actor.UserId}";
            var details = $"Autor ID: {existing.UserId}, Puntaje: {existing.Rating}";
            await auditService.RecordAsync(actor.UserId, username, AuditAction.ReviewDeletedByAdmin, "Review", id, details, ct);
        }
    }

    public Task DeleteAsync(int id, int userId, CancellationToken ct = default)
        => DeleteAsync(id, new Actor(userId, AppRoles.User), ct);

    public async Task<IEnumerable<AdminReviewListItemDto>> GetPagedForAdminAsync(
        int pageNumber,
        int pageSize,
        int? wineId = null,
        int? wineVintageId = null,
        int? userId = null,
        decimal? rating = null,
        CancellationToken ct = default)
    {
        ValidateAdminFilters(pageNumber, pageSize, rating);
        return await reviewRepository.GetPagedForAdminAsync(pageNumber, pageSize, wineId, wineVintageId, userId, rating, ct);
    }

    public async Task<PagedResult<AdminReviewListItemDto>> GetPagedForAdminWithCountAsync(
        int pageNumber,
        int pageSize,
        int? wineId = null,
        int? wineVintageId = null,
        int? userId = null,
        decimal? rating = null,
        CancellationToken ct = default)
    {
        ValidateAdminFilters(pageNumber, pageSize, rating);
        var items = await reviewRepository.GetPagedForAdminAsync(pageNumber, pageSize, wineId, wineVintageId, userId, rating, ct);
        var totalCount = await reviewRepository.CountForAdminAsync(wineId, wineVintageId, userId, rating, ct);
        return new PagedResult<AdminReviewListItemDto>(items, totalCount);
    }

    private static void ValidateAdminFilters(int pageNumber, int pageSize, decimal? rating)
    {
        ValidatePagination(pageNumber, pageSize);
        if (rating.HasValue)
        {
            ValidateRating(rating.Value);
        }
    }

    public async Task<ReviewResponseDto?> GetByVintageAndUserAsync(int wineVintageId, int userId, CancellationToken ct = default)
    {
        if (wineVintageId <= 0)
            throw new ValidationException("El ID de la cosecha debe ser mayor a 0.");

        return await reviewRepository.GetByVintageAndUserAsync(wineVintageId, userId, ct);
    }

    public async Task<IEnumerable<ReviewResponseDto>> GetAllByVintageAsync(int wineVintageId, int pageNumber, int pageSize, CancellationToken ct = default)
    {
        ValidatePagination(pageNumber, pageSize);
        return await reviewRepository.GetAllByVintageAsync(wineVintageId, pageNumber, pageSize, ct);
    }

    public async Task<IEnumerable<ReviewResponseDto>> GetAllByWineAsync(int wineId, int pageNumber, int pageSize, CancellationToken ct = default)
    {
        ValidatePagination(pageNumber, pageSize);
        return await reviewRepository.GetAllByWineAsync(wineId, pageNumber, pageSize, ct);
    }

    private static void ValidateRating(decimal rating)
    {
        RatingValidator.Validate(rating);
    }

    private static void ValidatePagination(int pageNumber, int pageSize)
    {
        if (pageNumber <= 0)
            throw new ValidationException("pageNumber debe ser mayor a 0.");
        if (pageSize is < 1 or > 100)
            throw new ValidationException("pageSize debe estar entre 1 y 100.");
    }
}
