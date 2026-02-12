using Microsoft.AspNetCore.Mvc;
using StockTraderBackend.Trades.DTO;

namespace StockTraderBackend.Trades;

[ApiController]
[Route("trade")]
[Produces("application/json")]
public class TradeController(TradeService tradeService) : ControllerBase 
{


    [HttpPost("{portfolioId}")]
    public IActionResult PerformTrade(Guid portfolioId, [FromBody] TradeRequest request)
    {
        try
        {
            return Ok(tradeService.handleTrade(portfolioId, request));
        }
        catch (KeyNotFoundException e)
        {
            return NotFound(e.Message);
        }
        catch (InvalidOperationException e)
        {
            return BadRequest(e.Message);
        }
        catch (Exception e)
        {
            return StatusCode(500, e.Message);
        }
    }
}