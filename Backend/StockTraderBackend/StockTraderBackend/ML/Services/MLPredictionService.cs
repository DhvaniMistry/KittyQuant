using System.Diagnostics;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using StockTraderBackend.Assets.PriceBar.Services;
using StockTraderBackend.Middleware;
using StockTraderBackend.ML.DTOs;

namespace StockTraderBackend.ML.Services
{
    /// <summary>
    /// Fetches daily price bars for a ticker, serialises them to JSON, and
    /// pipes them into the Python ml_predict.py script via stdin.  The script's
    /// stdout JSON is then deserialised and returned as an <see cref="MLPredictionResponse"/>.
    ///
    /// The Python script is expected at:
    ///   {AppContext.BaseDirectory}/ML/ml_predict.py
    ///
    /// Deployment note: add the ML/ folder to your .csproj so it is copied
    /// to the publish output directory alongside the DLLs, e.g.:
    ///   <ItemGroup>
    ///     <Content Include="ML\**" CopyToOutputDirectory="PreserveNewest" />
    ///   </ItemGroup>
    ///
    /// Python executable resolution order (first found wins):
    ///   1. ML_PYTHON_PATH environment variable
    ///   2. "python3"
    ///   3. "python"
    /// </summary>
    public sealed class MLPredictionService : IMLPredictionService
    {
        // Number of daily bars to fetch for training (≈ 2 years + buffer)
        private const int BarLimit = 730;

        private readonly IPriceBarsService _priceBars;
        private readonly ILogger<MLPredictionService> _logger;

        public MLPredictionService(IPriceBarsService priceBars, ILogger<MLPredictionService> logger)
        {
            _priceBars = priceBars;
            _logger    = logger;
        }

        public async Task<MLPredictionResponse> PredictAsync(string ticker, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(ticker))
                throw new ApiException(400, "ticker is required.");

            ticker = ticker.Trim().ToUpperInvariant();

            // ── 1. Fetch price history ────────────────────────────────────────
            var barsResponse = await _priceBars.GetDailyBarsAsync(
                symbol: ticker,
                tf:     "1d",
                from:   null,
                to:     null,
                limit:  BarLimit,
                ct:     ct
            );

            if (barsResponse?.Data is null || barsResponse.Data.Count < 80)
                throw new ApiException(422,
                    $"Not enough price history for '{ticker}' " +
                    $"(need ≥ 80 bars, got {barsResponse?.Data?.Count ?? 0}). " +
                    "The symbol may be newly listed or data may not have been backfilled yet.");

            // ── 2. Serialise bars to the format expected by ml_predict.py ────
            // Fields: t (YYYY-MM-DD), o, h, l, c, v  (all lowercase single letters)
            var payload = barsResponse.Data
                .Select(b => new BarPayload(
                    b.T.ToString("yyyy-MM-dd"),   // DateOnly → ISO-8601 string
                    b.O, b.H, b.L, b.C, b.V
                ))
                .ToList();

            var json = JsonSerializer.Serialize(payload, _jsonOpts);

            // ── 3. Locate the Python script ───────────────────────────────────
            var scriptPath = Path.Combine(AppContext.BaseDirectory, "ML", "ml_predict.py");
            if (!File.Exists(scriptPath))
                throw new ApiException(500,
                    $"ML script not found at '{scriptPath}'. " +
                    "Ensure ML/ml_predict.py is included in the build output.");

            var pythonExe = ResolvePythonExecutable();

            // ── 4. Run Python process ─────────────────────────────────────────
            _logger.LogInformation(
                "Running ML prediction for {Ticker} with {Bars} bars via {Python} {Script}",
                ticker, payload.Count, pythonExe, scriptPath);

            using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            cts.CancelAfter(TimeSpan.FromSeconds(120));  // hard timeout

            var psi = new ProcessStartInfo
            {
                FileName               = pythonExe,
                Arguments              = $"\"{scriptPath}\"",
                RedirectStandardInput  = true,
                RedirectStandardOutput = true,
                RedirectStandardError  = true,
                UseShellExecute        = false,
                CreateNoWindow         = true,
                StandardInputEncoding  = Encoding.UTF8,
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding  = Encoding.UTF8,
            };

            using var process = new Process { StartInfo = psi };

            process.Start();

