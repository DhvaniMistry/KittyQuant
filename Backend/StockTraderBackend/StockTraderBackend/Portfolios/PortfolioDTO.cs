using StockTraderBackend.Holdings;
using StockTraderBackend.Trades;
using StockTraderBackend.Users;

namespace StockTraderBackend.Portfolios;

public class PortfolioDTO
{
    public Guid portfolioId { get; set; }
    public string name { get; set; }
    public decimal cashBalance { get; set; }
    public List<Trade> trades { get; set; }
    public List<Holding> holdings { get; set; }
    public decimal holdingValue { get; set; }
    
    public static PortfolioDTO mapToPortfolioDTO(Portfolio portfolio)
    {
        return new PortfolioDTO
        {
            portfolioId = portfolio.portfolioId,
            name = portfolio.name,
            cashBalance = portfolio.cashBalance,
            trades = portfolio.trades.ToList(),
            holdings = portfolio.holdings.ToList(),
            holdingValue = portfolio.holdings.Sum(h => h.quantity * h.avgBuyPrice)
        };
    }
    
}