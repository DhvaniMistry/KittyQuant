using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace StockTraderBackend.MarketData.Sync
{
    public sealed class DailyGroupedSyncService : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<DailyGroupedSyncService> _logger;

        public DailyGroupedSyncService(
            IServiceScopeFactory scopeFactory,
            ILogger<DailyGroupedSyncService> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            var easternTimeZone = TimeZoneInfo.FindSystemTimeZoneById(GetEasternTimeZoneId());

            while (!stoppingToken.IsCancellationRequested)
            {
                var nowUtc = DateTimeOffset.UtcNow;
                var nowEastern = TimeZoneInfo.ConvertTime(nowUtc, easternTimeZone);

                var nextRunEastern = GetNextRunTime(nowEastern);

                var delay = nextRunEastern.ToUniversalTime() - nowUtc;

                _logger.LogInformation(
                    "Next market sync scheduled for {NextRunEastern} Eastern / {NextRunUtc} UTC",
                    nextRunEastern,
                    nextRunEastern.ToUniversalTime());

                if (delay > TimeSpan.Zero)
                    await Task.Delay(delay, stoppingToken);

                try
                {
                    using var scope = _scopeFactory.CreateScope();
                    var runner = scope.ServiceProvider.GetRequiredService<DailyGroupedSyncRunner>();

                    var runNowUtc = DateTimeOffset.UtcNow;
                    var runNowEastern = TimeZoneInfo.ConvertTime(runNowUtc, easternTimeZone);

                    if (IsWeekend(runNowEastern.DayOfWeek))
                    {
                        _logger.LogInformation("Skipping sync because today is a weekend.");
                        continue;
                    }

                    var tradingDate = DateOnly.FromDateTime(runNowEastern.DateTime);

                    await runner.RunForDateAsync(tradingDate, stoppingToken);

                    _logger.LogInformation("Market sync completed for {TradingDate}", tradingDate);
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Market sync failed.");
                }
            }
        }

        private static DateTimeOffset GetNextRunTime(DateTimeOffset nowEastern)
        {
            var candidate = new DateTimeOffset(
                nowEastern.Year,
                nowEastern.Month,
                nowEastern.Day,
                17,
                30,
                0,
                nowEastern.Offset);

            if (IsWeekend(candidate.DayOfWeek))
            {
                candidate = MoveToNextWeekday(candidate);
            }
            else if (nowEastern >= candidate)
            {
                candidate = MoveToNextWeekday(candidate.AddDays(1));
            }

            return candidate;
        }

        private static DateTimeOffset MoveToNextWeekday(DateTimeOffset dateTime)
        {
            var candidate = dateTime;

            while (IsWeekend(candidate.DayOfWeek))
            {
                candidate = candidate.AddDays(1);
            }

            return new DateTimeOffset(
                candidate.Year,
                candidate.Month,
                candidate.Day,
                17,
                30,
                0,
                candidate.Offset);
        }

        private static bool IsWeekend(DayOfWeek day) =>
            day == DayOfWeek.Saturday || day == DayOfWeek.Sunday;

        private static string GetEasternTimeZoneId() =>
            OperatingSystem.IsWindows() ? "Eastern Standard Time" : "America/New_York";
    }
}