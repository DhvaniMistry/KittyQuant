using Microsoft.EntityFrameworkCore;
using StockTraderBackend.Data;

namespace StockTraderBackend.Assets.Symbols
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

        public async Task<List<SymbolDetailsRow>> GetAllSymbolsAsync(CancellationToken ct = default)
        {
            return await _db.Symbols
                .AsNoTracking()
                .OrderBy(s => s.Ticker)
                .Select(s => new SymbolDetailsRow(
                    s.Id,
                    s.Ticker,
                    s.Name,
                    s.Exchange,
                    s.AssetType,
                    s.IsActive,
                    s.CreatedAt
                ))
                .ToListAsync(ct);
        }

        public async Task<SymbolDetailsRow?> GetDetailsByTickerAsync(string ticker, CancellationToken ct = default)
        {
            var normalized = ticker.Trim().ToUpperInvariant();

            return await _db.Symbols
                .AsNoTracking()
                .Where(s => s.Ticker == normalized)
                .Select(s => new SymbolDetailsRow(
                    s.Id,
                    s.Ticker,
                    s.Name,
                    s.Exchange,
                    s.AssetType,
                    s.IsActive,
                    s.CreatedAt
                ))
                .FirstOrDefaultAsync(ct);
        }

        public async Task<SymbolDetailsRow?> GetDetailsByCompanyNameAsync(string companyName, CancellationToken ct = default)
        {
            var normalized = companyName.Trim().ToLower();

            if (string.IsNullOrWhiteSpace(normalized))
                return null;

            return await _db.Symbols
                .AsNoTracking()
                .Select(s => new
                {
                    Entity = s,

                    ExactMatch = s.Name.ToLower() == normalized,

                    StartsWithMatch = s.Name.ToLower().StartsWith(normalized),

                    ContainsMatch = s.Name.ToLower().Contains(normalized),

                    LengthDifference = Math.Abs(s.Name.Length - normalized.Length)
                })
                .Where(x =>
                    x.ExactMatch ||
                    x.StartsWithMatch ||
                    x.ContainsMatch)
                .OrderByDescending(x => x.ExactMatch)
                .ThenByDescending(x => x.StartsWithMatch)
                .ThenByDescending(x => x.ContainsMatch)
                .ThenBy(x => x.LengthDifference)
                .Select(x => new SymbolDetailsRow(
                    x.Entity.Id,
                    x.Entity.Ticker,
                    x.Entity.Name,
                    x.Entity.Exchange,
                    x.Entity.AssetType,
                    x.Entity.IsActive,
                    x.Entity.CreatedAt
                ))
                .FirstOrDefaultAsync(ct);
        }

        public async Task<List<string>> GetAllCompanyNamesAsync(CancellationToken ct = default)
        {
            return await _db.Symbols
                .AsNoTracking()
                .OrderBy(s => s.Name)
                .Select(s => s.Name)
                .ToListAsync(ct);
        }
    }
}