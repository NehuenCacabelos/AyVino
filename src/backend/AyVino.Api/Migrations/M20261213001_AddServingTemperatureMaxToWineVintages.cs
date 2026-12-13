using FluentMigrator;

namespace AyVino.Api.Migrations;

[Migration(20261213001)]
public class M20261213001_AddServingTemperatureMaxToWineVintages : Migration
{
    public override void Up()
    {
        Alter.Table("wine_vintages")
            .AddColumn("serving_temperature_max").AsInt32().Nullable();

        // La temperatura máxima es opcional, pero cuando está presente debe mantenerse en 0–30 °C
        // y nunca quedar por debajo de la mínima declarada.
        Execute.Sql("""
            ALTER TABLE wine_vintages
            ADD CONSTRAINT "CK_WineVintages_ServingTemperatureMax_Range"
                CHECK (serving_temperature_max IS NULL OR (serving_temperature_max >= 0 AND serving_temperature_max <= 30)),
            ADD CONSTRAINT "CK_WineVintages_ServingTemperatureMax_GteMin"
                CHECK (serving_temperature_max IS NULL OR serving_temperature IS NULL OR serving_temperature_max >= serving_temperature);
            """);
    }

    public override void Down()
    {
        Execute.Sql("""
            ALTER TABLE wine_vintages
            DROP CONSTRAINT IF EXISTS "CK_WineVintages_ServingTemperatureMax_GteMin",
            DROP CONSTRAINT IF EXISTS "CK_WineVintages_ServingTemperatureMax_Range";
            """);

        Delete.Column("serving_temperature_max").FromTable("wine_vintages");
    }
}
