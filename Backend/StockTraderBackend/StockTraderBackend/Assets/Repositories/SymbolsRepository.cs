using Microsoft.EntityFrameworkCore;
using StockTraderBackend.Data;

namespace StockTraderBackend.Assets.Repositories
{
    public sealed class SymbolsRepository : ISymbolsRepository
    {
        private readonly AppDbContext _db;

        public SymbolsRepository(AppDbContext db) => _db = db;

        public async Task<SymbolRow?> GetByTickerAsync(string ticker, CancellationToken ct)
        {
            var normalized = ticker.Trim().ToUpperInvariant();

            return await _db.Symbols
                .AsNoTracking()
                .Where(s => s.Ticker == normalized)
                .Select(s => new SymbolRow(s.Id, s.Ticker))
                .FirstOrDefaultAsync(ct);
        }

        public async Task<List<SymbolRow>> GetActiveSymbolsAsync(CancellationToken ct = default)
        {
            return await _db.Symbols
                .AsNoTracking()
                .Where(s => s.IsActive)
                .Select(s => new SymbolRow(s.Id, s.Ticker))
                .ToListAsync(ct);
        }
    }
}