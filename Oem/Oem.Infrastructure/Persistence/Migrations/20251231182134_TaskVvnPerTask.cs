using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Oem.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class TaskVvnPerTask : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "VesselExternalId",
                table: "operation_tasks",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<Guid>(
                name: "VvnId",
                table: "operation_tasks",
                type: "uniqueidentifier",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "VesselExternalId",
                table: "operation_tasks");

            migrationBuilder.DropColumn(
                name: "VvnId",
                table: "operation_tasks");
        }
    }
}
