using Microsoft.EntityFrameworkCore;
using StockTraderBackend.Assets.PriceBar;
using StockTraderBackend.Assets.Repositories;
using StockTraderBackend.Data;
using StockTraderBackend.MarketData.Massive;

namespace StockTraderBackend.MarketData.Sync
{
    public sealed class DailyGroupedSyncRunner
    {
        private readonly ISymbolRepositorys _symbolsRepository;
        private readonly IPriceBarsRepository _priceBarsRepository;
        private readonly IMassiveMarketDataClient _massiveClient;
        private readonly ILogger<DailyGroupedSyncRunner> _logger;

        public DailyGroupedSyncRunner(
            ISymbolsRepository symbolsRepository,
            IPriceBarsRepository priceBarsRepository,
            IMassiveMarketDataClient massiveClient,
            ILogger<DailyGroupedSyncRunner> logger)
        {
            _symbolsRepository = symbolsRepository;
            _priceBarsRepository = priceBarsRepository;
            _massiveClient = massiveClient;
            _logger = logger;
        }

        public async Task RunForDateAsync(DateOnly tradingDate, CancellationToken ct = default)
        {
            var symbols = await _symbolsRepository.GetActiveSymbolsAsync(ct);

            if (!symbols.Any())
            {
                _logger.LogInformation("Grouped sync skipped: no active symbols.");
                return;
            }

            var symbolMap = symbols.ToDictionary(
                s => s.Ticker.ToUpperInvariant(),
                s => s.Id);

            var response = await _massiveClient.GetGroupedDailyAsync(tradingDate, ct);

            if (response?.Results is null || response.Results.Count == 0)
            {
                _logger.LogWarning("No grouped daily results returned for {TradingDate}", tradingDate);
                return;
            }

            var barsToUpsert = new List<PriceBar>();

            foreach (var result in response.Results)
            {
                var ticker = result.Ticker.ToUpperInvariant();

                if (!symbolMap.TryGetValue(ticker, out var symbolId))
                    continue;

                var ts = DateTimeOffset
                    .FromUnixTimeMilliseconds(result.TimestampUnixMs)
                    .UtcDateTime;

                barsToUpsert.Add(new PriceBar
                {
                    SymbolId = symbolId,
                    Timeframe = "1d",
                    Ts = ts,
                    Open = result.Open,
                    High = result.High,
                    Low = result.Low,
                    Close = result.Close,
                    Volume = result.Volume
                });
            }

            if (barsToUpsert.Count == 0)
            {
                _logger.LogInformation("No tracked symbols matched grouped sync for {TradingDate}", tradingDate);
                return;
            }

            await _priceBarsRepository.UpsertBarsAsync(barsToUpsert, ct);

            _logger.LogInformation(
                "Grouped sync complete for {TradingDate}. Upserted {Count} bars.",
                tradingDate,
                barsToUpsert.Count);
        }
    }
}
