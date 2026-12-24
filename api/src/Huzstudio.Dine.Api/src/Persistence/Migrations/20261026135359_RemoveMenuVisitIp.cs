using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Huzstudio.Dine.src.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class RemoveMenuVisitIp : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Ip",
                table: "MenuVisits");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Ip",
                table: "MenuVisits",
                type: "character varying(45)",
                maxLength: 45,
                nullable: true);
        }
    }
}
