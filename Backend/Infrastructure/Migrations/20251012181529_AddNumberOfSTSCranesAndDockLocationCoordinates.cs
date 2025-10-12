using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddNumberOfSTSCranesAndDockLocationCoordinates : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Location",
                table: "Docks");

            migrationBuilder.AddColumn<int>(
                name: "NumberOfSTSCranes",
                table: "Docks",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "Location_Berth",
                table: "Docks",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Location_Terminal",
                table: "Docks",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<double>(
                name: "Location_X",
                table: "Docks",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "Location_Y",
                table: "Docks",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "Location_Z",
                table: "Docks",
                type: "float",
                nullable: false,
                defaultValue: 0.0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "NumberOfSTSCranes",
                table: "Docks");

            migrationBuilder.DropColumn(
                name: "Location_Berth",
                table: "Docks");

            migrationBuilder.DropColumn(
                name: "Location_Terminal",
                table: "Docks");

            migrationBuilder.DropColumn(
                name: "Location_X",
                table: "Docks");

            migrationBuilder.DropColumn(
                name: "Location_Y",
                table: "Docks");

            migrationBuilder.DropColumn(
                name: "Location_Z",
                table: "Docks");

            migrationBuilder.AddColumn<string>(
                name: "Location",
                table: "Docks",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: false,
                defaultValue: "");
        }
    }
}
