using StockTraderBackend.Assets.PriceBar;
using StockTraderBackend.Assets.PriceBar.Models;
using StockTraderBackend.Assets.Symbols;
using StockTraderBackend.MarketData.Calendar;
using StockTraderBackend.MarketData.Massive;

namespace StockTraderBackend.MarketData.Backfill
{
    public sealed class SymbolBackfillService : ISymbolBackfillService
    {
        private const string DailyTimeframe = "1d";
        private static readonly TimeSpan RequestDelay = TimeSpan.FromSeconds(12);
        private static readonly TimeSpan RetryDelay = TimeSpan.FromSeconds(60);
        private const int MaxRetries = 3;

        private readonly ISymbolsRepository _symbolsRepository;
        private readonly IPriceBarsRepository _priceBarsRepository;
        private readonly IMassiveMarketDataClient _massiveClient;
        private readonly IMarketCalendarService _marketCalendarService;
        private readonly ILogger<SymbolBackfillService> _logger;

        public SymbolBackfillService(
            ISymbolsRepository symbolsRepository,
            IPriceBarsRepository priceBarsRepository,
            IMassiveMarketDataClient massiveClient,
            IMarketCalendarService marketCalendarService,
            ILogger<SymbolBackfillService> logger)
        {
            _symbolsRepository = symbolsRepository;
            _priceBarsRepository = priceBarsRepository;
            _massiveClient = massiveClient;
            _marketCalendarService = marketCalendarService;
            _logger = logger;
        }

        public async Task BackfillSymbolAsync(int symbolId, CancellationToken ct = default)
        {
            var symbol = await _symbolsRepository.GetByIdAsync(symbolId, ct);
            if (symbol == null)
                return;

            await _symbolsRepository.MarkBackfillAttemptAsync(symbolId, ct);

            try
            {
                var today = DateOnly.FromDateTime(DateTime.UtcNow);
                var latestExpectedTradingDay = _marketCalendarService.GetMostRecentTradingDay(today);
                var desiredOldestTradingDay = latestExpectedTradingDay.AddYears(-2);

                var coverage = await _priceBarsRepository.GetCoverageAsync(symbolId, DailyTimeframe, ct);
                var rangesToFetch = new List<DateRange>();

                if (coverage == null)
                {
                    rangesToFetch.Add(new DateRange(desiredOldestTradingDay, latestExpectedTradingDay));
                }
                else
                {
                    var currentOldest = DateOnly.FromDateTime(coverage.EarliestTs);
                    var currentLatest = DateOnly.FromDateTime(coverage.LatestTs);

                    if (currentOldest > desiredOldestTradingDay)
                    {
                        rangesToFetch.Add(new DateRange(desiredOldestTradingDay, currentOldest.AddDays(-1)));
                    }

                    if (currentLatest < latestExpectedTradingDay)
                    {
                        rangesToFetch.Add(new DateRange(currentLatest.AddDays(1), latestExpectedTradingDay));
                    }

                    var gapRanges = await FindGapRangesAsync(symbolId, ct);
                    rangesToFetch.AddRange(gapRanges);
                }

                var mergedRanges = MergeRanges(rangesToFetch);

                foreach (var range in mergedRanges)
                {
                    if (range.Start > range.End)
                        continue;

                    var bars = await ExecuteWithRetryAsync(
                        async token =>
                        {
                            _logger.LogInformation(
                                "Backfilling {Ticker} from {From} to {To}",
                                symbol.Ticker,
                                range.Start,
                                range.End);

                            var response = await _massiveClient.GetDailyBarsAsync(
                                symbol.Ticker,
                                range.Start,
                                range.End,
                                token);

                            if (response?.Results == null || response.Results.Count == 0)
                            {
                                return new List<PriceBar>();
                            }

                            return response.Results
                                .Select(r => new PriceBar
                                {
                                    SymbolId = symbol.Id,
                                    Timeframe = DailyTimeframe,
                                    Ts = DateTimeOffset.FromUnixTimeMilliseconds(r.TimestampUnixMs).UtcDateTime,
                                    Open = r.Open,
                                    High = r.High,
                                    Low = r.Low,
                                    Close = r.Close,
                                    Volume = (long)Math.Round(r.Volume)
                                })
                                .ToList();
                        },
                        ct);

                    if (bars.Count > 0)
                    {
                        await _priceBarsRepository.UpsertBarsAsync(bars, ct);
                    }

                    await Task.Delay(RequestDelay, ct);
                }

                await _symbolsRepository.MarkBackfillSuccessAsync(symbolId, ct);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Backfill failed for symbol id {SymbolId}", symbolId);
                throw;
            }
        }

