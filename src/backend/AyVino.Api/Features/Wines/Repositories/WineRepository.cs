using System.Data;
using AyVino.Api.Common.Data;
using AyVino.Api.Common.Exceptions;
using AyVino.Api.Features.Wines.DTOs;
using AyVino.Api.Features.Wines.Enums;
using AyVino.Api.Features.Wines.Models;
using Dapper;

namespace AyVino.Api.Features.Wines.Repositories;

public class WineRepository(IDbConnectionFactory connectionFactory) : IWineRepository
{
    private const string SelectColumns = """
        id, winery_id, winery_name_text, name, description, wine_type, location_id,
        source_type, duplicate_of_wine_id, rating_sum, review_count, name_key, winery_text_key
        """;

    public async Task<Wine?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        var sql = $"SELECT {SelectColumns} FROM wines WHERE id = @Id;";
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QuerySingleOrDefaultAsync<Wine>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: ct));
    }

    public async Task<Wine?> GetVisibleByIdAsync(int id, int? currentUserId, bool isAdmin, CancellationToken ct = default)
    {
        const string sql = """
            SELECT w.id, w.winery_id, w.winery_name_text, w.name, w.description, w.wine_type,
                   w.location_id, w.source_type, w.duplicate_of_wine_id, w.rating_sum, w.review_count
            FROM wines w
            LEFT JOIN wineries wy ON wy.id = w.winery_id
            WHERE w.id = @Id
              AND (@IsAdmin = TRUE OR w.duplicate_of_wine_id IS NULL)
              AND (
                @IsAdmin = TRUE
                OR (@CurrentUserId IS NOT NULL AND wy.user_id = @CurrentUserId)
                OR (
                  (w.winery_id IS NULL OR wy.status = 2)
                  AND (
                    EXISTS (SELECT 1 FROM wine_vintages wv_pub WHERE wv_pub.wine_id = w.id AND wv_pub.approval_status = 2)
                    OR (@CurrentUserId IS NOT NULL AND EXISTS (SELECT 1 FROM wine_vintages wv_up WHERE wv_up.wine_id = w.id AND wv_up.uploaded_by_user_id = @CurrentUserId))
                  )
                )
              );
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QuerySingleOrDefaultAsync<Wine>(
            new CommandDefinition(sql, new { Id = id, CurrentUserId = currentUserId, IsAdmin = isAdmin }, cancellationToken: ct));
    }

    public async Task<IEnumerable<Wine>> GetByIdsAsync(IEnumerable<int> ids, CancellationToken ct = default)
    {
        var idList = ids as IReadOnlyCollection<int> ?? ids.ToArray();
        if (idList.Count == 0)
        {
            return [];
        }

        var sql = $"SELECT {SelectColumns} FROM wines WHERE id = ANY(@Ids) ORDER BY id;";
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QueryAsync<Wine>(
            new CommandDefinition(sql, new { Ids = idList.ToArray() }, cancellationToken: ct));
    }

    public Task<IEnumerable<Wine>> GetAllAsync(int pageNumber, int pageSize, int? wineryId = null, int? grapeId = null, int? yearFrom = null, int? yearTo = null, CancellationToken ct = default) =>
        GetAllAsync(pageNumber, pageSize, wineryId, grapeId, yearFrom, yearTo, null, false, ct);

    private const string GetAllFromAndWhereSql = """
        FROM wines w
        LEFT JOIN wineries wy ON wy.id = w.winery_id
        WHERE (@WineryId IS NULL OR w.winery_id = @WineryId)
          AND (@SourceType IS NULL OR w.source_type = @SourceType)
          AND (@IsAdmin = TRUE OR w.duplicate_of_wine_id IS NULL)
          AND (
            @IsAdmin = TRUE
            OR (@CurrentUserId IS NOT NULL AND wy.user_id = @CurrentUserId)
            OR (w.winery_id IS NULL OR wy.status = 2)
          )
          AND (
            @IsAdmin = TRUE
            OR (@CurrentUserId IS NOT NULL AND wy.user_id = @CurrentUserId)
            OR EXISTS (SELECT 1 FROM wine_vintages wv_pub WHERE wv_pub.wine_id = w.id AND wv_pub.approval_status = 2)
          )
          AND (@GrapeId IS NULL OR EXISTS (
                SELECT 1 FROM wine_vintages wv
                JOIN wine_grapes wg ON wg.wine_vintage_id = wv.id
                WHERE wv.wine_id = w.id AND wg.grape_id = @GrapeId
                  AND (@IsAdmin = TRUE
                       OR (@CurrentUserId IS NOT NULL AND (wy.user_id = @CurrentUserId OR wv.uploaded_by_user_id = @CurrentUserId))
                       OR wv.approval_status = 2)))
          AND (
                (@YearFrom IS NULL AND @YearTo IS NULL) OR EXISTS (
                    SELECT 1 FROM wine_vintages wv2
                    WHERE wv2.wine_id = w.id
                      AND (@YearFrom IS NULL OR wv2.year >= @YearFrom)
                      AND (@YearTo IS NULL OR wv2.year <= @YearTo)
                      AND (@IsAdmin = TRUE
                           OR (@CurrentUserId IS NOT NULL AND (wy.user_id = @CurrentUserId OR wv2.uploaded_by_user_id = @CurrentUserId))
                           OR wv2.approval_status = 2)
                )
              )
        """;

    public Task<IEnumerable<Wine>> GetAllAsync(int pageNumber, int pageSize, int? wineryId, int? grapeId, int? yearFrom, int? yearTo, int? currentUserId, bool isAdmin, CancellationToken ct = default) =>
        GetAllAsync(pageNumber, pageSize, wineryId, grapeId, yearFrom, yearTo, currentUserId, isAdmin, null, ct);

    public async Task<IEnumerable<Wine>> GetAllAsync(int pageNumber, int pageSize, int? wineryId, int? grapeId, int? yearFrom, int? yearTo, int? currentUserId, bool isAdmin, SourceType? origin, CancellationToken ct = default)
    {
        const string sql = $"""
            SELECT w.id, w.winery_id, w.winery_name_text, w.name, w.description, w.wine_type,
                   w.location_id, w.source_type, w.duplicate_of_wine_id, w.rating_sum, w.review_count
            {GetAllFromAndWhereSql}
            ORDER BY w.id
            OFFSET @Offset LIMIT @PageSize;
            """;
        var offset = (pageNumber - 1) * pageSize;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QueryAsync<Wine>(
            new CommandDefinition(sql, new
            {
                WineryId = wineryId,
                SourceType = origin.HasValue ? (int)origin.Value : (int?)null,
                GrapeId = grapeId,
                YearFrom = yearFrom,
                YearTo = yearTo,
                CurrentUserId = currentUserId,
                IsAdmin = isAdmin,
                Offset = offset,
                PageSize = pageSize
            }, cancellationToken: ct));
    }

    public Task<int> CountAsync(int? wineryId, int? grapeId, int? yearFrom, int? yearTo, int? currentUserId, bool isAdmin, CancellationToken ct = default) =>
        CountAsync(wineryId, grapeId, yearFrom, yearTo, currentUserId, isAdmin, null, ct);

    public async Task<int> CountAsync(int? wineryId, int? grapeId, int? yearFrom, int? yearTo, int? currentUserId, bool isAdmin, SourceType? origin, CancellationToken ct = default)
    {
        const string sql = $"""
            SELECT COUNT(*)::int
            {GetAllFromAndWhereSql};
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.ExecuteScalarAsync<int>(
            new CommandDefinition(sql, new
            {
                WineryId = wineryId,
                SourceType = origin.HasValue ? (int)origin.Value : (int?)null,
                GrapeId = grapeId,
                YearFrom = yearFrom,
                YearTo = yearTo,
                CurrentUserId = currentUserId,
                IsAdmin = isAdmin
            }, cancellationToken: ct));
    }

    public static int? GetMainGrapeId(IEnumerable<WineGrape>? grapes)
    {
        if (grapes == null) return null;
        var list = grapes as IReadOnlyCollection<WineGrape> ?? grapes.ToList();
        if (list.Count == 0) return null;
        return list
            .OrderByDescending(g => g.Percentage.HasValue)
            .ThenByDescending(g => g.Percentage ?? 0m)
            .ThenBy(g => g.GrapeId)
            .First()
            .GrapeId;
    }

    private sealed record CandidateVintageRow
    {
        public int Id { get; init; }
        public int WineId { get; init; }
        public int? Year { get; init; }
        public short ApprovalStatus { get; init; }
        public int? MainGrapeId { get; init; }
        public string? MainGrapeName { get; init; }

        public CandidateVintageRow() { }

        public CandidateVintageRow(int id, int wineId, int? year, short approvalStatus, int? mainGrapeId, string? mainGrapeName)
        {
            Id = id;
            WineId = wineId;
            Year = year;
            ApprovalStatus = approvalStatus;
            MainGrapeId = mainGrapeId;
            MainGrapeName = mainGrapeName;
        }
    }

    public Task<Wine> CreateWithFirstVintageAsync(Wine wine, WineVintage firstVintage, IEnumerable<WineGrape> grapes, CancellationToken ct) =>
        CreateWithFirstVintageAsync(wine, firstVintage, grapes, false, ct);

    public async Task<Wine> CreateWithFirstVintageAsync(Wine wine, WineVintage firstVintage, IEnumerable<WineGrape> grapes, bool confirmNewLabel = false, CancellationToken ct = default)
    {
        var (nameKey, wineryTextKey) = WineLabelNormalizer.ComputeWineKeys(wine.Name, wine.WineryNameText);
        const string insertWineSql = """
            INSERT INTO wines (winery_id, winery_name_text, name, description, wine_type, location_id, source_type, rating_sum, review_count, name_key, winery_text_key)
            VALUES (@WineryId, @WineryNameText, @Name, @Description, @WineType, @LocationId, @SourceType, 0, 0, @NameKey, @WineryTextKey)
            RETURNING id;
            """;
        const string insertVintageSql = """
            INSERT INTO wine_vintages (wine_id, year, alcohol_content, serving_temperature, serving_temperature_max, aging_advice, image_id, approval_status, uploaded_by_user_id, register_date, rating_sum, review_count)
            VALUES (@WineId, @Year, @AlcoholContent, @ServingTemperature, @ServingTemperatureMax, @AgingAdvice, @ImageId, @ApprovalStatus, @UploadedByUserId, @RegisterDate, 0, 0)
            RETURNING id;
            """;
        const string insertGrapeSql = """
            INSERT INTO wine_grapes (wine_vintage_id, grape_id, percentage)
            VALUES (@WineVintageId, @GrapeId, @Percentage);
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);

        if (wine.WineryId.HasValue)
        {
            var normalizedName = WineLabelNormalizer.Normalize(wine.Name);
            var lockKey = WineLabelNormalizer.ComputeAdvisoryLockKey(wine.WineryId.Value, normalizedName, wine.WineType);

            await connection.ExecuteAsync(
                new CommandDefinition("SELECT pg_advisory_xact_lock(@LockKey);", new { LockKey = lockKey }, transaction: transaction, cancellationToken: ct));

            const string findWinesSql = """
                SELECT id, winery_id, winery_name_text, name, description, wine_type, location_id,
                       source_type, duplicate_of_wine_id, rating_sum, review_count
                FROM wines
                WHERE winery_id = @WineryId
                  AND wine_type = @WineType
                  AND duplicate_of_wine_id IS NULL;
                """;

            var candidates = (await connection.QueryAsync<Wine>(
                new CommandDefinition(findWinesSql, new { WineryId = wine.WineryId.Value, WineType = (int)wine.WineType }, transaction: transaction, cancellationToken: ct))).ToList();

            var matchingCandidates = candidates.Where(c => WineLabelNormalizer.Normalize(c.Name) == normalizedName).ToList();
            if (matchingCandidates.Count > 0)
            {
                var newVintageMainGrapeId = GetMainGrapeId(grapes);
                var candidateIds = matchingCandidates.Select(c => c.Id).ToArray();

                const string findCandidateVintagesSql = """
                    SELECT 
                        wv.id AS Id,
                        wv.wine_id AS WineId,
                        wv.year AS Year,
                        wv.approval_status AS ApprovalStatus,
                        mg.grape_id AS MainGrapeId,
                        mg.grape_name AS MainGrapeName
                    FROM wine_vintages wv
                    LEFT JOIN LATERAL (
                        SELECT wg.grape_id, g.name AS grape_name
                        FROM wine_grapes wg
                        INNER JOIN grapes g ON g.id = wg.grape_id
                        WHERE wg.wine_vintage_id = wv.id
                        ORDER BY wg.percentage DESC NULLS LAST, wg.grape_id ASC
                        LIMIT 1
                    ) mg ON TRUE
                    WHERE wv.wine_id = ANY(@CandidateIds)
                    ORDER BY wv.year DESC NULLS LAST, wv.id DESC;
                    """;

                var candidateVintages = (await connection.QueryAsync<CandidateVintageRow>(
                    new CommandDefinition(findCandidateVintagesSql, new { CandidateIds = candidateIds }, transaction: transaction, cancellationToken: ct))).ToList();

                void ThrowConflict(Wine targetWine, List<CandidateVintageRow> targetVintages)
                {
                    var existingVintageSummaries = targetVintages
                        .OrderByDescending(v => v.Year.HasValue)
                        .ThenByDescending(v => v.Year)
                        .Select(v => new ExistingVintageSummaryDto(v.Year, v.MainGrapeId, v.MainGrapeName))
                        .ToList();

                    var existingVintage = firstVintage.Year.HasValue
                        ? targetVintages.FirstOrDefault(v => v.Year == firstVintage.Year)
                        : null;

                    if (existingVintage != null)
                    {
                        throw new ConflictException(
                            $"Ya existe el vino '{targetWine.Name}' con la cosecha {firstVintage.Year} en esta bodega.",
                            new Dictionary<string, object?>
                            {
                                ["code"] = "WINE_VINTAGE_DUPLICATE",
                                ["existingWineId"] = targetWine.Id,
                                ["existingVintageId"] = existingVintage.Id,
                                ["existingVintages"] = existingVintageSummaries
                            });
                    }

                    throw new ConflictException(
                        $"Ya existe el vino '{targetWine.Name}' en esta bodega. Podés agregarle una nueva cosecha.",
                        new Dictionary<string, object?>
                        {
                            ["code"] = "WINE_EXISTS_ADD_VINTAGE",
                            ["existingWineId"] = targetWine.Id,
                            ["existingVintages"] = existingVintageSummaries
                        });
                }

                if (!confirmNewLabel)
                {
                    if (newVintageMainGrapeId.HasValue)
                    {
                        var sharingCandidate = matchingCandidates
                            .Where(w => candidateVintages.Any(v => v.WineId == w.Id && v.MainGrapeId == newVintageMainGrapeId.Value))
                            .OrderBy(w => w.Id)
                            .FirstOrDefault();

                        var candidateWithoutGrapes = sharingCandidate == null
                            ? matchingCandidates
                                .Where(w =>
                                {
                                    var vintagesForWine = candidateVintages.Where(v => v.WineId == w.Id).ToList();
                                    return vintagesForWine.Count == 0 || vintagesForWine.All(v => !v.MainGrapeId.HasValue);
                                })
                                .OrderBy(w => w.Id)
                                .FirstOrDefault()
                            : null;

                        var existingWine = sharingCandidate ?? candidateWithoutGrapes;
                        if (existingWine != null)
                        {
                            ThrowConflict(existingWine, candidateVintages.Where(v => v.WineId == existingWine.Id).ToList());
                        }
                    }
                    else
                    {
                        var existingWine = matchingCandidates.OrderBy(w => w.Id).First();
                        ThrowConflict(existingWine, candidateVintages.Where(v => v.WineId == existingWine.Id).ToList());
                    }
                }
                else
                {
                    if (newVintageMainGrapeId.HasValue)
                    {
                        var candidateWithSameGrape = matchingCandidates
                            .Where(w => candidateVintages.Any(v => v.WineId == w.Id && v.MainGrapeId == newVintageMainGrapeId.Value))
                            .OrderBy(w => w.Id)
                            .FirstOrDefault();

                        if (candidateWithSameGrape != null)
                        {
                            ThrowConflict(candidateWithSameGrape, candidateVintages.Where(v => v.WineId == candidateWithSameGrape.Id).ToList());
                        }
                    }
                }
            }
        }

        var wineId = await connection.ExecuteScalarAsync<int>(
            new CommandDefinition(insertWineSql, new
            {
                wine.WineryId,
                wine.WineryNameText,
                wine.Name,
                wine.Description,
                WineType = (int)wine.WineType,
                wine.LocationId,
                SourceType = (int)wine.SourceType,
                NameKey = nameKey,
                WineryTextKey = wineryTextKey
            }, transaction: transaction, cancellationToken: ct));

        var vintageId = await connection.ExecuteScalarAsync<int>(
            new CommandDefinition(insertVintageSql, new
            {
                WineId = wineId,
                firstVintage.Year,
                firstVintage.AlcoholContent,
                firstVintage.ServingTemperature,
                firstVintage.ServingTemperatureMax,
                firstVintage.AgingAdvice,
                firstVintage.ImageId,
                ApprovalStatus = (int)firstVintage.ApprovalStatus,
                firstVintage.UploadedByUserId,
                firstVintage.RegisterDate
            }, transaction: transaction, cancellationToken: ct));

        foreach (var grape in grapes)
        {
            await connection.ExecuteAsync(
                new CommandDefinition(insertGrapeSql, new
                {
                    WineVintageId = vintageId,
                    grape.GrapeId,
                    grape.Percentage
                }, transaction: transaction, cancellationToken: ct));
        }

        await transaction.CommitAsync(ct);
        return wine with { Id = wineId, NameKey = nameKey, WineryTextKey = wineryTextKey };
    }

    public async Task<bool> UpdateAsync(Wine wine, CancellationToken ct = default)
    {
        var (nameKey, wineryTextKey) = WineLabelNormalizer.ComputeWineKeys(wine.Name, wine.WineryNameText);
        const string sql = """
            UPDATE wines
            SET winery_id = @WineryId,
                winery_name_text = @WineryNameText,
                name = @Name,
                description = @Description,
                wine_type = @WineType,
                location_id = @LocationId,
                source_type = @SourceType,
                name_key = @NameKey,
                winery_text_key = @WineryTextKey
            WHERE id = @Id;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        var rows = await connection.ExecuteAsync(
            new CommandDefinition(sql, new
            {
                wine.Id,
                wine.WineryId,
                wine.WineryNameText,
                wine.Name,
                wine.Description,
                WineType = (int)wine.WineType,
                wine.LocationId,
                SourceType = (int)wine.SourceType,
                NameKey = nameKey,
                WineryTextKey = wineryTextKey
            }, cancellationToken: ct));
        return rows > 0;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        const string sql = "DELETE FROM wines WHERE id = @Id;";
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        var rows = await connection.ExecuteAsync(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: ct));
        return rows > 0;
    }

    public async Task<bool> ExistsByIdAsync(int id, CancellationToken ct = default)
    {
        const string sql = "SELECT 1 FROM wines WHERE id = @Id LIMIT 1;";
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.ExecuteScalarAsync<bool>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: ct));
    }

    public async Task<WineUsageCounts> GetUsageCountsAsync(int id, CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                (SELECT COUNT(*) FROM wines WHERE duplicate_of_wine_id = @Id)::int AS DuplicateWinesCount,
                (SELECT COUNT(*) FROM reviews r JOIN wine_vintages wv ON wv.id = r.wine_vintage_id WHERE wv.wine_id = @Id)::int AS ReviewCount,
                (SELECT COUNT(*) FROM user_wines WHERE wine_id = @Id)::int AS UserWineCount,
                (SELECT COUNT(*) FROM cellar_items ci JOIN wine_vintages wv ON wv.id = ci.wine_vintage_id WHERE wv.wine_id = @Id)::int AS CellarItemCount;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QuerySingleAsync<WineUsageCounts>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: ct));
    }

    public async Task<IEnumerable<Wine>> GetUnclaimedByNameLikeAsync(string nameFragment, CancellationToken ct = default)
    {
        const string sql = """
            SELECT id, winery_id, winery_name_text, name, description, wine_type,
                   location_id, source_type, duplicate_of_wine_id, rating_sum, review_count
            FROM wines
            WHERE winery_id IS NULL
              AND duplicate_of_wine_id IS NULL
              AND winery_name_text ILIKE @Pattern
            ORDER BY id;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QueryAsync<Wine>(
            new CommandDefinition(sql, new { Pattern = $"%{nameFragment}%" }, cancellationToken: ct));
    }

    public async Task<int> ClaimWinesAsync(int wineryId, IEnumerable<int> wineIds, CancellationToken ct = default)
    {
        var wineIdsArray = wineIds as int[] ?? wineIds.ToArray();
        if (wineIdsArray.Length == 0) return 0;

        const string updateWinesSql = """
            UPDATE wines
            SET winery_id = @WineryId,
                source_type = @SourceType
            WHERE id = ANY(@WineIds)
              AND winery_id IS NULL
            RETURNING id;
            """;

        const string updateVintagesSql = """
            UPDATE wine_vintages
            SET approval_status = @ApprovedStatus
            WHERE wine_id = ANY(@ClaimedWineIds)
              AND approval_status = @PendingStatus;
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);

        var claimedWineIds = (await connection.QueryAsync<int>(
            new CommandDefinition(updateWinesSql, new
            {
                WineryId = wineryId,
                SourceType = (int)SourceType.Official,
                WineIds = wineIdsArray
            }, transaction: transaction, cancellationToken: ct))).ToList();

        if (claimedWineIds.Count > 0)
        {
            await connection.ExecuteAsync(
                new CommandDefinition(updateVintagesSql, new
                {
                    ClaimedWineIds = claimedWineIds.ToArray(),
                    ApprovedStatus = (int)ApprovalStatus.Approved,
                    PendingStatus = (int)ApprovalStatus.Pending
                }, transaction: transaction, cancellationToken: ct));
        }

        await transaction.CommitAsync(ct);
        return claimedWineIds.Count;
    }

    public Task<Wine?> FindDuplicateCandidateAsync(string name, string winery, CancellationToken ct = default) =>
        FindDuplicateCandidateAsync(name, winery, null, null, ct);

    public async Task<Wine?> FindDuplicateCandidateAsync(string name, string winery, WineType? wineType, int? mainGrapeId = null, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(winery))
            return null;

        const string sql = """
            SELECT w.id, w.winery_id, w.winery_name_text, w.name, w.description, w.wine_type,
                   w.location_id, w.source_type, w.duplicate_of_wine_id, w.rating_sum, w.review_count
            FROM wines w
            LEFT JOIN wineries wy ON wy.id = w.winery_id
            WHERE w.duplicate_of_wine_id IS NULL
              AND (@WineType IS NULL OR w.wine_type = @WineType)
              AND (
                  @MainGrapeId IS NULL
                  OR EXISTS (
                      SELECT 1
                      FROM wine_vintages wv
                      INNER JOIN wine_grapes wg ON wg.wine_vintage_id = wv.id
                      WHERE wv.wine_id = w.id AND wg.grape_id = @MainGrapeId
                  )
                  OR NOT EXISTS (
                      SELECT 1
                      FROM wine_vintages wv
                      INNER JOIN wine_grapes wg ON wg.wine_vintage_id = wv.id
                      WHERE wv.wine_id = w.id
                  )
              )
              AND (
                  LOWER(TRIM(w.name)) = LOWER(TRIM(@Name))
                  OR similarity(w.name, @Name) > 0.35
              )
              AND (
                  LOWER(TRIM(COALESCE(w.winery_name_text, ''))) = LOWER(TRIM(@Winery))
                  OR LOWER(TRIM(COALESCE(wy.name, ''))) = LOWER(TRIM(@Winery))
                  OR similarity(COALESCE(w.winery_name_text, ''), @Winery) > 0.35
                  OR similarity(COALESCE(wy.name, ''), @Winery) > 0.35
              )
            ORDER BY
                (GREATEST(
                    similarity(w.name, @Name),
                    CASE WHEN LOWER(TRIM(w.name)) = LOWER(TRIM(@Name)) THEN 1.0 ELSE 0.0 END
                ) +
                GREATEST(
                    similarity(COALESCE(w.winery_name_text, ''), @Winery),
                    similarity(COALESCE(wy.name, ''), @Winery),
                    CASE WHEN LOWER(TRIM(COALESCE(w.winery_name_text, ''))) = LOWER(TRIM(@Winery)) OR LOWER(TRIM(COALESCE(wy.name, ''))) = LOWER(TRIM(@Winery)) THEN 1.0 ELSE 0.0 END
                )) DESC
            LIMIT 1;
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QuerySingleOrDefaultAsync<Wine>(
            new CommandDefinition(sql, new
            {
                Name = name.Trim(),
                Winery = winery.Trim(),
                WineType = wineType.HasValue ? (int)wineType.Value : (int?)null,
                MainGrapeId = mainGrapeId
            }, cancellationToken: ct));
    }

    // Umbral de similitud por trigramas: 0 a 1, cuanto más alto más estricto.
    // 0.25 tolera errores de tipeo normales (letras de más/de menos, mayúsculas) sin devolver basura.
    private const double SimilarityThreshold = 0.25;
    public Task<IEnumerable<Wine>> SearchAsync(string? name, string? winery, int? year, WineType? wineType, int pageNumber, int pageSize, CancellationToken ct = default) =>
        SearchAsync(name, winery, year, wineType, pageNumber, pageSize, null, false, ct);

    public async Task<IEnumerable<Wine>> SearchAsync(string? name, string? winery, int? year, WineType? wineType, int pageNumber, int pageSize, int? currentUserId, bool isAdmin, CancellationToken ct = default)
    {
        var hasSearchTerm = !string.IsNullOrWhiteSpace(name) || !string.IsNullOrWhiteSpace(winery);

        const string sql = """
            SELECT w.id, w.winery_id, w.winery_name_text, w.name, w.description, w.wine_type,
                w.location_id, w.source_type, w.duplicate_of_wine_id, w.rating_sum, w.review_count
            FROM wines w
            LEFT JOIN wineries wy ON wy.id = w.winery_id
            WHERE (@IsAdmin = TRUE OR w.duplicate_of_wine_id IS NULL)
              AND (
                @IsAdmin = TRUE
                OR (@CurrentUserId IS NOT NULL AND wy.user_id = @CurrentUserId)
                OR (w.winery_id IS NULL OR wy.status = 2)
            )
            AND (
                @IsAdmin = TRUE
                OR (@CurrentUserId IS NOT NULL AND wy.user_id = @CurrentUserId)
                OR EXISTS (SELECT 1 FROM wine_vintages wv_pub WHERE wv_pub.wine_id = w.id AND wv_pub.approval_status = 2)
                OR (@CurrentUserId IS NOT NULL AND EXISTS (SELECT 1 FROM wine_vintages wv_up WHERE wv_up.wine_id = w.id AND wv_up.uploaded_by_user_id = @CurrentUserId))
            )
            AND (@Name IS NULL
                OR w.name ILIKE @NamePattern
                OR similarity(w.name, @Name) > @Threshold)
            AND (@Winery IS NULL
                OR w.winery_name_text ILIKE @WineryPattern
                OR wy.name ILIKE @WineryPattern
                OR similarity(COALESCE(w.winery_name_text, ''), @Winery) > @Threshold
                OR similarity(COALESCE(wy.name, ''), @Winery) > @Threshold)
            AND (@WineType IS NULL OR w.wine_type = @WineType)
            AND (@Year IS NULL OR EXISTS (
                    SELECT 1 FROM wine_vintages wv WHERE wv.wine_id = w.id AND wv.year = @Year
                    AND (@IsAdmin = TRUE
                         OR (@CurrentUserId IS NOT NULL AND (wy.user_id = @CurrentUserId OR wv.uploaded_by_user_id = @CurrentUserId))
                         OR wv.approval_status = 2)
                ))
            ORDER BY
            GREATEST(
                CASE WHEN @Name IS NULL THEN 0 ELSE similarity(w.name, @Name) END,
                CASE WHEN @Winery IS NULL THEN 0 ELSE GREATEST(
                    similarity(COALESCE(w.winery_name_text, ''), @Winery),
                    similarity(COALESCE(wy.name, ''), @Winery)
                ) END
            ) DESC,
            w.id
            OFFSET @Offset LIMIT @PageSize;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QueryAsync<Wine>(
            new CommandDefinition(sql, new
            {
                Name = name,
                NamePattern = name is null ? null : $"%{name}%",
                Winery = winery,
                WineryPattern = winery is null ? null : $"%{winery}%",
                Threshold = SimilarityThreshold,
                WineType = wineType.HasValue ? (int)wineType.Value : (int?)null,
                Year = year,
                CurrentUserId = currentUserId,
                IsAdmin = isAdmin,
                HasSearchTerm = hasSearchTerm,
                Offset = (pageNumber - 1) * pageSize,
                PageSize = pageSize
            }, cancellationToken: ct));
    }

    public const double SearchSimilarityThreshold = 0.3;

    private const string SearchCatalogLocationJoinsSql = """
        FROM wines w
        LEFT JOIN wineries wy ON wy.id = w.winery_id
        LEFT JOIN locations loc ON loc.id = w.location_id
        LEFT JOIN cities c ON c.id = loc.city_id
        LEFT JOIN states s ON s.id = c.state_id
        LEFT JOIN locations wy_loc ON wy_loc.id = wy.location_id
        LEFT JOIN cities wy_c ON wy_c.id = wy_loc.city_id
        LEFT JOIN states wy_s ON wy_s.id = wy_c.state_id
        """;

    private const string SearchCatalogWhereSql = """
        WHERE (@IsAdmin = TRUE OR w.duplicate_of_wine_id IS NULL)
          AND (
            @IsAdmin = TRUE
            OR (@CurrentUserId IS NOT NULL AND wy.user_id = @CurrentUserId)
            OR wy.status IS NULL
            OR wy.status != 3
          )
          AND (
            @IsAdmin = TRUE
            OR (@CurrentUserId IS NOT NULL AND wy.user_id = @CurrentUserId)
            OR EXISTS (SELECT 1 FROM wine_vintages wv_pub WHERE wv_pub.wine_id = w.id AND wv_pub.approval_status = 2)
            OR (@CurrentUserId IS NOT NULL AND EXISTS (SELECT 1 FROM wine_vintages wv_up WHERE wv_up.wine_id = w.id AND wv_up.uploaded_by_user_id = @CurrentUserId))
          )
        AND (@SearchKey IS NULL OR (
            w.name_key LIKE @SearchKeyPattern
            OR wy.name_key LIKE @SearchKeyPattern
            OR w.winery_text_key LIKE @SearchKeyPattern
            OR similarity(w.name_key, @SearchKey) > @Threshold
            OR similarity(COALESCE(wy.name_key, w.winery_text_key, ''), @SearchKey) > @Threshold
            OR EXISTS (
                SELECT 1
                FROM wine_vintages wv_sg
                INNER JOIN wine_grapes wg_sg ON wg_sg.wine_vintage_id = wv_sg.id
                INNER JOIN grapes g_sg ON g_sg.id = wg_sg.grape_id
                WHERE wv_sg.wine_id = w.id
                  AND (@IsAdmin = TRUE
                       OR (@CurrentUserId IS NOT NULL AND (wy.user_id = @CurrentUserId OR wv_sg.uploaded_by_user_id = @CurrentUserId))
                       OR wv_sg.approval_status = 2)
                  AND replace(translate(lower(g_sg.name), 'áéíóúüñ', 'aeiouun'), ' ', '') LIKE @SearchKeyPattern
            )
            OR replace(translate(lower(COALESCE(c.name, '')), 'áéíóúüñ', 'aeiouun'), ' ', '') LIKE @SearchKeyPattern
            OR replace(translate(lower(COALESCE(s.name, '')), 'áéíóúüñ', 'aeiouun'), ' ', '') LIKE @SearchKeyPattern
            OR replace(translate(lower(COALESCE(wy_c.name, '')), 'áéíóúüñ', 'aeiouun'), ' ', '') LIKE @SearchKeyPattern
            OR replace(translate(lower(COALESCE(wy_s.name, '')), 'áéíóúüñ', 'aeiouun'), ' ', '') LIKE @SearchKeyPattern
            OR (@SearchKey = 'patagonia'
                AND replace(translate(lower(COALESCE(s.name, wy_s.name, '')), 'áéíóúüñ', 'aeiouun'), ' ', '')
                    IN ('rionegro', 'neuquen', 'chubut', 'lapampa', 'santacruz', 'tierradelfuego'))
            OR (@SearchWineType IS NOT NULL AND w.wine_type = @SearchWineType)
        ))
        AND (@SearchYear IS NULL OR EXISTS (
            SELECT 1 FROM wine_vintages wv_sy
            WHERE wv_sy.wine_id = w.id
              AND wv_sy.year = @SearchYear
              AND (@IsAdmin = TRUE
                   OR (@CurrentUserId IS NOT NULL AND (wy.user_id = @CurrentUserId OR wv_sy.uploaded_by_user_id = @CurrentUserId))
                   OR wv_sy.approval_status = 2)
        ))
        AND (@Name IS NULL
            OR w.name ILIKE @NamePattern
            OR w.name % @Name)
        AND (@Winery IS NULL
            OR wy.name ILIKE @WineryPattern
            OR w.winery_name_text ILIKE @WineryPattern
            OR wy.name % @Winery
            OR w.winery_name_text % @Winery)
        AND (@WineType IS NULL OR w.wine_type = @WineType)
        AND (@GrapeId IS NULL OR EXISTS (
                SELECT 1 FROM wine_vintages wv_g
                JOIN wine_grapes wg ON wg.wine_vintage_id = wv_g.id
                WHERE wv_g.wine_id = w.id
                  AND wg.grape_id = @GrapeId
                  AND (@IsAdmin = TRUE
                       OR (@CurrentUserId IS NOT NULL AND (wy.user_id = @CurrentUserId OR wv_g.uploaded_by_user_id = @CurrentUserId))
                       OR wv_g.approval_status = 2)
            ))
        AND (@StateId IS NULL OR COALESCE(s.id, wy_s.id) = @StateId)
        AND (@WineryId IS NULL OR w.winery_id = @WineryId)
        AND (@SourceType IS NULL OR w.source_type = @SourceType)
        AND (@MinRating IS NULL OR (w.review_count > 0 AND ROUND((w.rating_sum / w.review_count), 1) >= @MinRating))
        AND (@MaxRating IS NULL OR (w.review_count > 0 AND ROUND((w.rating_sum / w.review_count), 1) <= @MaxRating))
        AND (@Year IS NULL OR EXISTS (
                SELECT 1 FROM wine_vintages wv WHERE wv.wine_id = w.id AND wv.year = @Year
                AND (@IsAdmin = TRUE
                     OR (@CurrentUserId IS NOT NULL AND (wy.user_id = @CurrentUserId OR wv.uploaded_by_user_id = @CurrentUserId))
                     OR wv.approval_status = 2)
            ))
        """;

    internal static (string? SearchKey, int? SearchYear, int? SearchWineType, bool IsTooShort) ParseFreeTextSearch(string? search)
    {
        if (string.IsNullOrWhiteSpace(search))
        {
            return (null, null, null, false);
        }

        var normalized = WineLabelNormalizer.Normalize(search);
        if (string.IsNullOrEmpty(normalized))
        {
            return (null, null, null, true);
        }

        var tokens = normalized.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        int? searchYear = null;
        var textTokens = new List<string>(tokens.Length);

        foreach (var token in tokens)
        {
            if (searchYear is null
                && token.Length == 4
                && int.TryParse(token, out var parsedYear)
                && parsedYear is >= 1900 and <= 2100)
            {
                searchYear = parsedYear;
            }
            else
            {
                textTokens.Add(token);
            }
        }

        var remainingKey = textTokens.Count > 0 ? string.Concat(textTokens) : null;

        if (searchYear is null && (remainingKey is null || remainingKey.Length < 2))
        {
            return (null, null, null, true);
        }

        var effectiveKey = remainingKey is not null && remainingKey.Length >= 2 ? remainingKey : null;
        var searchWineType = ParseSearchWineType(effectiveKey);

        return (effectiveKey, searchYear, searchWineType, false);
    }

    private static int? ParseSearchWineType(string? searchKey) => searchKey switch
    {
        "tinto" or "tintos" or "red" => (int)WineType.Red,
        "blanco" or "blancos" or "white" => (int)WineType.White,
        "rosado" or "rosados" or "rose" => (int)WineType.Rose,
        "espumante" or "espumantes" or "espumoso" or "espumosos" or "sparkling" or "champagne" => (int)WineType.Sparkling,
        "naranjo" or "naranjos" or "orange" => (int)WineType.Orange,
        _ => null,
    };

    internal static DynamicParameters? BuildCatalogSearchParameters(
        string? search,
        string? name,
        string? winery,
        int? year,
        WineType? wineType,
        int? currentUserId,
        bool isAdmin,
        int? grapeId,
        int? stateId,
        int? wineryId,
        SourceType? origin,
        out bool hasOtherSearchTerms) =>
        BuildCatalogSearchParameters(search, name, winery, year, wineType, currentUserId, isAdmin, grapeId, stateId, wineryId, origin, null, out hasOtherSearchTerms);

    internal static DynamicParameters? BuildCatalogSearchParameters(
        string? search,
        string? name,
        string? winery,
        int? year,
        WineType? wineType,
        int? currentUserId,
        bool isAdmin,
        int? grapeId,
        int? stateId,
        int? wineryId,
        SourceType? origin,
        decimal? minRating,
        out bool hasOtherSearchTerms,
        decimal? maxRating = null)
    {
        var (searchKey, searchYear, searchWineType, isTooShort) = ParseFreeTextSearch(search);
        if (isTooShort)
        {
            hasOtherSearchTerms = false;
            return null;
        }

        var cleanName = string.IsNullOrWhiteSpace(name) ? null : name.Trim();
        var cleanWinery = string.IsNullOrWhiteSpace(winery) ? null : winery.Trim();
        hasOtherSearchTerms = cleanName is not null || cleanWinery is not null;
        var hasSearchTerm = searchKey is not null || searchYear.HasValue || hasOtherSearchTerms;

        var parameters = new DynamicParameters();
        parameters.Add("SearchKey", searchKey, DbType.String);
        parameters.Add("SearchKeyPrefix", searchKey is null ? null : $"{searchKey}%", DbType.String);
        parameters.Add("SearchKeyPattern", searchKey is null ? null : $"%{searchKey}%", DbType.String);
        parameters.Add("SearchYear", searchYear, DbType.Int32);
        parameters.Add("SearchWineType", searchWineType, DbType.Int32);
        parameters.Add("Threshold", SearchSimilarityThreshold, DbType.Double);
        parameters.Add("Name", cleanName, DbType.String);
        parameters.Add("NamePattern", cleanName is null ? null : $"%{cleanName}%", DbType.String);
        parameters.Add("Winery", cleanWinery, DbType.String);
        parameters.Add("WineryPattern", cleanWinery is null ? null : $"%{cleanWinery}%", DbType.String);
        parameters.Add("WineType", wineType.HasValue ? (int)wineType.Value : null, DbType.Int32);
        parameters.Add("Year", year, DbType.Int32);
        parameters.Add("GrapeId", grapeId, DbType.Int32);
        parameters.Add("StateId", stateId, DbType.Int32);
        parameters.Add("WineryId", wineryId, DbType.Int32);
        parameters.Add("SourceType", origin.HasValue ? (int)origin.Value : null, DbType.Int32);
        parameters.Add("MinRating", minRating, DbType.Decimal);
        parameters.Add("MaxRating", maxRating, DbType.Decimal);
        parameters.Add("CurrentUserId", currentUserId, DbType.Int32);
        parameters.Add("IsAdmin", isAdmin, DbType.Boolean);
        parameters.Add("HasSearchTerm", hasSearchTerm, DbType.Boolean);
        parameters.Add("HasOtherSearchTerms", hasOtherSearchTerms, DbType.Boolean);
        return parameters;
    }

    public Task<IEnumerable<CatalogWineItemDto>> SearchCatalogAsync(
        string? search,
        string? name,
        string? winery,
        int? year,
        WineType? wineType,
        int pageNumber,
        int pageSize,
        int? currentUserId,
        bool isAdmin,
        int? grapeId = null,
        int? stateId = null,
        int? wineryId = null,
        CancellationToken ct = default) =>
        SearchCatalogAsync(search, name, winery, year, wineType, pageNumber, pageSize, currentUserId, isAdmin, grapeId, stateId, wineryId, null, ct);

    public Task<IEnumerable<CatalogWineItemDto>> SearchCatalogAsync(
        string? search,
        string? name,
        string? winery,
        int? year,
        WineType? wineType,
        int pageNumber,
        int pageSize,
        int? currentUserId,
        bool isAdmin,
        int? grapeId,
        int? stateId,
        int? wineryId,
        SourceType? origin,
        CancellationToken ct = default) =>
        SearchCatalogAsync(search, name, winery, year, wineType, pageNumber, pageSize, currentUserId, isAdmin, grapeId, stateId, wineryId, origin, null, ct: ct);

    public async Task<IEnumerable<CatalogWineItemDto>> SearchCatalogAsync(
        string? search,
        string? name,
        string? winery,
        int? year,
        WineType? wineType,
        int pageNumber,
        int pageSize,
        int? currentUserId,
        bool isAdmin,
        int? grapeId,
        int? stateId,
        int? wineryId,
        SourceType? origin,
        decimal? minRating,
        decimal? maxRating = null,
        CancellationToken ct = default)
    {
        var parameters = BuildCatalogSearchParameters(
            search, name, winery, year, wineType, currentUserId, isAdmin, grapeId, stateId, wineryId, origin, minRating, out _, maxRating);
        if (parameters is null)
        {
            return [];
        }

        parameters.Add("Offset", (pageNumber - 1) * pageSize);
        parameters.Add("PageSize", pageSize);

        const string sql = $"""
            SELECT
                w.id AS Id,
                w.winery_id AS WineryId,
                w.winery_name_text AS WineryNameText,
                COALESCE(wy.name, w.winery_name_text) AS WineryName,
                w.name AS Name,
                w.description AS Description,
                CASE w.wine_type
                    WHEN 1 THEN 'Red'
                    WHEN 2 THEN 'White'
                    WHEN 3 THEN 'Rose'
                    WHEN 4 THEN 'Sparkling'
                    WHEN 5 THEN 'Orange'
                    ELSE 'Red'
                END AS WineType,
                w.location_id AS LocationId,
                COALESCE(c.name || ', ' || s.name, s.name, wy_c.name || ', ' || wy_s.name, wy_s.name, 'Mendoza, Argentina') AS RegionName,
                COALESCE(main_grape.grape_name, CASE w.wine_type
                    WHEN 1 THEN 'Tinto'
                    WHEN 2 THEN 'Blanco'
                    WHEN 3 THEN 'Rosado'
                    WHEN 4 THEN 'Espumoso'
                    WHEN 5 THEN 'Naranjo'
                    ELSE 'Tinto'
                END) AS Varietal,
                latest_vintage.year AS Vintage,
                latest_vintage.image_id AS ImageId,
                CASE WHEN latest_vintage.image_id IS NOT NULL THEN '/api/images/' || latest_vintage.image_id || '?variant=card' ELSE NULL END AS ImageUrl,
                CASE w.source_type
                    WHEN 1 THEN 'Community'
                    WHEN 2 THEN 'Official'
                    ELSE 'Community'
                END AS SourceType,
                w.duplicate_of_wine_id AS DuplicateOfWineId,
                CASE
                    WHEN w.review_count >= 5 THEN ROUND((w.rating_sum / w.review_count), 1)
                    WHEN w.review_count > 0 THEN ROUND((w.rating_sum / w.review_count), 1)
                    ELSE NULL
                END AS AverageRating,
                w.review_count AS ReviewCount,
                wy.logo_image_id AS WineryLogoImageId
            {SearchCatalogLocationJoinsSql}
            LEFT JOIN LATERAL (
                SELECT wv.year, wv.image_id
                FROM wine_vintages wv
                WHERE wv.wine_id = w.id
                  AND (@IsAdmin = TRUE
                       OR (@CurrentUserId IS NOT NULL AND (wy.user_id = @CurrentUserId OR wv.uploaded_by_user_id = @CurrentUserId))
                       OR wv.approval_status = 2)
                ORDER BY
                    CASE WHEN wv.approval_status = 2 THEN 1 ELSE 0 END DESC,
                    wv.year DESC NULLS LAST,
                    wv.id DESC
                LIMIT 1
            ) latest_vintage ON TRUE
            LEFT JOIN LATERAL (
                SELECT g.name AS grape_name
                FROM wine_grapes wg
                INNER JOIN grapes g ON g.id = wg.grape_id
                WHERE wg.wine_vintage_id = (
                    SELECT wv2.id
                    FROM wine_vintages wv2
                    WHERE wv2.wine_id = w.id
                      AND (@IsAdmin = TRUE
                           OR (@CurrentUserId IS NOT NULL AND (wy.user_id = @CurrentUserId OR wv2.uploaded_by_user_id = @CurrentUserId))
                           OR wv2.approval_status = 2)
                    ORDER BY
                        CASE WHEN wv2.approval_status = 2 THEN 1 ELSE 0 END DESC,
                        wv2.year DESC NULLS LAST,
                        wv2.id DESC
                    LIMIT 1
                )
                ORDER BY wg.percentage DESC NULLS LAST, g.name ASC
                LIMIT 1
            ) main_grape ON TRUE
            {SearchCatalogWhereSql}
            ORDER BY
                CASE WHEN @SearchKey IS NOT NULL THEN
                    CASE
                        -- 1. Clave igual
                        WHEN w.name_key = @SearchKey OR wy.name_key = @SearchKey OR w.winery_text_key = @SearchKey THEN 4
                        -- 2. Empieza con la clave
                        WHEN w.name_key LIKE @SearchKeyPrefix OR wy.name_key LIKE @SearchKeyPrefix OR w.winery_text_key LIKE @SearchKeyPrefix THEN 3
                        -- 3. Contiene la clave
                        WHEN w.name_key LIKE @SearchKeyPattern OR wy.name_key LIKE @SearchKeyPattern OR w.winery_text_key LIKE @SearchKeyPattern THEN 2
                        -- 4. Mayor similitud
                        WHEN similarity(w.name_key, @SearchKey) > @Threshold
                             OR similarity(COALESCE(wy.name_key, w.winery_text_key, ''), @SearchKey) > @Threshold THEN 1
                        ELSE 0
                    END
                ELSE 0 END DESC,
                CASE WHEN @SearchKey IS NOT NULL THEN
                    GREATEST(
                        similarity(w.name_key, @SearchKey),
                        similarity(COALESCE(wy.name_key, w.winery_text_key, ''), @SearchKey)
                    )
                ELSE
                    CASE WHEN @HasOtherSearchTerms = TRUE THEN
                        GREATEST(
                            CASE WHEN @Name IS NOT NULL THEN similarity(w.name, @Name) ELSE 0 END,
                            CASE WHEN @Winery IS NOT NULL THEN
                                GREATEST(
                                    similarity(COALESCE(wy.name, ''), @Winery),
                                    similarity(COALESCE(w.winery_name_text, ''), @Winery)
                                )
                            ELSE 0 END
                        )
                    ELSE 0 END
                END DESC,
                w.review_count DESC,
                w.rating_sum DESC,
                w.name ASC,
                w.id ASC
            OFFSET @Offset LIMIT @PageSize;
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QueryAsync<CatalogWineItemDto>(
            new CommandDefinition(sql, parameters, cancellationToken: ct));
    }

    public Task<int> CountSearchCatalogAsync(
        string? search,
        string? name,
        string? winery,
        int? year,
        WineType? wineType,
        int? currentUserId,
        bool isAdmin,
        int? grapeId = null,
        int? stateId = null,
        int? wineryId = null,
        CancellationToken ct = default) =>
        CountSearchCatalogAsync(search, name, winery, year, wineType, currentUserId, isAdmin, grapeId, stateId, wineryId, null, ct);

    public Task<int> CountSearchCatalogAsync(
        string? search,
        string? name,
        string? winery,
        int? year,
        WineType? wineType,
        int? currentUserId,
        bool isAdmin,
        int? grapeId,
        int? stateId,
        int? wineryId,
        SourceType? origin,
        CancellationToken ct = default) =>
        CountSearchCatalogAsync(search, name, winery, year, wineType, currentUserId, isAdmin, grapeId, stateId, wineryId, origin, null, ct: ct);

    public async Task<int> CountSearchCatalogAsync(
        string? search,
        string? name,
        string? winery,
        int? year,
        WineType? wineType,
        int? currentUserId,
        bool isAdmin,
        int? grapeId,
        int? stateId,
        int? wineryId,
        SourceType? origin,
        decimal? minRating,
        decimal? maxRating = null,
        CancellationToken ct = default)
    {
        var parameters = BuildCatalogSearchParameters(
            search, name, winery, year, wineType, currentUserId, isAdmin, grapeId, stateId, wineryId, origin, minRating, out _, maxRating);
        if (parameters is null)
        {
            return 0;
        }

        const string sql = $"""
            SELECT COUNT(*)::int
            {SearchCatalogLocationJoinsSql}
            {SearchCatalogWhereSql};
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.ExecuteScalarAsync<int>(
            new CommandDefinition(sql, parameters, cancellationToken: ct));
    }

    public async Task<MergeWinesResultDto> MergeWinesAsync(int targetId, int duplicateId, CancellationToken ct = default)
    {
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);

        try
        {
            var movedVintages = 0;
            var mergedVintages = 0;
            var movedReviews = 0;
            var discardedReviews = 0;
            var movedCellarItems = 0;

            // 1. Obtener cosechas de ambos vinos
            const string getVintagesSql = "SELECT id, year FROM wine_vintages WHERE wine_id = @WineId;";
            var duplicateVintages = (await connection.QueryAsync<(int Id, int? Year)>(
                new CommandDefinition(getVintagesSql, new { WineId = duplicateId }, transaction: transaction, cancellationToken: ct))).ToList();
            var targetVintages = (await connection.QueryAsync<(int Id, int? Year)>(
                new CommandDefinition(getVintagesSql, new { WineId = targetId }, transaction: transaction, cancellationToken: ct))).ToList();

            foreach (var dupV in duplicateVintages)
            {
                var matchingTargetV = targetVintages.Cast<(int Id, int? Year)?>().FirstOrDefault(tv => tv!.Value.Year == dupV.Year);

                if (matchingTargetV is null)
                {
                    // Mover cosecha directamente al vino principal
                    const string moveVintageSql = "UPDATE wine_vintages SET wine_id = @TargetId WHERE id = @VintageId;";
                    await connection.ExecuteAsync(new CommandDefinition(
                        moveVintageSql, new { TargetId = targetId, VintageId = dupV.Id }, transaction: transaction, cancellationToken: ct));
                    movedVintages++;
                }
                else
                {
                    // Fusionar en la cosecha destino existente
                    mergedVintages++;
                    var targetVintageId = matchingTargetV.Value.Id;
                    var dupVintageId = dupV.Id;

                    // A) Reseñas
                    const string getDupReviewsSql = "SELECT id, user_id FROM reviews WHERE wine_vintage_id = @DupVintageId;";
                    var dupReviews = (await connection.QueryAsync<(int Id, int UserId)>(
                        new CommandDefinition(getDupReviewsSql, new { DupVintageId = dupVintageId }, transaction: transaction, cancellationToken: ct))).ToList();

                    foreach (var rev in dupReviews)
                    {
                        const string checkReviewSql = "SELECT 1 FROM reviews WHERE wine_vintage_id = @TargetVintageId AND user_id = @UserId LIMIT 1;";
                        var exists = await connection.ExecuteScalarAsync<bool>(
                            new CommandDefinition(checkReviewSql, new { TargetVintageId = targetVintageId, rev.UserId }, transaction: transaction, cancellationToken: ct));

                        if (exists)
                        {
                            const string deleteReviewSql = "DELETE FROM reviews WHERE id = @Id;";
                            await connection.ExecuteAsync(new CommandDefinition(
                                deleteReviewSql, new { rev.Id }, transaction: transaction, cancellationToken: ct));
                            discardedReviews++;
                        }
                        else
                        {
                            const string moveReviewSql = "UPDATE reviews SET wine_vintage_id = @TargetVintageId WHERE id = @Id;";
                            await connection.ExecuteAsync(new CommandDefinition(
                                moveReviewSql, new { TargetVintageId = targetVintageId, rev.Id }, transaction: transaction, cancellationToken: ct));
                            movedReviews++;
                        }
                    }

                    // B) Elementos de cava
                    const string getDupCellarItemsSql = "SELECT cellar_id, quantity FROM cellar_items WHERE wine_vintage_id = @DupVintageId;";
                    var dupCellarItems = (await connection.QueryAsync<(int CellarId, int Quantity)>(
                        new CommandDefinition(getDupCellarItemsSql, new { DupVintageId = dupVintageId }, transaction: transaction, cancellationToken: ct))).ToList();

                    foreach (var ci in dupCellarItems)
                    {
                        const string checkCellarItemSql = "SELECT quantity FROM cellar_items WHERE cellar_id = @CellarId AND wine_vintage_id = @TargetVintageId;";
                        var existingQty = await connection.QuerySingleOrDefaultAsync<int?>(
                            new CommandDefinition(checkCellarItemSql, new { ci.CellarId, TargetVintageId = targetVintageId }, transaction: transaction, cancellationToken: ct));

                        if (existingQty.HasValue)
                        {
                            const string sumCellarSql = """
                                UPDATE cellar_items
                                SET quantity = LEAST(999, quantity + @Quantity), updated_at = NOW()
                                WHERE cellar_id = @CellarId AND wine_vintage_id = @TargetVintageId;
                                DELETE FROM cellar_items WHERE cellar_id = @CellarId AND wine_vintage_id = @DupVintageId;
                                """;
                            await connection.ExecuteAsync(new CommandDefinition(
                                sumCellarSql, new { ci.CellarId, TargetVintageId = targetVintageId, DupVintageId = dupVintageId, ci.Quantity }, transaction: transaction, cancellationToken: ct));
                            movedCellarItems++;
                        }
                        else
                        {
                            const string moveCellarSql = """
                                UPDATE cellar_items
                                SET wine_vintage_id = @TargetVintageId
                                WHERE cellar_id = @CellarId AND wine_vintage_id = @DupVintageId;
                                """;
                            await connection.ExecuteAsync(new CommandDefinition(
                                moveCellarSql, new { ci.CellarId, TargetVintageId = targetVintageId, DupVintageId = dupVintageId }, transaction: transaction, cancellationToken: ct));
                            movedCellarItems++;
                        }
                    }

                    // C) Wine grapes: se conservan los del principal y se descartan los del duplicado
                    const string deleteGrapesSql = "DELETE FROM wine_grapes WHERE wine_vintage_id = @DupVintageId;";
                    await connection.ExecuteAsync(new CommandDefinition(
                        deleteGrapesSql, new { DupVintageId = dupVintageId }, transaction: transaction, cancellationToken: ct));

                    // D) Eliminar la cosecha del duplicado
                    const string deleteVintageSql = "DELETE FROM wine_vintages WHERE id = @DupVintageId;";
                    await connection.ExecuteAsync(new CommandDefinition(
                        deleteVintageSql, new { DupVintageId = dupVintageId }, transaction: transaction, cancellationToken: ct));

                    // E) Recalcular rating_sum y review_count de la cosecha destino
                    const string recalcTargetVintageSql = """
                        UPDATE wine_vintages
                        SET rating_sum = COALESCE((SELECT SUM(rating) FROM reviews WHERE wine_vintage_id = @TargetVintageId), 0),
                            review_count = COALESCE((SELECT COUNT(*) FROM reviews WHERE wine_vintage_id = @TargetVintageId), 0)
                        WHERE id = @TargetVintageId;
                        """;
                    await connection.ExecuteAsync(new CommandDefinition(
                        recalcTargetVintageSql, new { TargetVintageId = targetVintageId }, transaction: transaction, cancellationToken: ct));
                }
            }

            // 2. wine_pairings: copiar al principal los que falten y borrar los del duplicado
            const string mergePairingsSql = """
                INSERT INTO wine_pairings (wine_id, pairing_id)
                SELECT @TargetId, pairing_id
                FROM wine_pairings
                WHERE wine_id = @DuplicateId
                ON CONFLICT (wine_id, pairing_id) DO NOTHING;

                DELETE FROM wine_pairings WHERE wine_id = @DuplicateId;
                """;
            await connection.ExecuteAsync(new CommandDefinition(
                mergePairingsSql, new { TargetId = targetId, DuplicateId = duplicateId }, transaction: transaction, cancellationToken: ct));

            // 3. user_wines: combinar por usuario con OR y borrar los del duplicado
            const string mergeUserWinesSql = """
                INSERT INTO user_wines (user_id, wine_id, is_wanted, is_tried, is_favorite, created_at, updated_at)
                SELECT user_id, @TargetId, is_wanted, is_tried, is_favorite, created_at, NOW()
                FROM user_wines
                WHERE wine_id = @DuplicateId
                ON CONFLICT (user_id, wine_id) DO UPDATE
                SET is_wanted = user_wines.is_wanted OR EXCLUDED.is_wanted,
                    is_tried = user_wines.is_tried OR EXCLUDED.is_tried,
                    is_favorite = user_wines.is_favorite OR EXCLUDED.is_favorite,
                    updated_at = NOW();

                DELETE FROM user_wines WHERE wine_id = @DuplicateId;
                """;
            await connection.ExecuteAsync(new CommandDefinition(
                mergeUserWinesSql, new { TargetId = targetId, DuplicateId = duplicateId }, transaction: transaction, cancellationToken: ct));

            // 4. Recalcular rating_sum y review_count del vino principal
            const string recalcTargetWineSql = """
                UPDATE wines
                SET rating_sum = COALESCE((SELECT SUM(rating_sum) FROM wine_vintages WHERE wine_id = @TargetId), 0),
                    review_count = COALESCE((SELECT SUM(review_count) FROM wine_vintages WHERE wine_id = @TargetId), 0)
                WHERE id = @TargetId;
                """;
            await connection.ExecuteAsync(new CommandDefinition(
                recalcTargetWineSql, new { TargetId = targetId }, transaction: transaction, cancellationToken: ct));

            // 5. Marcar vino duplicado
            const string markDuplicateSql = """
                UPDATE wines
                SET duplicate_of_wine_id = @TargetId,
                    rating_sum = 0,
                    review_count = 0
                WHERE id = @DuplicateId;
                """;
            await connection.ExecuteAsync(new CommandDefinition(
                markDuplicateSql, new { TargetId = targetId, DuplicateId = duplicateId }, transaction: transaction, cancellationToken: ct));

            await transaction.CommitAsync(ct);

            return new MergeWinesResultDto(
                targetId,
                duplicateId,
                movedVintages,
                mergedVintages,
                movedReviews,
                discardedReviews,
                movedCellarItems);
        }
        catch
        {
            await transaction.RollbackAsync(ct);
            throw;
        }
    }
}
