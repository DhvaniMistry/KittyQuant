namespace StockTraderBackend.Assets.Repositories
{
    public interface IPriceBarsRepository
    {
        Task<List<PriceBarRow>> GetDailyBarsAsync(
            int symbolId,
            DateOnly? from,
            DateOnly? to,
            int limit,
            CancellationToken ct);
        Task<decimal?> GetLatestCloseByTickerAsync(
            string ticker,
            string timeframe,
            CancellationToken ct = default);

        Task<Dictionary<string, decimal>> GetLatestClosesByTickersAsync(
            IEnumerable<string> tickers,
            string timeframe,
            CancellationToken ct = default);
    }
    
    public sealed record PriceBarRow(
        DateTime TsUtc,
        decimal Open,
        decimal High,
        decimal Low,
        decimal Close,
        long Volume
    );
}
