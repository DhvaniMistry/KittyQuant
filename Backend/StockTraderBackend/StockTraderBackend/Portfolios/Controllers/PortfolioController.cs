using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace StockTraderBackend.Portfolios;

[ApiController]
[Route("portfolio")]
[Produces("application/json")]
public class PortfolioController(PortfolioService portfolioService) : ControllerBase
{
    [HttpGet]
    public ICollection<PortfolioDTO> GetAllPortfolios()
    {
        return portfolioService.getAllPortfolios();
    }

    [HttpGet("{userId}")]
    public PortfolioDTO GetPortfolioByUserId(Guid userId)
    {
        return portfolioService.getPortfolioByUserId(userId);
    }

    [HttpDelete("{portfolioId}")]
    public IActionResult DeletePortfolio(Guid portfolioId)
    {
        portfolioService.deletePortfolio(portfolioId);
        
        return Ok();
    }
    
    
}