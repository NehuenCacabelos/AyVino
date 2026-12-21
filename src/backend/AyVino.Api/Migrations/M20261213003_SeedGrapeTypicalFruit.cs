using FluentMigrator;

namespace AyVino.Api.Migrations;

public record GrapeFruitSeedItem(string Name, short TypicalFruit);

[Migration(20261213003)]
public class M20261213003_SeedGrapeTypicalFruit : Migration
{
    public static readonly IReadOnlyList<GrapeFruitSeedItem> GrapeValues =
    [
        // 50 (High) - 8 cepas
        new("Torrontés Riojano", 50),
        new("Torrontés Sanjuanino", 50),
        new("Torrontés Mendocino", 50),
        new("Moscatel de Alejandría", 50),
        new("Moscatel Rosado", 50),
        new("Gewürztraminer", 50),
        new("Viognier", 50),
        new("Sauvignon Blanc", 50),

        // 40 (MediumHigh) - 11 cepas
        new("Malbec", 40),
        new("Syrah", 40),
        new("Merlot", 40),
        new("Pinot Noir", 40),
        new("Garnacha", 40),
        new("Marselan", 40),
        new("Barbera", 40),
        new("Touriga Nacional", 40),
        new("Riesling", 40),
        new("Albariño", 40),
        new("Verdejo", 40),

        // 30 (Medium) - 15 cepas
        new("Cabernet Sauvignon", 30),
        new("Cabernet Franc", 30),
        new("Bonarda", 30),
        new("Tempranillo", 30),
        new("Sangiovese", 30),
        new("Pinot Meunier", 30),
        new("Ancellotta", 30),
        new("Tannat", 30),
        new("Petit Verdot", 30),
        new("Chardonnay", 30),
        new("Pinot Gris", 30),
        new("Chenin Blanc", 30),
        new("Semillón", 30),
        new("Criolla Grande", 30),
        new("Cereza", 30),

        // 20 (MediumLow) - 1 cepa
        new("Pedro Giménez", 20)
    ];

    public override void Up()
    {
        foreach (var item in GrapeValues)
        {
            var escapedName = item.Name.Replace("'", "''");
            Execute.Sql($"""
                UPDATE grapes
                SET typical_fruit = COALESCE(typical_fruit, {item.TypicalFruit})
                WHERE LOWER(name) = LOWER('{escapedName}');
                """);
        }
    }

    public override void Down()
    {
        // Solo limpiamos los valores que coinciden con el seed para no pisar ajustes posteriores.
        foreach (var item in GrapeValues)
        {
            var escapedName = item.Name.Replace("'", "''");
            Execute.Sql($"""
                UPDATE grapes
                SET typical_fruit = NULL
                WHERE LOWER(name) = LOWER('{escapedName}')
                  AND typical_fruit = {item.TypicalFruit};
                """);
        }
    }
}
