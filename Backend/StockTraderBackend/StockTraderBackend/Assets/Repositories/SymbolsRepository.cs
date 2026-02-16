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
            return await _db.Symbols
                .AsNoTracking()
                .Where(s => s.Ticker == ticker)
                .Select(s => new SymbolRow(s.Id, s.Ticker))
                .FirstOrDefaultAsync(ct);
        }
    }
}
