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
        public async Task<decimal?> GetLatestCloseByTickerAsync(
            string ticker,
            string timeframe,
            CancellationToken ct = default)
        {
            return await _db.PriceBars
                .Where(pb =>
                    pb.Symbol.Ticker == ticker &&
                    pb.Timeframe == timeframe)
                .OrderByDescending(pb => pb.Ts)
                .Select(pb => (decimal?)pb.Close)
                .FirstOrDefaultAsync(ct);
        }

        public async Task<Dictionary<string, decimal>> GetLatestClosesByTickersAsync(
            IEnumerable<string> tickers,
            string timeframe,
            CancellationToken ct = default)
        {
            var normalized = tickers
                .Select(t => t.Trim().ToUpperInvariant())
                .Distinct()
                .ToList();

            var latest = await _db.PriceBars
                .Where(pb => pb.Timeframe == timeframe &&
                             normalized.Contains(pb.Symbol.Ticker))
                .GroupBy(pb => pb.Symbol.Ticker)
                .Select(g => new
                {
                    Ticker = g.Key,
                    LatestTs = g.Max(x => x.Ts)
                })
                .ToListAsync(ct);

            var result = await (
                from pb in _db.PriceBars
                join l in latest
                  on new { pb.Symbol.Ticker, pb.Ts }
                  equals new { l.Ticker, Ts = l.LatestTs }
                where pb.Timeframe == timeframe
                select new { pb.Symbol.Ticker, pb.Close }
            ).ToListAsync(ct);

            return result.ToDictionary(x => x.Ticker, x => x.Close);
        }
    }
}
