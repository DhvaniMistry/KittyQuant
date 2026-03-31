using StockTraderBackend.Middleware;
using StockTraderBackend.PortfolioValueTracking.DTOs;
using StockTraderBackend.Portfolios;

namespace StockTraderBackend.PortfolioValueTracking;

public sealed class PortfolioSnapshotQueryService
{
    private readonly PortfolioSnapshotRepository _portfolioSnapshotRepository;
    private readonly PortfolioRepository _portfolioRepository;

    public PortfolioSnapshotQueryService(
        PortfolioSnapshotRepository portfolioSnapshotRepository,
        PortfolioRepository portfolioRepository)
    {
        _portfolioSnapshotRepository = portfolioSnapshotRepository;
        _portfolioRepository = portfolioRepository;
    }

    public async Task<PortfolioSnapshotResponse> GetSnapshotsForPortfolioAsync(
        Guid portfolioId,
        DateOnly? from,
        DateOnly? to,
        CancellationToken ct = default)
    {
        var portfolio = await _portfolioRepository.getPortfolioById(portfolioId, ct);
        if (portfolio == null)
            throw new ApiException(404, $"Portfolio '{portfolioId}' not found.");

        var snapshots = await _portfolioSnapshotRepository.GetSnapshotsForPortfolioAsync(
            portfolioId, from, to, ct);

        return new PortfolioSnapshotResponse
        {
            PortfolioId = portfolioId,
            Data = snapshots.Select(s => new PortfolioSnapshotDto(
                s.Date,
                s.TotalValue,
                s.Holdings.Select(h => new PortfolioSnapshotHoldingDto(
                    h.Ticker,
                    h.Shares,
                    h.PriceAtSnapshot,
                    h.Value
                )).ToList()
            )).ToList()
        };
    }
}