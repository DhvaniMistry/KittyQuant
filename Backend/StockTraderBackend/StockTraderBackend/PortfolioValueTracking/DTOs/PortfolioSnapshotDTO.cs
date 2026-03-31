namespace StockTraderBackend.PortfolioValueTracking.DTOs
{
    public sealed record PortfolioSnapshotHoldingDto(
        string Ticker,
        decimal Shares,
        decimal PriceAtSnapshot,
        decimal Value
    );

    public sealed record PortfolioSnapshotDto(
        DateOnly Date,
        decimal TotalValue,
        List<PortfolioSnapshotHoldingDto> Holdings
    );
}