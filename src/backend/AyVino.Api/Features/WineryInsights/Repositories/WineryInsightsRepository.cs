using AyVino.Api.Common.Data;
using AyVino.Api.Features.WineryInsights.Models;
using AyVino.Api.Features.Wines.Enums;
using Dapper;

namespace AyVino.Api.Features.WineryInsights.Repositories;

public class WineryInsightsRepository(IDbConnectionFactory connectionFactory) : IWineryInsightsRepository
{
    private const short RejectedApprovalStatus = (short)ApprovalStatus.Rejected;

    public async Task<WineryInsightsOwnerWinery?> GetWineryByUserIdAsync(int userId, CancellationToken ct = default)
    {
        const string sql = """
            SELECT id AS Id, CAST(status AS integer) AS Status
            FROM wineries
            WHERE user_id = @UserId
            LIMIT 1;
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QuerySingleOrDefaultAsync<WineryInsightsOwnerWinery>(
            new CommandDefinition(sql, new { UserId = userId }, cancellationToken: ct));
    }

    public async Task<WineryRatingsSummaryRow> GetSummaryAsync(int wineryId, CancellationToken ct = default)
    {
        // Se filtra por cosechas no rechazadas y vinos no duplicados para reflejar el alcance real de la bodega.
        const string sql = """
            SELECT
                COALESCE(SUM(r.rating), 0.0) AS RatingSum,
                COUNT(r.id)::int AS TotalReviews,
                COUNT(r.id) FILTER (WHERE r.created_at >= (NOW() AT TIME ZONE 'UTC') - INTERVAL '30 days')::int AS ReviewsLast30Days,
                COUNT(DISTINCT w.id)::int AS ReviewedWines
            FROM reviews r
            INNER JOIN wine_vintages v ON v.id = r.wine_vintage_id
            INNER JOIN wines w ON w.id = v.wine_id
            WHERE w.winery_id = @WineryId
              AND w.duplicate_of_wine_id IS NULL
              AND v.approval_status != @RejectedStatus;
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QuerySingleAsync<WineryRatingsSummaryRow>(
            new CommandDefinition(sql, new { WineryId = wineryId, RejectedStatus = RejectedApprovalStatus }, cancellationToken: ct));
    }

