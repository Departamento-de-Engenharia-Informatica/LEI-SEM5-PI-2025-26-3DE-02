using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddStorageAreasTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Drop primary key/Id only if the Id column exists to avoid failures when replaying migrations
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

            migrationBuilder.Sql(@"IF NOT EXISTS (
    SELECT 1 FROM sys.key_constraints WHERE name = N'PK_VesselRecords' AND parent_object_id = OBJECT_ID(N'VesselRecords')
)
BEGIN
    ALTER TABLE [VesselRecords] ADD CONSTRAINT [PK_VesselRecords] PRIMARY KEY ([ImoNumber]);
END");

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

            migrationBuilder.Sql(@"IF OBJECT_ID(N'[StorageAreas]', N'U') IS NULL
BEGIN
    CREATE TABLE [StorageAreas] (
        [Id] uniqueidentifier NOT NULL,
        [Type] int NOT NULL,
        [Location] nvarchar(200) NOT NULL,
        [MaxCapacityTEU] int NOT NULL,
        [CurrentOccupancyTEU] int NOT NULL,
        [ServesAllDocks] bit NOT NULL,
        [AssociatedDocks] nvarchar(max) NOT NULL,
        [DistanceToDock] nvarchar(max) NOT NULL,
        CONSTRAINT [PK_StorageAreas] PRIMARY KEY ([Id])
    );
END");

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
                name: "StorageAreas");

            migrationBuilder.DropTable(
                name: "Docks");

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
        }
    }
}
