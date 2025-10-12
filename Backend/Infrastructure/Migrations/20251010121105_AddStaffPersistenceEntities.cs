using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddStaffPersistenceEntities : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "StatusChangeHistory");

            migrationBuilder.DropTable(
                name: "StaffMembers");

            migrationBuilder.DropPrimaryKey(
                name: "PK_VesselRecords",
                table: "VesselRecords");

            // Drop Id column only if it exists to avoid failures when the column is already removed
            migrationBuilder.Sql(@"
IF COL_LENGTH('VesselRecords', 'Id') IS NOT NULL
BEGIN
    ALTER TABLE [VesselRecords] DROP CONSTRAINT IF EXISTS [PK_VesselRecords];
    ALTER TABLE [VesselRecords] DROP COLUMN [Id];
END
");

            migrationBuilder.AlterColumn<string>(
                name: "VesselOwner",
                table: "VesselRecords",
                type: "nvarchar(max)",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AlterColumn<string>(
                name: "ImoNumber",
                table: "VesselRecords",
                type: "nvarchar(450)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AddPrimaryKey(
                name: "PK_VesselRecords",
                table: "VesselRecords",
                column: "ImoNumber");

            migrationBuilder.Sql(@"IF OBJECT_ID(N'[Docks]', N'U') IS NULL
BEGIN
    CREATE TABLE [Docks] (
        [Id] int NOT NULL IDENTITY(1,1),
        [Name] nvarchar(100) NOT NULL,
        [Location_Terminal] nvarchar(100) NOT NULL,
        [Location_Berth] nvarchar(100) NOT NULL,
        [Location_X] float NOT NULL,
        [Location_Y] float NOT NULL,
        [Location_Z] float NOT NULL,
        [Length] float NOT NULL,
        [Depth] float NOT NULL,
        [MaxDraft] float NOT NULL,
        [NumberOfSTSCranes] int NOT NULL,
        CONSTRAINT [PK_Docks] PRIMARY KEY ([Id])
    );
END");

            migrationBuilder.CreateTable(
                name: "StaffMemberEntities",
                columns: table => new
                {
                    Id = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    ShortName = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Email = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Phone = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    QualificationsJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    DaysOfWeekJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    StartHour = table.Column<TimeSpan>(type: "time", nullable: false),
                    EndHour = table.Column<TimeSpan>(type: "time", nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StaffMemberEntities", x => x.Id);
                });

            migrationBuilder.Sql(@"IF OBJECT_ID(N'[DockVesselType]', N'U') IS NULL
BEGIN
    CREATE TABLE [DockVesselType] (
        [AllowedVesselTypesId] int NOT NULL,
        [DockId] int NOT NULL,
        CONSTRAINT [PK_DockVesselType] PRIMARY KEY ([AllowedVesselTypesId], [DockId])
    );
    IF OBJECT_ID(N'[VesselTypes]', N'U') IS NOT NULL
    BEGIN
        ALTER TABLE [DockVesselType]
        ADD CONSTRAINT [FK_DockVesselType_VesselTypes_AllowedVesselTypesId] FOREIGN KEY ([AllowedVesselTypesId])
            REFERENCES [VesselTypes]([Id]) ON DELETE CASCADE;
    END
    IF OBJECT_ID(N'[Docks]', N'U') IS NOT NULL
    BEGIN
        ALTER TABLE [DockVesselType]
        ADD CONSTRAINT [FK_DockVesselType_Docks_DockId] FOREIGN KEY ([DockId])
            REFERENCES [Docks]([Id]) ON DELETE CASCADE;
    END
END");

            migrationBuilder.CreateTable(
                name: "StatusChangeHistoryEntity",
                columns: table => new
                {
                    StaffMemberId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    ChangedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StatusChangeHistoryEntity", x => new { x.StaffMemberId, x.ChangedAt });
                    table.ForeignKey(
                        name: "FK_StatusChangeHistoryEntity_StaffMemberEntities_StaffMemberId",
                        column: x => x.StaffMemberId,
                        principalTable: "StaffMemberEntities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.Sql(@"IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_DockVesselType_DockId' AND object_id = OBJECT_ID(N'DockVesselType'))
BEGIN
    CREATE INDEX [IX_DockVesselType_DockId] ON [DockVesselType] ([DockId]);
END");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "DockVesselType");

            migrationBuilder.DropTable(
                name: "StatusChangeHistoryEntity");

            migrationBuilder.DropTable(
                name: "Docks");

            migrationBuilder.DropTable(
                name: "StaffMemberEntities");

            migrationBuilder.DropPrimaryKey(
                name: "PK_VesselRecords",
                table: "VesselRecords");

            migrationBuilder.AlterColumn<string>(
                name: "VesselOwner",
                table: "VesselRecords",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "ImoNumber",
                table: "VesselRecords",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(450)");

            migrationBuilder.AddColumn<int>(
                name: "Id",
                table: "VesselRecords",
                type: "int",
                nullable: false,
                defaultValue: 0)
                .Annotation("SqlServer:Identity", "1, 1");

            migrationBuilder.AddPrimaryKey(
                name: "PK_VesselRecords",
                table: "VesselRecords",
                column: "Id");

            migrationBuilder.CreateTable(
                name: "StaffMembers",
                columns: table => new
                {
                    Id = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Qualifications = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    ShortName = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Email_Value = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    OperationalWindow_DaysOfWeek = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    OperationalWindow_EndHour = table.Column<TimeSpan>(type: "time", nullable: true),
                    OperationalWindow_StartHour = table.Column<TimeSpan>(type: "time", nullable: true),
                    Phone_Value = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StaffMembers", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "StatusChangeHistory",
                columns: table => new
                {
                    StaffMemberId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    ChangedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StatusChangeHistory", x => new { x.StaffMemberId, x.ChangedAt });
                    table.ForeignKey(
                        name: "FK_StatusChangeHistory_StaffMembers_StaffMemberId",
                        column: x => x.StaffMemberId,
                        principalTable: "StaffMembers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_StaffMembers_Id",
                table: "StaffMembers",
                column: "Id",
                unique: true);
        }
    }
}
