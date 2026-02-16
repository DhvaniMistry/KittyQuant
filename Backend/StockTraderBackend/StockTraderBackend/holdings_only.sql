START TRANSACTION;
ALTER TABLE "Holding" DROP CONSTRAINT "FK_Holding_portfolios_portfolioId";

ALTER TABLE "Holding" DROP CONSTRAINT "PK_Holding";

ALTER TABLE "Holding" RENAME TO holdings;

ALTER INDEX "IX_Holding_portfolioId" RENAME TO "IX_holdings_portfolioId";

ALTER TABLE holdings ALTER COLUMN ticker TYPE character varying(10);

ALTER TABLE holdings ALTER COLUMN quantity TYPE numeric(18,8);

ALTER TABLE holdings ALTER COLUMN "avgBuyPrice" TYPE numeric(18,2);

ALTER TABLE holdings ADD CONSTRAINT "PK_holdings" PRIMARY KEY ("holdingId");

CREATE INDEX "IX_holdings_ticker" ON holdings (ticker);

ALTER TABLE holdings ADD CONSTRAINT "FK_holdings_portfolios_portfolioId" FOREIGN KEY ("portfolioId") REFERENCES portfolios ("portfolioId") ON DELETE CASCADE;

INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20260216042334_AddHoldingsTable', '9.0.0');

COMMIT;

