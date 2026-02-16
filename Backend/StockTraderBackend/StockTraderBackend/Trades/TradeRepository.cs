namespace StockTraderBackend.Trades;

public class TradeRepository
{
    
    
    /* trades are immutable so there's no update or delete.
     You never modify a trade record after it's created, that's by design. 
     The only operations that make sense are add and read. */
    
    private List<Trade> trades { get; set; } = new List<Trade>();

    public void addTrade(Trade trade)
    {
        trades.Add(trade);
    }

    public List<Trade> getTradesByPortfolioId(Guid portfolioId)
    {
        return trades.Where(t => t.portfolioId == portfolioId).ToList();
    }

    public Trade? getTradeById(Guid tradeId)
    {
        return trades.Find(t => t.tradeId == tradeId);
    }

    public List<Trade> getTrades()
    {
        return trades;
    }
}