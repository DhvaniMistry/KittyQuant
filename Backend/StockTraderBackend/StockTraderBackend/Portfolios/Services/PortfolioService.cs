namespace StockTraderBackend.Portfolios;

public class PortfolioService (PortfolioRepository repository)
{
    public ICollection<PortfolioDTO> getAllPortfolios()
    {
        return repository.getPortfolios().Select(p => PortfolioDTO.mapToPortfolioDTO(p)).ToList();
    }

    public PortfolioDTO getPortfolioById(Guid id)
    {
        return PortfolioDTO.mapToPortfolioDTO(repository.getPortfolioById(id));
    }

    public PortfolioDTO getPortfolioByUserId(Guid userId)
    {
        return PortfolioDTO.mapToPortfolioDTO(repository.getPortfolioByUserId(userId));
    }

    public void createPortfolio(Portfolio portfolio)
    {
        repository.addPortfolio(portfolio);
    }

    public void deletePortfolio(Guid id)
    {
        repository.deletePortfolioById(id);
    }

    
}