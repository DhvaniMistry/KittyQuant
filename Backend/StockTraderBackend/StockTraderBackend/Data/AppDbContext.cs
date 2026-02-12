namespace StockTraderBackend.Data
{
    using System.Collections.Generic;
    using System.Reflection.Emit;
    using Microsoft.EntityFrameworkCore;
    using StockTraderBackend.Assets;

    public class AppDbContext : DbContext
    {
        public DbSet<Symbol> Symbols => Set<Symbol>();
        public DbSet<PriceBar> PriceBars => Set<PriceBar>();

        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<Symbol>(e =>
            {
                e.ToTable("symbols");
                e.HasKey(x => x.Id);

                e.Property(x => x.Ticker).IsRequired();
                e.HasIndex(x => x.Ticker).IsUnique();

                e.Property(x => x.Name).IsRequired();
                e.Property(x => x.Exchange).IsRequired();
                e.Property(x => x.AssetType).IsRequired();

                e.Property(x => x.IsActive).HasDefaultValue(true);

                e.Property(x => x.CreatedAt)
                 .HasColumnType("timestamptz")
                 .HasDefaultValueSql("now()");
            });

            modelBuilder.Entity<PriceBar>(e =>
            {
                e.ToTable("price_bars");

                // composite key for idempotent ingestion
                e.HasKey(x => new { x.SymbolId, x.Timeframe, x.Ts });

                e.Property(x => x.Timeframe).IsRequired();
                e.Property(x => x.Ts).HasColumnType("timestamptz");

                e.Property(x => x.Open).HasColumnType("numeric(18,6)");
                e.Property(x => x.High).HasColumnType("numeric(18,6)");
                e.Property(x => x.Low).HasColumnType("numeric(18,6)");
                e.Property(x => x.Close).HasColumnType("numeric(18,6)");

                e.HasOne(x => x.Symbol)
                 .WithMany(s => s.PriceBars)
                 .HasForeignKey(x => x.SymbolId)
                 .OnDelete(DeleteBehavior.Cascade);

                // extra index for common queries (optional but useful)
                e.HasIndex(x => new { x.SymbolId, x.Ts });
            });
        }
    }

}
