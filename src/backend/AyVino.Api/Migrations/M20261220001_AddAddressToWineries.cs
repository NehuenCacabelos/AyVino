using FluentMigrator;

namespace AyVino.Api.Migrations;

[Migration(20261220001)]
public class M20261220001_AddAddressToWineries : Migration
{
    public override void Up()
    {
        Alter.Table("wineries")
            .AddColumn("address").AsString(250).Nullable();
    }

    public override void Down()
    {
        Delete.Column("address").FromTable("wineries");
    }
}
