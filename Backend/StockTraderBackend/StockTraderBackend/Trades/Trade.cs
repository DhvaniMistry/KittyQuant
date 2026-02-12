namespace StockTraderBackend.Trades;

using StockTraderBackend.Portfolios;

public class Trade
{

    public Guid tradeId { get; set; }
    public Guid portfolioId { get; set; }
    public Portfolio portfolio { get; set; } = null!;

    public string ticker { get; set; } = null!;
    public TradeType tradeType { get; set; }

    public decimal quantity { get; set; }
    public decimal priceAtTrade { get; set; }
    public decimal totalValue { get; set; }
    public DateTime date { get; set; }
    
}