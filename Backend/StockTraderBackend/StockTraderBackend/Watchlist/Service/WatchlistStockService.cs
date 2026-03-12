using StockTraderBackend.Data;
using Microsoft.EntityFrameworkCore;

namespace StockTraderBackend.Watchlist.Service;

public class WatchlistStockService
{
    private readonly AppDbContext _db;

    public WatchlistStockService(AppDbContext db)
    {
        _db = db;
    }
    
    public async Task<WatchlistStock?> GetWatchlistStock(Guid watchlistId, int symbolId)
    {
        return await _db.WatchlistStocks.FindAsync(watchlistId, symbolId);
    }
    
    public async Task<List<WatchlistStock>> GetWatchlistStocks(Guid watchlistId)
    {
        return await _db.WatchlistStocks
            .Where(ws => ws.WatchlistId == watchlistId)
            .OrderBy(ws => ws.Position)
            .Include(ws => ws.Symbol)
            .ToListAsync();
    }
    
    public async Task<WatchlistStock> AddStockToWatchlist(Guid watchlistId, int symbolId)
    {
        var existing = await GetWatchlistStock(watchlistId, symbolId);
        if (existing != null)
            throw new Exception("Stock already in watchlist");
        
        var maxPosition = await _db.WatchlistStocks
            .Where(ws => ws.WatchlistId == watchlistId)
            .MaxAsync(ws => (int?)ws.Position) ?? -1;

        var watchlistStock = new WatchlistStock
        {
            WatchlistId = watchlistId,
            SymbolId = symbolId,
            Position = maxPosition + 1,
            AddedAt = DateTime.UtcNow,
            Symbol = _db.Symbols.Find(symbolId)
        };

        _db.WatchlistStocks.Add(watchlistStock);
        await _db.SaveChangesAsync();
        return watchlistStock;
    }
    
    public async Task RemoveStockFromWatchlist(Guid watchlistId, int symbolId)
    {
        var watchlistStock = await GetWatchlistStock(watchlistId, symbolId);
        if (watchlistStock == null)
            throw new Exception("Stock not found in watchlist");

        _db.WatchlistStocks.Remove(watchlistStock);
        await _db.SaveChangesAsync();
    }
}