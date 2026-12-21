using System.Data;
using AyVino.Api.Common.Data;
using AyVino.Api.Features.Wines;
using AyVino.Api.Features.Wines.Enums;
using AyVino.Api.Features.Wines.Models;
using Dapper;

namespace AyVino.Api.Features.Wines.Repositories;

public class WineVintageRepository(IDbConnectionFactory connectionFactory) : IWineVintageRepository
{
    private const string SelectColumns = """
        id, wine_id, year, alcohol_content, serving_temperature, serving_temperature_max AS ServingTemperatureMax, aging_advice, image_id AS ImageId,
        approval_status, uploaded_by_user_id, register_date, rating_sum, review_count
        """;

    public async Task<WineVintage?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        const string sql = $"""
            SELECT {SelectColumns}
            FROM wine_vintages
            WHERE id = @Id;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QuerySingleOrDefaultAsync<WineVintage>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: ct));
    }

    public async Task<WineVintage?> GetByIdAsync(int id, int? currentUserId, bool isAdmin, CancellationToken ct = default)
    {
        const string sql = """
            SELECT wv.id, wv.wine_id, wv.year, wv.alcohol_content, wv.serving_temperature,
                   wv.serving_temperature_max AS ServingTemperatureMax,
                   wv.aging_advice, wv.image_id AS ImageId, wv.approval_status, wv.uploaded_by_user_id,
                   wv.register_date, wv.rating_sum, wv.review_count
            FROM wine_vintages wv
            JOIN wines w ON w.id = wv.wine_id
            LEFT JOIN wineries wy ON wy.id = w.winery_id
            WHERE wv.id = @Id
              AND (
                @IsAdmin = TRUE
                OR (@CurrentUserId IS NOT NULL AND (wy.user_id = @CurrentUserId OR wv.uploaded_by_user_id = @CurrentUserId))
                OR (wv.approval_status = 2 AND (w.winery_id IS NULL OR wy.status = 2))
              );
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QuerySingleOrDefaultAsync<WineVintage>(
            new CommandDefinition(sql, new { Id = id, CurrentUserId = currentUserId, IsAdmin = isAdmin }, cancellationToken: ct));
    }

    public async Task<IEnumerable<WineVintage>> GetAllByWineIdAsync(int wineId, CancellationToken ct = default)
    {
        const string sql = $"""
            SELECT {SelectColumns}
            FROM wine_vintages
            WHERE wine_id = @WineId
            ORDER BY year DESC NULLS LAST;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QueryAsync<WineVintage>(
            new CommandDefinition(sql, new { WineId = wineId }, cancellationToken: ct));
    }

    public async Task<IEnumerable<WineVintage>> GetAllByWineIdAsync(int wineId, int? currentUserId, bool isAdmin, CancellationToken ct = default)
    {
        const string sql = """
            SELECT wv.id, wv.wine_id, wv.year, wv.alcohol_content, wv.serving_temperature,
                   wv.serving_temperature_max AS ServingTemperatureMax,
                   wv.aging_advice, wv.image_id AS ImageId, wv.approval_status, wv.uploaded_by_user_id,
                   wv.register_date, wv.rating_sum, wv.review_count
            FROM wine_vintages wv
            JOIN wines w ON w.id = wv.wine_id
            LEFT JOIN wineries wy ON wy.id = w.winery_id
            WHERE wv.wine_id = @WineId
              AND (
                @IsAdmin = TRUE
                OR (@CurrentUserId IS NOT NULL AND (wy.user_id = @CurrentUserId OR wv.uploaded_by_user_id = @CurrentUserId))
                OR (wv.approval_status = 2 AND (w.winery_id IS NULL OR wy.status = 2))
              )
            ORDER BY wv.year DESC NULLS LAST;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QueryAsync<WineVintage>(
            new CommandDefinition(sql, new { WineId = wineId, CurrentUserId = currentUserId, IsAdmin = isAdmin }, cancellationToken: ct));
    }

    public async Task<IEnumerable<WineGrape>> GetGrapesByVintageIdAsync(int vintageId, CancellationToken ct = default)
    {
        const string sql = """
            SELECT grape_id, percentage
            FROM wine_grapes
            WHERE wine_vintage_id = @VintageId;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QueryAsync<WineGrape>(
            new CommandDefinition(sql, new { VintageId = vintageId }, cancellationToken: ct));
    }

    public async Task<IEnumerable<WineGrape>> GetGrapesByVintageIdsAsync(IEnumerable<int> vintageIds, CancellationToken ct = default)
    {
        const string sql = """
            SELECT wine_vintage_id, grape_id, percentage
            FROM wine_grapes
            WHERE wine_vintage_id = ANY(@Ids);
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QueryAsync<WineGrape>(
            new CommandDefinition(sql, new { Ids = vintageIds.ToArray() }, cancellationToken: ct));
    }

    public async Task<WineVintage> CreateAsync(WineVintage vintage, IEnumerable<WineGrape> grapes, CancellationToken ct = default)
    {
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);

        const string insertVintageSql = """
            INSERT INTO wine_vintages (wine_id, year, alcohol_content, serving_temperature, serving_temperature_max, aging_advice, image_id, approval_status, uploaded_by_user_id, register_date, rating_sum, review_count)
            VALUES (@WineId, @Year, @AlcoholContent, @ServingTemperature, @ServingTemperatureMax, @AgingAdvice, @ImageId, @ApprovalStatus, @UploadedByUserId, @RegisterDate, 0, 0)
            RETURNING id;
            """;

        var id = await connection.ExecuteScalarAsync<int>(
            new CommandDefinition(insertVintageSql, new
            {
                vintage.WineId,
                vintage.Year,
                vintage.AlcoholContent,
                vintage.ServingTemperature,
                vintage.ServingTemperatureMax,
                vintage.AgingAdvice,
                vintage.ImageId,
                ApprovalStatus = (int)vintage.ApprovalStatus,
                vintage.UploadedByUserId,
                vintage.RegisterDate
            }, transaction: transaction, cancellationToken: ct));

        const string insertGrapeSql = """
            INSERT INTO wine_grapes (wine_vintage_id, grape_id, percentage)
            VALUES (@WineVintageId, @GrapeId, @Percentage);
            """;

        foreach (var grape in grapes)
        {
            await connection.ExecuteAsync(
                new CommandDefinition(insertGrapeSql, new { WineVintageId = id, grape.GrapeId, grape.Percentage },
                    transaction: transaction, cancellationToken: ct));
        }

        await transaction.CommitAsync(ct);

        return vintage with { Id = id };
    }

    public async Task<bool> UpdateAsync(WineVintage vintage, IEnumerable<WineGrape> grapes, CancellationToken ct = default)
    {
        const string updateSql = """
            UPDATE wine_vintages
            SET year = @Year,
                alcohol_content = @AlcoholContent,
                serving_temperature = @ServingTemperature,
                serving_temperature_max = @ServingTemperatureMax,
                aging_advice = @AgingAdvice
            WHERE id = @Id;
            """;
        const string deleteGrapesSql = "DELETE FROM wine_grapes WHERE wine_vintage_id = @VintageId;";
        const string insertGrapeSql = """
            INSERT INTO wine_grapes (wine_vintage_id, grape_id, percentage)
            VALUES (@WineVintageId, @GrapeId, @Percentage);
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);

        var rows = await connection.ExecuteAsync(
            new CommandDefinition(updateSql, new
            {
                vintage.Id,
                vintage.Year,
                vintage.AlcoholContent,
                vintage.ServingTemperature,
                vintage.ServingTemperatureMax,
                vintage.AgingAdvice
            }, transaction: transaction, cancellationToken: ct));

        if (rows == 0)
        {
            await transaction.RollbackAsync(ct);
            return false;
        }

        await connection.ExecuteAsync(
            new CommandDefinition(deleteGrapesSql, new { VintageId = vintage.Id }, transaction: transaction, cancellationToken: ct));

        foreach (var grape in grapes)
        {
            await connection.ExecuteAsync(
                new CommandDefinition(insertGrapeSql, new { WineVintageId = vintage.Id, grape.GrapeId, grape.Percentage },
                    transaction: transaction, cancellationToken: ct));
        }

        await transaction.CommitAsync(ct);
        return true;
    }

    public async Task<bool> UpdateImageIdAsync(int vintageId, Guid? imageId, IDbConnection connection, IDbTransaction? transaction = null, CancellationToken ct = default)
    {
        const string sql = """
            UPDATE wine_vintages
            SET image_id = @ImageId
            WHERE id = @VintageId;
            """;
        var rowsAffected = await connection.ExecuteAsync(
            new CommandDefinition(sql, new { VintageId = vintageId, ImageId = imageId }, transaction: transaction, cancellationToken: ct));
        return rowsAffected > 0;
    }

    public async Task<bool> UpdateImageIdAsync(int vintageId, Guid? imageId, CancellationToken ct = default)
    {
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await UpdateImageIdAsync(vintageId, imageId, connection, null, ct);
    }

    public async Task<bool> UpdateStatusAsync(int id, int status, CancellationToken ct = default)
    {
        const string sql = """
            UPDATE wine_vintages
            SET approval_status = @Status
            WHERE id = @Id;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        var rows = await connection.ExecuteAsync(
            new CommandDefinition(sql, new { Id = id, Status = status }, cancellationToken: ct));
        return rows > 0;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        const string sql = "DELETE FROM wine_vintages WHERE id = @Id;";
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        var rows = await connection.ExecuteAsync(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: ct));
        return rows > 0;
    }

    public async Task<bool> ExistsByIdAsync(int id, CancellationToken ct = default)
    {
        const string sql = "SELECT 1 FROM wine_vintages WHERE id = @Id LIMIT 1;";
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.ExecuteScalarAsync<bool>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: ct));
    }

    public async Task<WineVintageUsageCounts> GetUsageCountsAsync(int id, CancellationToken ct = default)
    {
        const string sql = """
            SELECT 
                (SELECT COUNT(*) FROM reviews WHERE wine_vintage_id = @Id)::int AS ReviewCount,
                (SELECT COUNT(*) FROM cellar_items WHERE wine_vintage_id = @Id)::int AS CellarItemCount;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QuerySingleAsync<WineVintageUsageCounts>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: ct));
    }

    private const string AdminFromClause = """
        FROM wine_vintages wv
        JOIN wines w ON w.id = wv.wine_id
        LEFT JOIN wineries wy ON wy.id = w.winery_id
        LEFT JOIN users u ON u.id = wv.uploaded_by_user_id
        """;

    public Task<IEnumerable<AdminWineVintageListRow>> GetPagedForAdminAsync(int pageNumber, int pageSize, int? status, CancellationToken ct = default) =>
        GetPagedForAdminAsync(pageNumber, pageSize, status, null, ct);

    public async Task<IEnumerable<AdminWineVintageListRow>> GetPagedForAdminAsync(int pageNumber, int pageSize, int? status, string? search, CancellationToken ct = default)
    {
        var (whereClause, parameters) = BuildAdminFilter(status, search);
        var offset = (pageNumber - 1) * pageSize;
        parameters.Add("Offset", offset);
        parameters.Add("PageSize", pageSize);

        var sql = $"""
            SELECT wv.id AS VintageId, wv.wine_id AS WineId, w.name AS WineName, w.wine_type AS WineType, w.winery_id AS WineryId,
                   COALESCE(wy.name, w.winery_name_text) AS WineryName, wv.year AS Year, wv.alcohol_content AS AlcoholContent,
                   wv.image_id AS ImageId, wv.approval_status AS ApprovalStatus, wv.uploaded_by_user_id AS UploadedByUserId,
                   u.username AS UploadedByUsername, wv.register_date AS RegisterDate
            {AdminFromClause}
            {whereClause}
            ORDER BY wv.register_date ASC, wv.id ASC
            OFFSET @Offset LIMIT @PageSize;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QueryAsync<AdminWineVintageListRow>(
            new CommandDefinition(sql, parameters, cancellationToken: ct));
    }

    public Task<int> CountForAdminAsync(int? status, CancellationToken ct = default) =>
        CountForAdminAsync(status, null, ct);

    public async Task<int> CountForAdminAsync(int? status, string? search, CancellationToken ct = default)
    {
        var (whereClause, parameters) = BuildAdminFilter(status, search);

        var sql = $"""
            SELECT COUNT(*)::int
            {AdminFromClause}
            {whereClause};
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.ExecuteScalarAsync<int>(
            new CommandDefinition(sql, parameters, cancellationToken: ct));
    }

    private static (string WhereClause, DynamicParameters Parameters) BuildAdminFilter(int? status, string? search)
    {
        var conditions = new List<string>();
        var parameters = new DynamicParameters();

        if (status.HasValue)
        {
            conditions.Add("wv.approval_status = @Status");
            parameters.Add("Status", status.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            conditions.Add("(w.name ILIKE @Search OR wy.name ILIKE @Search OR w.winery_name_text ILIKE @Search)");
            parameters.Add("Search", $"%{search.Trim()}%");
        }

        var whereClause = conditions.Count > 0 ? "WHERE " + string.Join(" AND ", conditions) : string.Empty;
        return (whereClause, parameters);
    }

    public async Task<IEnumerable<AdminWineVintageListRow>> GetPendingByWineryIdAsync(int wineryId, CancellationToken ct = default)
    {
        var sql = $"""
            SELECT wv.id AS VintageId, wv.wine_id AS WineId, w.name AS WineName, w.wine_type AS WineType, w.winery_id AS WineryId,
                   COALESCE(wy.name, w.winery_name_text) AS WineryName, wv.year AS Year, wv.alcohol_content AS AlcoholContent,
                   wv.image_id AS ImageId, wv.approval_status AS ApprovalStatus, wv.uploaded_by_user_id AS UploadedByUserId,
                   u.username AS UploadedByUsername, wv.register_date AS RegisterDate
            {AdminFromClause}
            WHERE w.winery_id = @WineryId
              AND w.duplicate_of_wine_id IS NULL
              AND wv.approval_status = @PendingStatus
            ORDER BY wv.register_date ASC, wv.id ASC;
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QueryAsync<AdminWineVintageListRow>(
            new CommandDefinition(sql, new { WineryId = wineryId, PendingStatus = (int)ApprovalStatus.Pending }, cancellationToken: ct));
    }

    public async Task<int> DetachToCommunityWineAsync(int sourceWineId, int vintageId, Wine newCommunityWine, ApprovalStatus targetStatus, CancellationToken ct = default)
    {
        var (nameKey, wineryTextKey) = WineLabelNormalizer.ComputeWineKeys(newCommunityWine.Name, newCommunityWine.WineryNameText);

        const string insertWineSql = """
            INSERT INTO wines (winery_id, winery_name_text, name, description, wine_type, location_id, source_type, rating_sum, review_count, name_key, winery_text_key)
            VALUES (NULL, @WineryNameText, @Name, @Description, @WineType, @LocationId, @SourceType, 0, 0, @NameKey, @WineryTextKey)
            RETURNING id;
            """;

        const string moveVintageSql = """
            UPDATE wine_vintages
            SET wine_id = @NewWineId,
                approval_status = @TargetStatus
            WHERE id = @VintageId
              AND wine_id = @SourceWineId;
            """;

        const string recalcWineRatingsSql = """
            UPDATE wines
            SET rating_sum = COALESCE((SELECT SUM(rating_sum) FROM wine_vintages WHERE wine_id = wines.id), 0),
                review_count = COALESCE((SELECT SUM(review_count) FROM wine_vintages WHERE wine_id = wines.id), 0)
            WHERE id IN (@SourceWineId, @NewWineId);
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);

        var newWineId = await connection.ExecuteScalarAsync<int>(
            new CommandDefinition(insertWineSql, new
            {
                newCommunityWine.WineryNameText,
                newCommunityWine.Name,
                newCommunityWine.Description,
                WineType = (int)newCommunityWine.WineType,
                newCommunityWine.LocationId,
                SourceType = (int)SourceType.Community,
                NameKey = nameKey,
                WineryTextKey = wineryTextKey
            }, transaction: transaction, cancellationToken: ct));

        var movedRows = await connection.ExecuteAsync(
            new CommandDefinition(moveVintageSql, new
            {
                NewWineId = newWineId,
                TargetStatus = (int)targetStatus,
                VintageId = vintageId,
                SourceWineId = sourceWineId
            }, transaction: transaction, cancellationToken: ct));

        if (movedRows == 0)
        {
            await transaction.RollbackAsync(ct);
            return 0;
        }

        await connection.ExecuteAsync(
            new CommandDefinition(recalcWineRatingsSql, new
            {
                SourceWineId = sourceWineId,
                NewWineId = newWineId
            }, transaction: transaction, cancellationToken: ct));

        await transaction.CommitAsync(ct);
        return newWineId;
    }
}
