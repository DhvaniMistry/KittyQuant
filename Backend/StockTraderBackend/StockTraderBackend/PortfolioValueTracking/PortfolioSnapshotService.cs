namespace StockTraderBackend.PortfolioValueTracking;

public class PortfolioSnapshotService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<PortfolioSnapshotService> _logger;

    public PortfolioSnapshotService(
        IServiceScopeFactory scopeFactory,
        ILogger<PortfolioSnapshotService> logger)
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
        }
        
        
    }
    
    
    
    private static string GetEasternTimeZoneId() =>
        OperatingSystem.IsWindows() ? "Eastern Standard Time" : "America/New_York";
}