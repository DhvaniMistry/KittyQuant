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
