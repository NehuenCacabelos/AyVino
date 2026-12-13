using FluentMigrator;

namespace AyVino.Api.Migrations;

[Migration(20261213002)]
public class M20261213002_AddTypicalFruitToGrapes : Migration
{
    public override void Up()
    {
        Alter.Table("grapes")
            .AddColumn("typical_fruit").AsInt16().Nullable();
    }

    public override void Down()
    {
        Delete.Column("typical_fruit").FromTable("grapes");
    }
}
