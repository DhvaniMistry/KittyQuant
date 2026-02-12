namespace StockTraderBackend.Holdings;
using StockTraderBackend.Portfolios;

public class Holding
{
    public Guid id { get; set; }
    public Guid portfolioId { get; set; }
    public Portfolio portfolio { get; set; } = null!;
    public string ticker { get; set; } = null!;
    public decimal quantity { get; set; }
    public decimal avgBuyPrice { get; set; }
}