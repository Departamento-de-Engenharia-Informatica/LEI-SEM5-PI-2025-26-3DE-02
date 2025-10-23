using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class StaffMember_Config_Changes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Drop constraints that depend on StaffMemberId so we can alter column sizes safely
            migrationBuilder.DropForeignKey(
                name: "FK_StatusChangeHistory_StaffMembers_StaffMemberId",
                table: "StatusChangeHistory");

            migrationBuilder.DropPrimaryKey(
                name: "PK_StatusChangeHistory",
                table: "StatusChangeHistory");


            // Rename the serialized days column
            migrationBuilder.RenameColumn(
                name: "OperationalWindow_DaysOfWeek",
                table: "StaffMembers",
                newName: "OperationalDays");

            // Drop primary key and indexes on StaffMembers.Id so we can alter its type
            migrationBuilder.DropPrimaryKey(
                name: "PK_StaffMembers",
                table: "StaffMembers");

            migrationBuilder.DropIndex(
                name: "IX_StaffMembers_Id",
                table: "StaffMembers");

            // Alter the principal key first (StaffMembers.Id), then the dependent column
            migrationBuilder.AlterColumn<string>(
                name: "Id",
                table: "StaffMembers",
                type: "nvarchar(50)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(450)");

            // Recreate primary key and index on StaffMembers.Id
            migrationBuilder.AddPrimaryKey(
                name: "PK_StaffMembers",
                table: "StaffMembers",
                column: "Id");

            migrationBuilder.CreateIndex(
                name: "IX_StaffMembers_Id",
                table: "StaffMembers",
                column: "Id",
                unique: true);

            migrationBuilder.AlterColumn<string>(
                name: "StaffMemberId",
                table: "StatusChangeHistory",
                type: "nvarchar(50)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(450)");

            // Recreate primary key and foreign key after altering columns
            migrationBuilder.AddPrimaryKey(
                name: "PK_StatusChangeHistory",
                table: "StatusChangeHistory",
                columns: new[] { "StaffMemberId", "ChangedAt" });

            migrationBuilder.AddForeignKey(
                name: "FK_StatusChangeHistory_StaffMembers_StaffMemberId",
                table: "StatusChangeHistory",
                column: "StaffMemberId",
                principalTable: "StaffMembers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Drop FK/PK so we can revert column sizes
            migrationBuilder.DropForeignKey(
                name: "FK_StatusChangeHistory_StaffMembers_StaffMemberId",
                table: "StatusChangeHistory");

            migrationBuilder.DropPrimaryKey(
                name: "PK_StatusChangeHistory",
                table: "StatusChangeHistory");

            migrationBuilder.RenameColumn(
                name: "OperationalDays",
                table: "StaffMembers",
                newName: "OperationalWindow_DaysOfWeek");

            // Drop PK and index to revert StaffMembers.Id
            migrationBuilder.DropPrimaryKey(
                name: "PK_StaffMembers",
                table: "StaffMembers");

            migrationBuilder.DropIndex(
                name: "IX_StaffMembers_Id",
                table: "StaffMembers");

            migrationBuilder.AlterColumn<string>(
                name: "Id",
                table: "StaffMembers",
                type: "nvarchar(450)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(50)");

            migrationBuilder.AlterColumn<string>(
                name: "StaffMemberId",
                table: "StatusChangeHistory",
                type: "nvarchar(450)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(50)");

            // Recreate PK and index on StaffMembers.Id
            migrationBuilder.AddPrimaryKey(
                name: "PK_StaffMembers",
                table: "StaffMembers",
                column: "Id");

            migrationBuilder.CreateIndex(
                name: "IX_StaffMembers_Id",
                table: "StaffMembers",
                column: "Id",
                unique: true);

            // Recreate PK and FK to original shape for StatusChangeHistory
            migrationBuilder.AddPrimaryKey(
                name: "PK_StatusChangeHistory",
                table: "StatusChangeHistory",
                columns: new[] { "StaffMemberId", "ChangedAt" });

            migrationBuilder.AddForeignKey(
                name: "FK_StatusChangeHistory_StaffMembers_StaffMemberId",
                table: "StatusChangeHistory",
                column: "StaffMemberId",
                principalTable: "StaffMembers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
