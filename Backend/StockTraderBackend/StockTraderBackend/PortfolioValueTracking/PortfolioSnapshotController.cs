namespace StockTraderBackend.PortfolioValueTracking;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/portfolio/snapshot")]
[Produces("application/json")]
public class PortfolioSnapshotController : ControllerBase
{
    
    private readonly PortfolioSnapshotRunner _portfolioSnapshotRunner;

    public PortfolioSnapshotController(PortfolioSnapshotRunner portfolioSnapshotRunner)
    {
        _portfolioSnapshotRunner = portfolioSnapshotRunner;
    }
    
    
    [HttpPost("{date}")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<object>> SyncDaily(
        [FromRoute] DateOnly date,
        CancellationToken ct)
    {
        await _portfolioSnapshotRunner.UpsertAllPortfolioSnapshots(date, ct);


        return Ok(new
        {
            message = "Portfolio snapshots added to database.",
            date
        });
    }
    
    
}