namespace StockTraderBackend.Assets.Repositories
{
    public interface ISymbolsRepository
    {
        Task<SymbolRow?> GetByTickerAsync(string ticker, CancellationToken ct);
        Task<List<SymbolRow>> GetActiveSymbolsAsync(CancellationToken ct = default);

    }
    public sealed record SymbolRow(int Id, string Ticker);

}
