namespace StockTraderBackend.Portfolios;

public class PortfolioRepository
{
    private List<Portfolio> portfolios { get; set; } = new List<Portfolio>();

    public void addPortfolio(Portfolio portfolio)
    {
        portfolios.Add(portfolio);
    }

    public Portfolio? getPortfolioById(Guid portfolioId)
    {
        return portfolios.Find(p => p.portfolioId == portfolioId);
    }

    public Portfolio? getPortfolioByUserId(Guid userId)
    {
        return portfolios.Find(p => p.userId == userId);
    }

    public List<Portfolio> getPortfolios()
    {
        return portfolios;
    }

    public void updatePortfolio(Portfolio portfolio)
    {
        var index = portfolios.FindIndex(p => p.portfolioId == portfolio.portfolioId);
        if (index >= 0)
        {
            portfolios[index] = portfolio;
        }
    }

    public void deletePortfolioById(Guid portfolioId)
    {
        Portfolio? old = portfolios.Find(p => p.portfolioId == portfolioId);
        if (old == null)
        {
            throw new KeyNotFoundException($"Portfolio with id {portfolioId} not found");
        }
        portfolios.Remove(old);
    }

    public void deletePortfolio(Portfolio portfolio)
    {
        portfolios.Remove(portfolio);
    }
}