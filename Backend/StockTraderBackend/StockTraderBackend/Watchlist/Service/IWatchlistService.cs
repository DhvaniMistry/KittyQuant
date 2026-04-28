using StockTraderBackend.Watchlist;

public interface IWatchlistService
{
    Task<Watchlist> CreateWatchlist(Guid userId, string name);
    Task DeleteWatchlist(Guid watchlistId);
    Task<List<Watchlist>> GetUserWatchlists(Guid userId);
    Task<Watchlist?> GetWatchlistById(Guid watchlistId);
}