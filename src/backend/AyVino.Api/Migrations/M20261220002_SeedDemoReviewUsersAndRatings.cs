using AyVino.Api.Common.Constants;
using AyVino.Api.Common.Security.Hashing;
using AyVino.Api.Common.Text;
using AyVino.Api.Features.Wines.Enums;
using Dapper;
using FluentMigrator;

namespace AyVino.Api.Migrations;

[Migration(20261220002)]
public class M20261220002_SeedDemoReviewUsersAndRatings : Migration
{
    private const int UserCount = 10;
    private const string DefaultPassword = "12345678";

    private static readonly string[] FirstNames =
    [
        "Mateo", "Valentina", "Santiago", "Camila", "Lucía",
        "Tomás", "Sofía", "Julián", "Martina", "Nicolás",
        "Agustina", "Franco", "Paula", "Lautaro", "Florencia"
    ];

    private static readonly string[] LastNames =
    [
        "Fernández", "Gómez", "Rodríguez", "López", "Martínez",
        "Sánchez", "Pérez", "Romero", "Álvarez", "Torres",
        "Ruiz", "Díaz", "Castro", "Morales", "Ríos"
    ];

    public static readonly string?[] ReviewComments =
    [
        // Casuales
        "Muy rico para acompañar un asado del domingo, vuelve seguro a la cava.",
        "Lo probamos en una cena con amigos y nos encantó a todos.",
        "Excelente relación precio-calidad, súper tomable.",
        "Ideal para descorchar un viernes a la noche con quesos.",
        "Me sorprendió muchísimo, muy equilibrado y fácil de disfrutar.",
        "Un clásico que nunca falla, lo volvería a comprar.",
        "Fresco y amable en boca, perfecto para una picada.",
        "Buen vino, aunque me resultó un poco intenso al principio.",
        // Técnicos
        "Taninos sedosos, acidez media-alta bien integrada y notas de ciruela madura con final persistente.",
        "En nariz presenta fruta roja fresca, violetas y un sutil dejo ahumado de roble francés.",
        "Buena estructura y volumen en boca; se percibe mineralidad marcada y retrogusto especiado.",
        "Ataque franco, centro de boca carnoso y taninos firmes que auguran buen potencial de guarda.",
        "Color rojo rubí profundo; aromas complejos a moras, pimienta negra y cacao amargo.",
        "Acidez vibrante y textura cremosa, con notas cítricas y de pan tostado bien ensambladas.",
        "Equilibrio notable entre fruta y madera, con un final largo de frutos negros y vainilla sutil.",
        "Perfil aromático limpio, buena tipicidad varietal y persistencia media-larga en paladar.",
        null
    ];