        public async Task ScanAndRepairTrackedSymbolsAsync(CancellationToken ct = default)
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var latestExpectedTradingDay = _marketCalendarService.GetMostRecentTradingDay(today);
            var desiredOldestTradingDay = latestExpectedTradingDay.AddYears(-2);

            var symbols = await _symbolsRepository.GetSymbolsForBackfillScanAsync(ct);

            foreach (var symbol in symbols)
            {
                ct.ThrowIfCancellationRequested();

                try
                {
                    bool needsBackfill = symbol.NeedsBackfill;

                    var coverage = await _priceBarsRepository.GetCoverageAsync(symbol.Id, DailyTimeframe, ct);

                    if (coverage == null)
                    {
                        needsBackfill = true;
                    }
                    else
                    {
                        var currentOldest = DateOnly.FromDateTime(coverage.EarliestTs);
                        var currentLatest = DateOnly.FromDateTime(coverage.LatestTs);

                        if (currentOldest > desiredOldestTradingDay)
                        {
                            needsBackfill = true;
                        }

                        if (currentLatest < latestExpectedTradingDay)
                        {
                            needsBackfill = true;
                        }

                        var gaps = await FindGapRangesAsync(symbol.Id, ct);
                        if (gaps.Count > 0)
                        {
                            needsBackfill = true;
                        }
                    }

                    if (needsBackfill)
                    {
                        await BackfillSymbolAsync(symbol.Id, ct);
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Backfill scan failed for {Ticker}", symbol.Ticker);
                }
            }
        }

        private async Task<List<DateRange>> FindGapRangesAsync(int symbolId, CancellationToken ct)
        {
            var timestamps = await _priceBarsRepository.GetBarTimestampsAscAsync(symbolId, DailyTimeframe, ct);
            var ranges = new List<DateRange>();

            if (timestamps.Count < 2)
                return ranges;

            for (int i = 1; i < timestamps.Count; i++)
            {
                var prev = DateOnly.FromDateTime(timestamps[i - 1]);
                var curr = DateOnly.FromDateTime(timestamps[i]);

                var missingTradingDays = _marketCalendarService.CountTradingDaysBetweenExclusive(prev, curr);
                if (missingTradingDays > 0)
                {
                    ranges.Add(new DateRange(prev.AddDays(1), curr.AddDays(-1)));
                }
            }

            return ranges;
        }

        private async Task<T> ExecuteWithRetryAsync<T>(
            Func<CancellationToken, Task<T>> operation,
            CancellationToken ct)
        {
            Exception? lastException = null;

            for (int attempt = 1; attempt <= MaxRetries; attempt++)
            {
                try
                {
                    return await operation(ct);
                }
                catch (Exception ex)
                {
                    lastException = ex;

                    if (attempt == MaxRetries)
                        break;

                    _logger.LogWarning(
                        ex,
                        "Backfill request failed on attempt {Attempt}/{MaxRetries}. Retrying after delay.",
                        attempt,
                        MaxRetries);

                    await Task.Delay(RetryDelay, ct);
                }
            }

            throw lastException ?? new InvalidOperationException("Backfill request failed.");
        }

        private static List<DateRange> MergeRanges(IEnumerable<DateRange> ranges)
        {
            var ordered = ranges
                .Where(r => r.Start <= r.End)
                .OrderBy(r => r.Start)
                .ToList();

            if (ordered.Count == 0)
                return new List<DateRange>();

            var merged = new List<DateRange>();
            var current = ordered[0];

            for (int i = 1; i < ordered.Count; i++)
            {
                var next = ordered[i];

                if (next.Start <= current.End.AddDays(1))
                {
                    current = new DateRange(
                        current.Start,
                        next.End > current.End ? next.End : current.End);
                }
                else
                {
                    merged.Add(current);
                    current = next;
                }
            }

            merged.Add(current);
            return merged;
        }

        private sealed record DateRange(DateOnly Start, DateOnly End);
    }
}