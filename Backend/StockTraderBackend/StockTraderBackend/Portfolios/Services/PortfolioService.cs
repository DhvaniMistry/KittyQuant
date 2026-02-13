using StockTraderBackend.Holdings;
using StockTraderBackend.StockAPI;
using StockTraderBackend.Trades.DTO;

namespace StockTraderBackend.Portfolios;

public class PortfolioService (PortfolioRepository portfolioRepository)
{
    public ICollection<PortfolioDTO> getAllPortfolios()
    {
        return portfolioRepository.getPortfolios().Select(p => PortfolioDTO.mapToPortfolioDTO(p)).ToList();
    }

    public PortfolioDTO getPortfolioById(Guid id)
    {
        return PortfolioDTO.mapToPortfolioDTO(portfolioRepository.getPortfolioById(id));
    }

    public PortfolioDTO getPortfolioByUserId(Guid userId)
    {
        return PortfolioDTO.mapToPortfolioDTO(portfolioRepository.getPortfolioByUserId(userId));
    }

    public void createPortfolio(Portfolio portfolio)
    {
        portfolioRepository.addPortfolio(portfolio);
    }

    public void deletePortfolio(Guid id)
    {
        portfolioRepository.deletePortfolioById(id);
    }

    public void deductCash(Guid portfolioId, decimal amount)
    {
        var portfolio = portfolioRepository.getPortfolioById(portfolioId);
        if (portfolio == null) throw new KeyNotFoundException($"Portfolio not found for portfolio id {portfolioId}");
        if (portfolio.cashBalance < amount) throw new InvalidOperationException($"Insufficient funds in portfolio id {portfolioId} to make transaction of {amount} dollars.");

        portfolio.cashBalance -= amount;
        portfolioRepository.updatePortfolio(portfolio);
    }
    
    public void addCash(Guid portfolioId, decimal amount)
    {
        var portfolio = portfolioRepository.getPortfolioById(portfolioId);
        if (portfolio == null) throw new KeyNotFoundException($"Portfolio not found for portfolio id {portfolioId}");

        portfolio.cashBalance += amount;
        portfolioRepository.updatePortfolio(portfolio);
    }

    // upsert = update if exists, insert if not. shoutout claude
    public void upsertHolding(Guid portfolioId, Holding holding)
    {
        if (portfolioId != holding.portfolioId)
            throw new InvalidOperationException("Provided portfolio id does not match portfolio id of holding");
        var portfolio = portfolioRepository.getPortfolioById(portfolioId);
        if (portfolio == null) 
            throw new KeyNotFoundException($"Portfolio not found for portfolio id {portfolioId}");

        if (portfolio.holdings.Any(h => h.ticker == holding.ticker))
        {
            // Modifies the element in place, no need to re add to list
            var existing = portfolio.holdings.First(h => h.ticker == holding.ticker);
            existing.avgBuyPrice = ((existing.quantity * existing.avgBuyPrice) + (holding.quantity * holding.avgBuyPrice)) / (existing.quantity + holding.quantity);
            existing.quantity += holding.quantity;
        }
        else
        {
            portfolio.holdings.Add(holding);
        }
    }

    public void tryHandleSell(Guid portfolioId, TradeRequest tradeRequest, decimal price)
    {
        var portfolio = portfolioRepository.getPortfolioById(portfolioId);
        if (portfolio == null) throw new KeyNotFoundException($"Portfolio not found for portfolio id {portfolioId}");
        if (portfolio.holdings.Any(h => h.ticker == tradeRequest.ticker))
        {
            var existing = portfolio.holdings.First(h => h.ticker == tradeRequest.ticker);
            if (existing.quantity < tradeRequest.quantity)
                throw new InvalidOperationException($"Insufficient shares in portfolio id {portfolioId} to sell {tradeRequest.quantity} shares of {tradeRequest.ticker}");
            if (existing.quantity == tradeRequest.quantity)
                portfolio.holdings.Remove(existing);
            else 
                existing.quantity -= tradeRequest.quantity;
            portfolio.cashBalance += tradeRequest.quantity * price;
            
        }
        else
            throw new InvalidOperationException($"Invalid operation - stock {tradeRequest.ticker} not held by portfolio id {portfolioId}");
    }

    
}