    public async Task<IReadOnlyList<RatingDistributionRow>> GetDistributionAsync(int wineryId, CancellationToken ct = default)
    {
        // reviews.rating es numeric(2,1); ROUND acotado a 1-5 agrupa en estrellas enteras sin perder decimales históricos.
        const string sql = """
            SELECT
                LEAST(5, GREATEST(1, ROUND(r.rating)::int)) AS Stars,
                COUNT(r.id)::int AS Count
            FROM reviews r
            INNER JOIN wine_vintages v ON v.id = r.wine_vintage_id
            INNER JOIN wines w ON w.id = v.wine_id
            WHERE w.winery_id = @WineryId
              AND w.duplicate_of_wine_id IS NULL
              AND v.approval_status != @RejectedStatus
            GROUP BY LEAST(5, GREATEST(1, ROUND(r.rating)::int));
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        var rows = await connection.QueryAsync<RatingDistributionRow>(
            new CommandDefinition(sql, new { WineryId = wineryId, RejectedStatus = RejectedApprovalStatus }, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<IReadOnlyList<WeeklyReviewCountRow>> GetReviewsByWeekAsync(int wineryId, CancellationToken ct = default)
    {
        // generate_series garantiza exactamente 12 semanas continuas (incluyendo la actual) con ceros donde no hubo reseñas.
        const string sql = """
            WITH weeks AS (
                SELECT generate_series(
                    DATE_TRUNC('week', (NOW() AT TIME ZONE 'UTC'))::date - INTERVAL '11 weeks',
                    DATE_TRUNC('week', (NOW() AT TIME ZONE 'UTC'))::date,
                    INTERVAL '1 week'
                )::date AS week_start
            ),
            scoped_reviews AS (
                SELECT DATE_TRUNC('week', r.created_at)::date AS week_start
                FROM reviews r
                INNER JOIN wine_vintages v ON v.id = r.wine_vintage_id
                INNER JOIN wines w ON w.id = v.wine_id
                WHERE w.winery_id = @WineryId
                  AND w.duplicate_of_wine_id IS NULL
                  AND v.approval_status != @RejectedStatus
                  AND r.created_at >= DATE_TRUNC('week', (NOW() AT TIME ZONE 'UTC'))::date - INTERVAL '11 weeks'
            )
            SELECT
                w.week_start AS WeekStart,
                COUNT(sr.week_start)::int AS Count
            FROM weeks w
            LEFT JOIN scoped_reviews sr ON sr.week_start = w.week_start
            GROUP BY w.week_start
            ORDER BY w.week_start ASC;
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        var rows = await connection.QueryAsync<WeeklyReviewCountRow>(
            new CommandDefinition(sql, new { WineryId = wineryId, RejectedStatus = RejectedApprovalStatus }, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<IReadOnlyList<WineryRankedWineRow>> GetTopRatedWinesAsync(
        int wineryId,
        int minReviews,
        int limit,
        CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                w.id AS WineId,
                w.name AS Name,
                CAST(w.wine_type AS integer) AS WineType,
                latest_v.year AS Year,
                latest_v.image_id AS ImageId,
                w.rating_sum AS RatingSum,
                w.review_count AS ReviewCount
            FROM wines w
            INNER JOIN LATERAL (
                SELECT v.year, v.image_id
                FROM wine_vintages v
                WHERE v.wine_id = w.id
                  AND v.approval_status != @RejectedStatus
                ORDER BY v.year DESC NULLS LAST, v.id DESC
                LIMIT 1
            ) latest_v ON TRUE
            WHERE w.winery_id = @WineryId
              AND w.duplicate_of_wine_id IS NULL
              AND w.review_count >= @MinReviews
            ORDER BY (CAST(w.rating_sum AS double precision) / w.review_count) DESC,
                     w.review_count DESC,
                     w.name ASC,
                     w.id ASC
            LIMIT @Limit;
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        var rows = await connection.QueryAsync<WineryRankedWineRow>(
            new CommandDefinition(
                sql,
                new { WineryId = wineryId, MinReviews = minReviews, Limit = limit, RejectedStatus = RejectedApprovalStatus },
                cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<IReadOnlyList<WineryRankedWineRow>> GetMostReviewedWinesAsync(
        int wineryId,
        int limit,
        CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                w.id AS WineId,
                w.name AS Name,
                CAST(w.wine_type AS integer) AS WineType,
                latest_v.year AS Year,
                latest_v.image_id AS ImageId,
                w.rating_sum AS RatingSum,
                w.review_count AS ReviewCount
            FROM wines w
            INNER JOIN LATERAL (
                SELECT v.year, v.image_id
                FROM wine_vintages v
                WHERE v.wine_id = w.id
                  AND v.approval_status != @RejectedStatus
                ORDER BY v.year DESC NULLS LAST, v.id DESC
                LIMIT 1
            ) latest_v ON TRUE
            WHERE w.winery_id = @WineryId
              AND w.duplicate_of_wine_id IS NULL
              AND w.review_count > 0
            ORDER BY w.review_count DESC,
                     (CAST(w.rating_sum AS double precision) / w.review_count) DESC,
                     w.name ASC,
                     w.id ASC
            LIMIT @Limit;
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        var rows = await connection.QueryAsync<WineryRankedWineRow>(
            new CommandDefinition(
                sql,
                new { WineryId = wineryId, Limit = limit, RejectedStatus = RejectedApprovalStatus },
                cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<IReadOnlyList<WineryLatestReviewRow>> GetLatestReviewsAsync(
        int wineryId,
        int limit,
        CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                r.id AS ReviewId,
                u.username AS UserName,
                r.rating AS Rating,
                r.comment AS Comment,
                r.created_at AS CreatedAt,
                w.id AS WineId,
                w.name AS WineName,
                v.year AS VintageYear
            FROM reviews r
            INNER JOIN users u ON u.id = r.user_id
            INNER JOIN wine_vintages v ON v.id = r.wine_vintage_id
            INNER JOIN wines w ON w.id = v.wine_id
            WHERE w.winery_id = @WineryId
              AND w.duplicate_of_wine_id IS NULL
              AND v.approval_status != @RejectedStatus
            ORDER BY r.created_at DESC, r.id DESC
            LIMIT @Limit;
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        var rows = await connection.QueryAsync<WineryLatestReviewRow>(
            new CommandDefinition(
                sql,
                new { WineryId = wineryId, Limit = limit, RejectedStatus = RejectedApprovalStatus },
                cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<IReadOnlyList<WineryCellarWineRow>> GetMostInCellarsAsync(
        int wineryId,
        int limit,
        CancellationToken ct = default)
    {
        // Privacidad de cavas: solo agregamos usuarios distintos y botellas totales; nunca se proyectan IDs ni nombres de dueños.
        const string sql = """
            SELECT
                w.id AS WineId,
                w.name AS Name,
                CAST(w.wine_type AS integer) AS WineType,
                latest_v.year AS Year,
                latest_v.image_id AS ImageId,
                COUNT(DISTINCT c.user_id)::int AS UsersCount,
                COALESCE(SUM(ci.quantity), 0)::int AS BottlesCount
            FROM cellar_items ci
            INNER JOIN cellars c ON c.id = ci.cellar_id
            INNER JOIN wine_vintages v ON v.id = ci.wine_vintage_id
            INNER JOIN wines w ON w.id = v.wine_id
            INNER JOIN LATERAL (
                SELECT lv.year, lv.image_id
                FROM wine_vintages lv
                WHERE lv.wine_id = w.id
                  AND lv.approval_status != @RejectedStatus
                ORDER BY lv.year DESC NULLS LAST, lv.id DESC
                LIMIT 1
            ) latest_v ON TRUE
            WHERE w.winery_id = @WineryId
              AND w.duplicate_of_wine_id IS NULL
              AND v.approval_status != @RejectedStatus
              AND ci.quantity > 0
            GROUP BY w.id, w.name, w.wine_type, latest_v.year, latest_v.image_id
            ORDER BY UsersCount DESC,
                     BottlesCount DESC,
                     w.name ASC,
                     w.id ASC
            LIMIT @Limit;
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        var rows = await connection.QueryAsync<WineryCellarWineRow>(
            new CommandDefinition(
                sql,
                new { WineryId = wineryId, Limit = limit, RejectedStatus = RejectedApprovalStatus },
                cancellationToken: ct));
        return rows.AsList();
    }
}
