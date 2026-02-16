using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StockTraderBackend.Migrations
{
    /// <inheritdoc />
    public partial class AddHoldingsTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Holding_portfolios_portfolioId",
                table: "Holding");

            migrationBuilder.DropPrimaryKey(
                name: "PK_Holding",
                table: "Holding");

            migrationBuilder.RenameTable(
                name: "Holding",
                newName: "holdings");

            migrationBuilder.RenameIndex(
                name: "IX_Holding_portfolioId",
                table: "holdings",
                newName: "IX_holdings_portfolioId");

            migrationBuilder.AlterColumn<string>(
                name: "ticker",
                table: "holdings",
                type: "character varying(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AlterColumn<decimal>(
                name: "quantity",
                table: "holdings",
                type: "numeric(18,8)",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric");

            migrationBuilder.AlterColumn<decimal>(
                name: "avgBuyPrice",
                table: "holdings",
                type: "numeric(18,2)",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric");

            migrationBuilder.AddPrimaryKey(
                name: "PK_holdings",
                table: "holdings",
                column: "holdingId");

            migrationBuilder.CreateIndex(
                name: "IX_holdings_ticker",
                table: "holdings",
                column: "ticker");

            migrationBuilder.AddForeignKey(
                name: "FK_holdings_portfolios_portfolioId",
                table: "holdings",
                column: "portfolioId",
                principalTable: "portfolios",
                principalColumn: "portfolioId",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_holdings_portfolios_portfolioId",
                table: "holdings");

            migrationBuilder.DropPrimaryKey(
                name: "PK_holdings",
                table: "holdings");

            migrationBuilder.DropIndex(
                name: "IX_holdings_ticker",
                table: "holdings");

            migrationBuilder.RenameTable(
                name: "holdings",
                newName: "Holding");

            migrationBuilder.RenameIndex(
                name: "IX_holdings_portfolioId",
                table: "Holding",
                newName: "IX_Holding_portfolioId");

            migrationBuilder.AlterColumn<string>(
                name: "ticker",
                table: "Holding",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<decimal>(
                name: "quantity",
                table: "Holding",
                type: "numeric",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric(18,8)");

            migrationBuilder.AlterColumn<decimal>(
                name: "avgBuyPrice",
                table: "Holding",
                type: "numeric",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric(18,2)");

            migrationBuilder.AddPrimaryKey(
                name: "PK_Holding",
                table: "Holding",
                column: "holdingId");

            migrationBuilder.AddForeignKey(
                name: "FK_Holding_portfolios_portfolioId",
                table: "Holding",
                column: "portfolioId",
                principalTable: "portfolios",
                principalColumn: "portfolioId",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