    public override void Up()
    {
        Execute.WithConnection((connection, transaction) =>
        {
            var rng = Random.Shared;
            var hasher = new PasswordHasher();
            var now = DateTime.UtcNow;

            var randomNames = GenerateUniqueRandomUsernames(rng, UserCount);
            var userIds = new List<int>(UserCount);

            const string selectUserSql = """
                SELECT id FROM users WHERE email = @Email LIMIT 1;
                """;

            const string insertUserSql = """
                INSERT INTO users (username, email, role, register_date, is_active)
                VALUES (@Username, @Email, @Role, @RegisterDate, TRUE)
                RETURNING id;
                """;

            const string insertCredentialSql = """
                INSERT INTO user_credentials (user_id, password_hash, last_password_change, failed_login_attempts, blocked_until)
                VALUES (@UserId, @PasswordHash, @LastPasswordChange, 0, NULL)
                ON CONFLICT (user_id) DO NOTHING;
                """;

            for (var i = 1; i <= UserCount; i++)
            {
                var email = $"usuario{i}@usuario.com";
                var existingId = connection.QuerySingleOrDefault<int?>(
                    selectUserSql,
                    new { Email = email },
                    transaction: transaction);

                if (existingId.HasValue)
                {
                    userIds.Add(existingId.Value);
                    continue;
                }

                var username = TextNormalizer.ToTitleCase(randomNames[i - 1]);
                var newUserId = connection.ExecuteScalar<int>(
                    insertUserSql,
                    new
                    {
                        Username = username,
                        Email = email,
                        Role = AppRoles.User,
                        RegisterDate = now.AddDays(-rng.Next(5, 45))
                    },
                    transaction: transaction);

                connection.Execute(
                    insertCredentialSql,
                    new
                    {
                        UserId = newUserId,
                        PasswordHash = hasher.HashPassword(DefaultPassword),
                        LastPasswordChange = now
                    },
                    transaction: transaction);

                userIds.Add(newUserId);
            }

            if (userIds.Count == 0)
            {
                return;
            }

            const string selectVintagesSql = """
                SELECT wv.id AS VintageId, wv.wine_id AS WineId
                FROM wine_vintages wv
                INNER JOIN wines w ON w.id = wv.wine_id
                WHERE w.duplicate_of_wine_id IS NULL
                  AND wv.approval_status = @ApprovedStatus;
                """;

            var vintagesByWine = connection.Query<(int VintageId, int WineId)>(
                    selectVintagesSql,
                    new { ApprovedStatus = (int)ApprovalStatus.Approved },
                    transaction: transaction)
                .GroupBy(x => x.WineId)
                .ToList();

            if (vintagesByWine.Count == 0)
            {
                return;
            }

            const string insertReviewSql = """
                INSERT INTO reviews (user_id, wine_vintage_id, rating, comment, created_at, updated_at)
                VALUES (@UserId, @WineVintageId, @Rating, @Comment, @CreatedAt, NULL)
                ON CONFLICT (user_id, wine_vintage_id) DO NOTHING;
                """;

            foreach (var wineGroup in vintagesByWine)
            {
                var vintageIds = wineGroup.Select(x => x.VintageId).ToList();
                var targetReviewsCount = Math.Min(rng.Next(4, 6), userIds.Count);
                var selectedUsers = userIds.OrderBy(_ => rng.Next()).Take(targetReviewsCount);

                foreach (var userId in selectedUsers)
                {
                    var vintageId = vintageIds[rng.Next(vintageIds.Count)];
                    var rating = Math.Round(rng.Next(25, 51) / 10m, 1);
                    var comment = ReviewComments[rng.Next(ReviewComments.Length)];
                    var createdAt = now.AddDays(-rng.Next(1, 30)).AddMinutes(-rng.Next(0, 1440));

                    connection.Execute(
                        insertReviewSql,
                        new
                        {
                            UserId = userId,
                            WineVintageId = vintageId,
                            Rating = rating,
                            Comment = comment,
                            CreatedAt = createdAt
                        },
                        transaction: transaction);
                }
            }

            RecalculateRatings(connection, transaction);
        });
    }

    public override void Down()
    {
        Execute.WithConnection((connection, transaction) =>
        {
            var emails = Enumerable.Range(1, UserCount)
                .Select(i => $"usuario{i}@usuario.com")
                .ToArray();

            const string deleteReviewsSql = """
                DELETE FROM reviews
                WHERE user_id IN (SELECT id FROM users WHERE email = ANY(@Emails));
                """;

            const string deleteUsersSql = """
                DELETE FROM users
                WHERE email = ANY(@Emails);
                """;

            connection.Execute(deleteReviewsSql, new { Emails = emails }, transaction: transaction);
            RecalculateRatings(connection, transaction);
            connection.Execute(deleteUsersSql, new { Emails = emails }, transaction: transaction);
        });
    }

    public static List<string> GenerateUniqueRandomUsernames(Random rng, int count)
    {
        var combinations = (
            from first in FirstNames
            from last in LastNames
            select $"{first} {last}"
        ).OrderBy(_ => rng.Next()).Take(count).ToList();

        return combinations;
    }

    private static void RecalculateRatings(System.Data.IDbConnection connection, System.Data.IDbTransaction? transaction)
    {
        const string recalcSql = """
            UPDATE wine_vintages wv
            SET rating_sum = COALESCE((SELECT SUM(r.rating) FROM reviews r WHERE r.wine_vintage_id = wv.id), 0.0),
                review_count = COALESCE((SELECT COUNT(*) FROM reviews r WHERE r.wine_vintage_id = wv.id), 0);

            UPDATE wines w
            SET rating_sum = COALESCE((SELECT SUM(wv.rating_sum) FROM wine_vintages wv WHERE wv.wine_id = w.id), 0.0),
                review_count = COALESCE((SELECT SUM(wv.review_count) FROM wine_vintages wv WHERE wv.wine_id = w.id), 0);
            """;

        connection.Execute(recalcSql, transaction: transaction);
    }
}
