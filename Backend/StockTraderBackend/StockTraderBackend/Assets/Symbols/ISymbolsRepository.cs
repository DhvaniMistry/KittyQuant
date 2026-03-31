namespace StockTraderBackend.Assets.Symbols
{
    public interface ISymbolsRepository
    {
        Task<SymbolRow?> GetByTickerAsync(string ticker, CancellationToken ct);
        Task<List<SymbolRow>> GetActiveSymbolsAsync(CancellationToken ct = default);
        Task<List<SymbolDetailsRow>> GetAllSymbolsAsync(CancellationToken ct = default);
        Task<SymbolDetailsRow?> GetDetailsByTickerAsync(string ticker, CancellationToken ct = default);
        Task<SymbolDetailsRow?> GetDetailsByCompanyNameAsync(string companyName, CancellationToken ct = default);
        Task<List<string>> GetAllCompanyNamesAsync(CancellationToken ct = default);
    }
    public sealed record SymbolRow(int Id, string Ticker);

    public sealed record SymbolDetailsRow(
        int Id,
        string Ticker,
        string Name,
        string Exchange,
        AssetTypes AssetType,
        bool IsActive,
        DateTime CreatedAt
    );
}
