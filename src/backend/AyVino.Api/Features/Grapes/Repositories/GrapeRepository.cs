using AyVino.Api.Common.Data;
using AyVino.Api.Features.Grapes.Models;
using Dapper;

namespace AyVino.Api.Features.Grapes.Repositories;

public class GrapeRepository(IDbConnectionFactory connectionFactory) : IGrapeRepository
{
    public async Task<Grape?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        const string sql = """
            SELECT id, name, color_type, typical_body, typical_tannins, typical_acidity, typical_fruit, description
            FROM grapes
            WHERE id = @Id;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QuerySingleOrDefaultAsync<Grape>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: ct));
    }

    public async Task<IEnumerable<Grape>> GetAllAsync(int pageNumber, int pageSize, int? colorType = null, CancellationToken ct = default)
    {
        var (whereClause, parameters) = BuildFilter(colorType);
        var offset = (pageNumber - 1) * pageSize;
        parameters.Add("Offset", offset);
        parameters.Add("PageSize", pageSize);

        var sql = $"""
            SELECT id, name, color_type, typical_body, typical_tannins, typical_acidity, typical_fruit, description
            FROM grapes
            {whereClause}
            ORDER BY name
            OFFSET @Offset LIMIT @PageSize;
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.QueryAsync<Grape>(
            new CommandDefinition(sql, parameters, cancellationToken: ct));
    }

    public async Task<int> CountAsync(int? colorType = null, CancellationToken ct = default)
    {
        var (whereClause, parameters) = BuildFilter(colorType);

        var sql = $"""
            SELECT COUNT(*)::int
            FROM grapes
            {whereClause};
            """;

        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.ExecuteScalarAsync<int>(
            new CommandDefinition(sql, parameters, cancellationToken: ct));
    }

    private static (string WhereClause, DynamicParameters Parameters) BuildFilter(int? colorType)
    {
        var conditions = new List<string>();
        var parameters = new DynamicParameters();

        if (colorType.HasValue)
        {
            conditions.Add("color_type = @ColorType");
            parameters.Add("ColorType", colorType.Value);
        }

        var whereClause = conditions.Count > 0 ? "WHERE " + string.Join(" AND ", conditions) : string.Empty;
        return (whereClause, parameters);
    }

    public async Task<int> CreateAsync(Grape grape, CancellationToken ct = default)
    {
        const string sql = """
            INSERT INTO grapes (name, color_type, typical_body, typical_tannins, typical_acidity, description)
            VALUES (@Name, @ColorType, @TypicalBody, @TypicalTannins, @TypicalAcidity, @Description)
            RETURNING id;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.ExecuteScalarAsync<int>(
            new CommandDefinition(sql, grape, cancellationToken: ct));
    }

    public async Task<bool> UpdateAsync(Grape grape, CancellationToken ct = default)
    {
        const string sql = """
            UPDATE grapes
            SET name = @Name,
                color_type = @ColorType,
                typical_body = @TypicalBody,
                typical_tannins = @TypicalTannins,
                typical_acidity = @TypicalAcidity,
                description = @Description
            WHERE id = @Id;
            """;
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        var rowsAffected = await connection.ExecuteAsync(
            new CommandDefinition(sql, grape, cancellationToken: ct));
        return rowsAffected > 0;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        const string sql = "DELETE FROM grapes WHERE id = @Id;";
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        var rowsAffected = await connection.ExecuteAsync(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: ct));
        return rowsAffected > 0;
    }

    public async Task<bool> ExistsByIdAsync(int id, CancellationToken ct = default)
    {
        const string sql = "SELECT EXISTS(SELECT 1 FROM grapes WHERE id = @Id);";
        await using var connection = await connectionFactory.CreateConnectionAsync(ct);
        return await connection.ExecuteScalarAsync<bool>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: ct));
    }
}