            // Write JSON to stdin and close it so the script can read EOF
            await process.StandardInput.WriteAsync(json);
            process.StandardInput.Close();

            var stdoutTask = process.StandardOutput.ReadToEndAsync();
            var stderrTask = process.StandardError.ReadToEndAsync();

            await process.WaitForExitAsync(cts.Token);

            var stdout = await stdoutTask;
            var stderr = await stderrTask;

            if (process.ExitCode != 0)
            {
                _logger.LogError(
                    "ml_predict.py exited with code {Code}. stderr: {Stderr}",
                    process.ExitCode, stderr);

                // Try to surface the Python error message if it was JSON
                string detail = TryExtractError(stderr) ?? stderr.Trim();
                throw new ApiException(500, $"ML prediction failed: {detail}");
            }

            // ── 5. Parse Python output ────────────────────────────────────────
            PythonResult? result;
            try
            {
                result = JsonSerializer.Deserialize<PythonResult>(stdout.Trim(), _jsonOpts);
            }
            catch (JsonException ex)
            {
                _logger.LogError(ex, "Failed to parse ml_predict.py output: {Output}", stdout);
                throw new ApiException(500, "ML script returned malformed JSON.");
            }

            if (result is null)
                throw new ApiException(500, "ML script returned null.");

            return new MLPredictionResponse
            {
                Ticker         = ticker,
                CurrentPrice   = result.CurrentPrice,
                PredictedPrice = result.PredictedPrice,
                ConfidenceLow  = result.ConfidenceLow,
                ConfidenceHigh = result.ConfidenceHigh,
                Mae            = result.Mae,
                MaePct         = result.MaePct,
                TrainingBars   = result.TrainingBars,
                Model          = result.Model,
                GeneratedAt    = DateTime.UtcNow,
            };
        }

        // ── helpers ───────────────────────────────────────────────────────────

        private static string ResolvePythonExecutable()
        {
            var envOverride = Environment.GetEnvironmentVariable("ML_PYTHON_PATH");
            if (!string.IsNullOrWhiteSpace(envOverride))
                return envOverride;

            // Prefer python3, fall back to python
            foreach (var candidate in new[] { "python3", "python" })
            {
                try
                {
                    using var probe = Process.Start(new ProcessStartInfo
                    {
                        FileName               = candidate,
                        Arguments              = "--version",
                        RedirectStandardOutput = true,
                        RedirectStandardError  = true,
                        UseShellExecute        = false,
                        CreateNoWindow         = true,
                    });
                    probe?.WaitForExit(2000);
                    if (probe?.ExitCode == 0)
                        return candidate;
                }
                catch { /* not found on PATH */ }
            }

            throw new ApiException(500,
                "No Python executable found. Install Python 3 and ensure it is on PATH, " +
                "or set the ML_PYTHON_PATH environment variable.");
        }

        private static string? TryExtractError(string stderr)
        {
            try
            {
                var doc = JsonDocument.Parse(stderr.Trim());
                if (doc.RootElement.TryGetProperty("error", out var err))
                    return err.GetString();
            }
            catch { /* not JSON */ }
            return null;
        }

        // ── private DTOs ──────────────────────────────────────────────────────

        private static readonly JsonSerializerOptions _jsonOpts = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        };

        private sealed record BarPayload(
            [property: JsonPropertyName("t")] string T,
            [property: JsonPropertyName("o")] decimal O,
            [property: JsonPropertyName("h")] decimal H,
            [property: JsonPropertyName("l")] decimal L,
            [property: JsonPropertyName("c")] decimal C,
            [property: JsonPropertyName("v")] decimal V
        );

        private sealed class PythonResult
        {
            [JsonPropertyName("predicted_price")] public decimal PredictedPrice { get; set; }
            [JsonPropertyName("current_price")]   public decimal CurrentPrice   { get; set; }
            [JsonPropertyName("confidence_low")]  public decimal ConfidenceLow  { get; set; }
            [JsonPropertyName("confidence_high")] public decimal ConfidenceHigh { get; set; }
            [JsonPropertyName("mae")]             public decimal Mae            { get; set; }
            [JsonPropertyName("mae_pct")]         public decimal MaePct         { get; set; }
            [JsonPropertyName("training_bars")]   public int     TrainingBars   { get; set; }
            [JsonPropertyName("model")]           public string  Model          { get; set; } = null!;
        }
    }
}