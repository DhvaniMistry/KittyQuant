using Microsoft.EntityFrameworkCore;
using StockTraderBackend.Data;
using StockTraderBackend.Watchlist;

public class WatchlistService : IWatchlistService
{
    private readonly AppDbContext _db;

    public WatchlistService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<Watchlist>> GetUserWatchlists(Guid userId)
    {
        return await _db.Watchlists
            .Where(w => w.UserId == userId)
            .Include(w => w.Stocks)
            .ThenInclude(ws => ws.Symbol)
            .OrderBy(w => w.CreatedAt)
            .ToListAsync();
    }

    public async Task<Watchlist?> GetWatchlistById(Guid watchlistId)
    {
        return await _db.Watchlists
            .Include(w => w.Stocks)
            .ThenInclude(ws => ws.Symbol)
            .FirstOrDefaultAsync(w => w.Id == watchlistId);
    }

    public async Task<Watchlist> CreateWatchlist(Guid userId, string name)
    {
        var watchlist = new Watchlist
        {
            UserId = userId,
            Name = name,
            CreatedAt = DateTime.UtcNow,
            Stocks = new List<WatchlistStock>()
        };

        _db.Watchlists.Add(watchlist);
        await _db.SaveChangesAsync();
        return watchlist;
    }

    public async Task DeleteWatchlist(Guid watchlistId)
    {
        var watchlist = await _db.Watchlists.FindAsync(watchlistId);
        if (watchlist == null)
            throw new Exception("Watchlist not found");

        _db.Watchlists.Remove(watchlist);
        await _db.SaveChangesAsync();
    }
}