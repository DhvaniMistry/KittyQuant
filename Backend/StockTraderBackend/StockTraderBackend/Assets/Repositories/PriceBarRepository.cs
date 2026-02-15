using Microsoft.EntityFrameworkCore;
using StockTraderBackend.Data;
namespace StockTraderBackend.Assets.Repositories
{
    public sealed class PriceBarsRepository : IPriceBarsRepository
    {
        private readonly AppDbContext _db;
        public PriceBarsRepository(AppDbContext db) => _db = db;

        public async Task<List<PriceBarRow>> GetDailyBarsAsync(
            int symbolId,
            DateOnly? from,
            DateOnly? to,
            int limit,
            CancellationToken ct)
        {
            IQueryable<PriceBar.PriceBar> q = _db.PriceBars
                .AsNoTracking()
                .Where(pb => pb.SymbolId == symbolId && pb.Timeframe == "1d");

            if (from.HasValue)
            {
                var fromUtc = from.Value.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
                q = q.Where(pb => pb.Ts >= fromUtc);
            }

            if (to.HasValue)
            {
                var toExclusiveUtc = to.Value.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
                q = q.Where(pb => pb.Ts < toExclusiveUtc);
            }

            return await q
                .OrderByDescending(pb => pb.Ts)
                .Take(limit)
                .Select(pb => new PriceBarRow(
                    pb.Ts, pb.Open, pb.High, pb.Low, pb.Close, pb.Volume
                ))
                .ToListAsync(ct);
        }
    }
}
