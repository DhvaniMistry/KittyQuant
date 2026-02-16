namespace StockTraderBackend.Assets.Repositories
{
    public interface ISymbolsRepository
    {
        Task<SymbolRow?> GetByTickerAsync(string ticker, CancellationToken ct);
    }
    public sealed record SymbolRow(int Id, string Ticker);

}
