using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class Seeding : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.InsertData(
                table: "VesselTypes",
                columns: new[] { "Id", "Capacity", "Description", "MaxNumberOfBays", "MaxNumberOfRows", "MaxNumberOfTiers", "Name" },
                values: new object[,]
                {
                    { 1, 20000, "A large ship designed to carry containers.", 12, 24, 10, "Container Ship" },
                    { 2, 50000, "A ship designed to transport unpackaged bulk cargo.", 10, 20, 8, "Bulk Carrier" },
                    { 3, 30000, "A ship designed to transport liquid cargo.", 9, 18, 7, "Tanker" },
                    { 4, 30000, "A ship designed to transport solid cargo.", 9, 18, 7, "Tanker 2.0" }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "VesselTypes",
                keyColumn: "Id",
                keyValue: 1);

            migrationBuilder.DeleteData(
                table: "VesselTypes",
                keyColumn: "Id",
                keyValue: 2);

            migrationBuilder.DeleteData(
                table: "VesselTypes",
                keyColumn: "Id",
                keyValue: 3);

            migrationBuilder.DeleteData(
                table: "VesselTypes",
                keyColumn: "Id",
                keyValue: 4);
        }
    }
}
