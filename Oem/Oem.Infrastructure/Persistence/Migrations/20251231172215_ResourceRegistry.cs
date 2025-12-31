using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Oem.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ResourceRegistry : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "resources",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ExternalId = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    ResourceType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Metadata = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_resources", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "vvn_mappings",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ExternalVesselId = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    VvnId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_vvn_mappings", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_resources_ExternalId_ResourceType",
                table: "resources",
                columns: new[] { "ExternalId", "ResourceType" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_vvn_mappings_ExternalVesselId",
                table: "vvn_mappings",
                column: "ExternalVesselId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "resources");

            migrationBuilder.DropTable(
                name: "vvn_mappings");
        }
    }
}
