using Microsoft.EntityFrameworkCore;
using StockTraderBackend.Data;

namespace StockTraderBackend.PortfolioValueTracking;

public sealed class PortfolioSnapshotRepository
{
    private readonly AppDbContext _db;
    
    public PortfolioSnapshotRepository(AppDbContext db) => _db = db;

    public async Task UpsertPortfolioSnapshot(PortfolioSnapshot portfolioSnapshot, CancellationToken ct)
    {
        var existing = await _db.PortfolioSnapshots
            .FirstOrDefaultAsync(ps => ps.PortfolioId == portfolioSnapshot.PortfolioId 
                                       && ps.Date == portfolioSnapshot.Date, ct);

        if (existing != null)
        {
            _db.PortfolioSnapshots.Remove(existing);
        }

        _db.PortfolioSnapshots.Add(portfolioSnapshot);
        await _db.SaveChangesAsync(ct);
    }
}