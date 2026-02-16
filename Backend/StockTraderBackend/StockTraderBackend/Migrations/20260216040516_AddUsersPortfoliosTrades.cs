using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StockTraderBackend.Migrations
{
    /// <inheritdoc />
    public partial class AddUsersPortfoliosTrades : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "users",
                columns: table => new
                {
                    userId = table.Column<Guid>(type: "uuid", nullable: false),
                    username = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false, defaultValue: "Default"),
                    password = table.Column<string>(type: "character varying(512)", maxLength: 512, nullable: false),
                    email = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_users", x => x.userId);
                });

            migrationBuilder.CreateTable(
                name: "portfolios",
                columns: table => new
                {
                    portfolioId = table.Column<Guid>(type: "uuid", nullable: false),
                    userId = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false, defaultValue: "Default"),
                    cashBalance = table.Column<decimal>(type: "numeric(18,2)", nullable: false, defaultValue: 1000000m),
                    createdAt = table.Column<DateTime>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_portfolios", x => x.portfolioId);
                    table.ForeignKey(
                        name: "FK_portfolios_users_userId",
                        column: x => x.userId,
                        principalTable: "users",
                        principalColumn: "userId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Holding",
                columns: table => new
                {
                    holdingId = table.Column<Guid>(type: "uuid", nullable: false),
                    portfolioId = table.Column<Guid>(type: "uuid", nullable: false),
                    ticker = table.Column<string>(type: "text", nullable: false),
                    quantity = table.Column<decimal>(type: "numeric", nullable: false),
                    avgBuyPrice = table.Column<decimal>(type: "numeric", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Holding", x => x.holdingId);
                    table.ForeignKey(
                        name: "FK_Holding_portfolios_portfolioId",
                        column: x => x.portfolioId,
                        principalTable: "portfolios",
                        principalColumn: "portfolioId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "trades",
                columns: table => new
                {
                    tradeId = table.Column<Guid>(type: "uuid", nullable: false),
                    portfolioId = table.Column<Guid>(type: "uuid", nullable: false),
                    ticker = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    tradeType = table.Column<string>(type: "text", nullable: false),
                    quantity = table.Column<decimal>(type: "numeric(18,8)", nullable: false),
                    priceAtTrade = table.Column<decimal>(type: "numeric(18,2)", nullable: false),
                    totalValue = table.Column<decimal>(type: "numeric(18,2)", nullable: false),
                    executedAt = table.Column<DateTime>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_trades", x => x.tradeId);
                    table.ForeignKey(
                        name: "FK_trades_portfolios_portfolioId",
                        column: x => x.portfolioId,
                        principalTable: "portfolios",
                        principalColumn: "portfolioId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Holding_portfolioId",
                table: "Holding",
                column: "portfolioId");

            migrationBuilder.CreateIndex(
                name: "IX_portfolios_userId",
                table: "portfolios",
                column: "userId");

            migrationBuilder.CreateIndex(
                name: "IX_trades_portfolioId",
                table: "trades",
                column: "portfolioId");

            migrationBuilder.CreateIndex(
                name: "IX_trades_ticker",
                table: "trades",
                column: "ticker");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Holding");

            migrationBuilder.DropTable(
                name: "trades");

            migrationBuilder.DropTable(
                name: "portfolios");

            migrationBuilder.DropTable(
                name: "users");
        }
    }
}
